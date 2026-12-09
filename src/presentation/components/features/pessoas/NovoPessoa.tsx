'use client'

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/src/presentation/stores/authStore'
import { fetchGestorApi } from '@/src/presentation/utils/fetchGestorApi'
import { idsEtiquetasDaResposta } from '@/src/presentation/components/features/etiquetas-pessoa/SeletorEtiquetasPessoa'
import { SeletorEtiquetasCliente } from '@/src/presentation/components/features/etiquetas-pessoa/SeletorEtiquetasCliente'
import { PessoaCadastro } from '@/src/domain/entities/PessoaCadastro'
import { Input } from '@/src/presentation/components/ui/input'
import { UppercaseLocaleInput } from '@/src/presentation/components/ui/UppercaseLocaleInput'
import { Button } from '@/src/presentation/components/ui/button'
import { CidadeAutocomplete } from '@/src/presentation/components/ui/cidade-autocomplete'
import { showToast } from '@/src/shared/utils/toast'
import { extrairDigitosTelefone, formatarTelefoneBr } from '@/src/shared/utils/telefoneBr'
import {
  extrairDigitosDocumento,
  formatarCpfCnpjInput,
  documentoParcialInvalido,
  mapearDocumentoParaApi,
} from '@/src/shared/utils/cpfCnpj'
import { JiffyLoading } from '@/src/presentation/components/ui/JiffyLoading'
import { MdSearch, MdClear, MdPerson, MdLocationOn, MdReceiptLong } from 'react-icons/md'
import { JiffyIconSwitch } from '@/src/presentation/components/ui/JiffyIconSwitch'
import { MenuItem } from '@mui/material'

interface NovoPessoaProps {
  pessoaId?: string
  isEmbedded?: boolean
  hideEmbeddedHeader?: boolean
  embeddedFormId?: string
  hideEmbeddedFormActions?: boolean
  onEmbedFormStateChange?: (s: { isSubmitting: boolean; canSubmit: boolean }) => void
  onClose?: () => void
  onSaved?: () => void
  /** Embutido: fechar o painel após "Salvar e fechar" com sucesso (ex.: `onClose` direto do modal). */
  onCloseAfterSave?: () => void
}

/** API imperativa — confirmação ao fechar o painel (`PADRAO_MODAL_SAIR_SEM_SALVAR`). */
export interface NovoPessoaHandle {
  isDirty: () => boolean
  /** Salva o cliente sem fechar o painel (modo embedded). */
  saveCliente: () => void
  saveClienteAndClose: () => void
}

// Siglas dos estados brasileiros em ordem alfabética
const ESTADOS_BRASILEIROS = [
  { sigla: 'AC', nome: 'ACRE' },
  { sigla: 'AL', nome: 'ALAGOAS' },
  { sigla: 'AP', nome: 'AMAPÁ' },
  { sigla: 'AM', nome: 'AMAZONAS' },
  { sigla: 'BA', nome: 'BAHIA' },
  { sigla: 'CE', nome: 'CEARÁ' },
  { sigla: 'DF', nome: 'DISTRITO FEDERAL' },
  { sigla: 'ES', nome: 'ESPÍRITO SANTO' },
  { sigla: 'GO', nome: 'GOIÁS' },
  { sigla: 'MA', nome: 'MARANHÃO' },
  { sigla: 'MT', nome: 'MATO GROSSO' },
  { sigla: 'MS', nome: 'MATO GROSSO DO SUL' },
  { sigla: 'MG', nome: 'MINAS GERAIS' },
  { sigla: 'PA', nome: 'PARÁ' },
  { sigla: 'PB', nome: 'PARAÍBA' },
  { sigla: 'PR', nome: 'PARANÁ' },
  { sigla: 'PE', nome: 'PERNAMBUCO' },
  { sigla: 'PI', nome: 'PIAUÍ' },
  { sigla: 'RJ', nome: 'RIO DE JANEIRO' },
  { sigla: 'RN', nome: 'RIO GRANDE DO NORTE' },
  { sigla: 'RS', nome: 'RIO GRANDE DO SUL' },
  { sigla: 'RO', nome: 'RONDÔNIA' },
  { sigla: 'RR', nome: 'RORAIMA' },
  { sigla: 'SC', nome: 'SANTA CATARINA' },
  { sigla: 'SP', nome: 'SÃO PAULO' },
  { sigla: 'SE', nome: 'SERGIPE' },
  { sigla: 'TO', nome: 'TOCANTINS' },
]

/** Indicador da inscrição estadual (padrão SPED / documentação fiscal) */
const INDICADOR_IE_OPCOES = [
  { value: '1', label: 'CONTRIBUINTE ICMS' },
  { value: '2', label: 'CONTRIBUINTE ISENTO DE IE' },
  { value: '9', label: 'NÃO CONTRIBUINTE' },
] as const

/** Somente contribuinte ICMS (1) permite editar IE; nos demais o campo fica fixo em ISENTO. */
function indicadorPermiteEditarIe(ind: string): boolean {
  return String(ind).trim() === '1'
}

/**
 * Componente para criar/editar cliente
 * Replica o design e funcionalidades do Flutter
 */
export const NovoPessoa = forwardRef<NovoPessoaHandle, NovoPessoaProps>(function NovoPessoa(
  {
    pessoaId,
    isEmbedded = false,
    hideEmbeddedHeader = false,
    embeddedFormId,
    onEmbedFormStateChange,
    onClose,
    onSaved,
    onCloseAfterSave,
  },
  ref
) {
  const router = useRouter()
  const isEditing = !!pessoaId

  // Estados do formulário
  const [nome, setNome] = useState('')
  const [razaoSocial, setRazaoSocial] = useState('')
  const [documento, setDocumento] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [nomeFantasia, setNomeFantasia] = useState('')
  const [indicadorInscricaoEstadual, setIndicadorInscricaoEstadual] = useState('9')
  const [inscricaoEstadual, setInscricaoEstadual] = useState(() => (isEditing ? '' : 'ISENTO'))
  const [ativo, setAtivo] = useState(true)
  const [etiquetaIds, setEtiquetaIds] = useState<string[]>([])
  const [papelCliente, setPapelCliente] = useState(false)
  const [papelFornecedor, setPapelFornecedor] = useState(false)
  const [incluirEndereco, setIncluirEndereco] = useState(false)

  // Endereço
  const [rua, setRua] = useState('')
  const [numero, setNumero] = useState('')
  const [bairro, setBairro] = useState('')
  const [cidade, setCidade] = useState('')
  const [estado, setEstado] = useState('')
  const [cep, setCep] = useState('')
  const [complemento, setComplemento] = useState('')
  const [cidadeValida, setCidadeValida] = useState<boolean | null>(null)
  const [codigoCidadeIbge, setCodigoCidadeIbge] = useState<string>('')
  const [codigoEstadoIbge, setCodigoEstadoIbge] = useState<string>('')

  // Estados de loading
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingCliente, setIsLoadingCliente] = useState(false)
  const [isLoadingCNPJ, setIsLoadingCNPJ] = useState(false)
  const [isLoadingCEP, setIsLoadingCEP] = useState(false)
  const hasLoadedClienteRef = useRef(false)
  const canSubmit = Boolean(nome && nome.trim())

  const INPUT_LABEL_PROPS = { shrink: true } as const
  const formId = embeddedFormId ?? 'novo-cliente-form'
  const inputSx = {
    '& .MuiOutlinedInput-root': {
      height: '38px',
      backgroundColor: 'var(--color-primary-bg)',
      borderRadius: '8px',
    },
    '& .MuiInputBase-input': {
      padding: '8px 14px',
      fontSize: '14px',
    },
  } as const
  /**
   * Força apenas o texto digitado em caixa alta via `onChange` nos campos relevantes.
   * Não aplicamos `textTransform` aqui porque isso também altera a exibição do placeholder.
   */
  const UPPERCASE_INPUT_PROPS = {} as const

  const getFormSnapshot = useCallback(() => {
    return JSON.stringify({
      nome: (nome || '').trim(),
      razaoSocial: (razaoSocial || '').trim(),
      documento: extrairDigitosDocumento(documento),
      telefone: extrairDigitosTelefone(telefone),
      email: (email || '').trim(),
      nomeFantasia: (nomeFantasia || '').trim(),
      indicadorInscricaoEstadual: (indicadorInscricaoEstadual || '').trim(),
      inscricaoEstadual: (inscricaoEstadual || '').trim(),
      ativo,
      etiquetaIds: [...etiquetaIds].sort(),
      papelCliente,
      papelFornecedor,
      incluirEndereco,
      rua: (rua || '').trim(),
      numero: (numero || '').trim(),
      bairro: (bairro || '').trim(),
      cidade: (cidade || '').trim(),
      estado: (estado || '').trim(),
      cep: cep.replace(/\D/g, ''),
      complemento: (complemento || '').trim(),
      codigoCidadeIbge: codigoCidadeIbge || '',
      codigoEstadoIbge: codigoEstadoIbge || '',
      cidadeValida,
    })
  }, [
    nome,
    razaoSocial,
    documento,
    telefone,
    email,
    nomeFantasia,
    indicadorInscricaoEstadual,
    inscricaoEstadual,
    ativo,
    etiquetaIds,
    papelCliente,
    papelFornecedor,
    incluirEndereco,
    rua,
    numero,
    bairro,
    cidade,
    estado,
    cep,
    complemento,
    codigoCidadeIbge,
    codigoEstadoIbge,
    cidadeValida,
  ])

  const baselineSerializedRef = useRef('')
  const embeddedCloseAfterSaveRef = useRef(false)

  const commitBaseline = useCallback(() => {
    baselineSerializedRef.current = getFormSnapshot()
  }, [getFormSnapshot])

  const commitBaselineLatestRef = useRef(commitBaseline)
  commitBaselineLatestRef.current = commitBaseline

  useEffect(() => {
    onEmbedFormStateChange?.({ isSubmitting: isLoading, canSubmit })
  }, [onEmbedFormStateChange, isLoading, canSubmit])

  // Baseline inicial em modo criação (embed)
  useEffect(() => {
    if (isLoadingCliente) return
    if (isEditing) return
    const t = window.setTimeout(() => {
      commitBaselineLatestRef.current()
    }, 100)
    return () => window.clearTimeout(t)
  }, [isLoadingCliente, isEditing, pessoaId])

  // Carregar dados do cliente se estiver editando
  useEffect(() => {
    if (!isEditing || hasLoadedClienteRef.current) return

    const loadCliente = async () => {
      const token = useAuthStore.getState().tenantAuth?.getAccessToken()
      if (!token) return

      setIsLoadingCliente(true)
      hasLoadedClienteRef.current = true

      try {
        const response = await fetchGestorApi(`/api/pessoas/cadastros/${pessoaId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })

        if (response.ok) {
          const data = await response.json()
          
          console.log('📥 Dados recebidos da API ao carregar cliente:', {
            pessoaId,
            cpfNaResposta: data.cpf,
            cnpjNaResposta: data.cnpj,
            dataCompleta: JSON.stringify(data, null, 2),
          })
          
          const cliente = PessoaCadastro.fromJSON(data)
          
          console.log('📥 Dados após fromJSON:', {
            cpfDaEntidade: cliente.getCpf(),
            cnpjDaEntidade: cliente.getCnpj(),
            clienteJSON: cliente.toJSON(),
          })

          setNome(cliente.getNome())
          setRazaoSocial(cliente.getRazaoSocial() || '')
          
          const cpfValue = cliente.getCpf() || ''
          const cnpjValue = cliente.getCnpj() || ''
          if (cpfValue && cnpjValue) {
            console.warn(
              '[NovoPessoa] Cliente com CPF e CNPJ simultâneos; exibindo CPF no campo unificado.'
            )
          }
          const documentoRaw = cpfValue || cnpjValue
          setDocumento(documentoRaw ? formatarCpfCnpjInput(documentoRaw) : '')
          
          // Formata telefone ao carregar
          const telefoneValue = cliente.getTelefone() || ''
          setTelefone(telefoneValue ? formatarTelefoneBr(telefoneValue) : '')
          
          setEmail(cliente.getEmail() || '')
          setNomeFantasia(cliente.getNomeFantasia() || '')
          const indIe = cliente.getIndicadorInscricaoEstadual()
          const indStr =
            indIe != null && String(indIe).trim() !== '' ? String(indIe) : '9'
          setIndicadorInscricaoEstadual(indStr)
          const ieApi = cliente.getInscricaoEstadual() ?? ''
          setInscricaoEstadual(indicadorPermiteEditarIe(indStr) ? ieApi : 'ISENTO')
          setAtivo(cliente.isAtivo())
          setEtiquetaIds(idsEtiquetasDaResposta(data.etiquetas))
          setPapelCliente(cliente.getPapeis().includes('CLIENTE'))
          setPapelFornecedor(cliente.getPapeis().includes('FORNECEDOR'))
          
          // Formata CEP e endereço ao carregar
          const endereco = cliente.getEndereco()
          if (endereco) {
            // Preenche os campos de endereço
            setRua(endereco.rua || '')
            setNumero(endereco.numero || '')
            setBairro(endereco.bairro || '')
            setCidade(endereco.cidade || '')
            const estadoValue = endereco.estado || ''
            setEstado(estadoValue)
            const cepValue = endereco.cep || ''
            setCep(cepValue ? formatCEP(cepValue) : '')
            setComplemento(endereco.complemento || '')
            
            // Carrega códigos IBGE se disponíveis
            if (endereco.codigoCidadeIbge) {
              setCodigoCidadeIbge(endereco.codigoCidadeIbge)
            }
            if (endereco.codigoEstadoIbge) {
              setCodigoEstadoIbge(endereco.codigoEstadoIbge)
            } else if (estadoValue) {
              // Se não tiver código do estado, busca pelo mapeamento
              setCodigoEstadoIbge(getCodigoEstadoIbge(estadoValue))
            }
            
            // Verifica se há algum campo de endereço preenchido
            const temEnderecoPreenchido = !!(
              endereco.rua?.trim() ||
              endereco.numero?.trim() ||
              endereco.bairro?.trim() ||
              endereco.cidade?.trim() ||
              endereco.estado?.trim() ||
              endereco.cep?.trim() ||
              endereco.complemento?.trim()
            )
            
            // Só ativa o switch se houver algum campo preenchido
            setIncluirEndereco(temEnderecoPreenchido)
          } else {
            // Se não houver endereço, garante que o switch está desativado
            setIncluirEndereco(false)
          }
        }
      } catch (error) {
        console.error('Erro ao carregar fornecedor:', error)
      } finally {
        setIsLoadingCliente(false)
        window.setTimeout(() => {
          commitBaselineLatestRef.current()
        }, 150)
      }
    }

    loadCliente()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, pessoaId])

  const formatCEP = (value: string) => {
    const numbers = value.replace(/\D/g, '')
    if (numbers.length <= 8) {
      return numbers.replace(/(\d{5})(\d{3})/, '$1-$2')
    }
    return value
  }

  /**
   * Mapeamento de siglas de estados para códigos IBGE
   * Fonte: https://www.ibge.gov.br/explica/codigos-dos-municipios.php
   */
  const getCodigoEstadoIbge = (uf: string): string => {
    const codigos: Record<string, string> = {
      'AC': '12', 'AL': '27', 'AP': '16', 'AM': '13', 'BA': '29',
      'CE': '23', 'DF': '53', 'ES': '32', 'GO': '52', 'MA': '21',
      'MT': '51', 'MS': '50', 'MG': '31', 'PA': '15', 'PB': '25',
      'PR': '41', 'PE': '26', 'PI': '22', 'RJ': '33', 'RN': '24',
      'RS': '43', 'RO': '11', 'RR': '14', 'SC': '42', 'SP': '35',
      'SE': '28', 'TO': '17'
    }
    return codigos[uf] || ''
  }

  /**
   * Handler para mudança de estado - busca código IBGE do estado
   */
  const handleEstadoChange = (newEstado: string) => {
    setEstado(newEstado)
    if (newEstado) {
      setCodigoEstadoIbge(getCodigoEstadoIbge(newEstado))
    } else {
      setCodigoEstadoIbge('')
    }
    // Limpa código da cidade quando muda o estado
    setCodigoCidadeIbge('')
  }

  /**
   * Busca dados do CNPJ em API pública (ReceitaWS)
   * Usa rota API do Next.js para evitar problemas de CORS
   */
  const handleBuscarCNPJ = async () => {
    const rawCNPJ = extrairDigitosDocumento(documento)
    
    if (rawCNPJ.length !== 14) {
      showToast.warning('CNPJ inválido ou incompleto. Deve conter 14 dígitos.')
      return
    }

    setIsLoadingCNPJ(true)

    try {
      // Usa rota API do Next.js para fazer a requisição pelo servidor
      const response = await fetchGestorApi(`/api/consulta-cnpj?cnpj=${rawCNPJ}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.error || 'Erro ao buscar CNPJ'
        
        if (response.status === 400 || response.status === 404) {
          showToast.warning('CNPJ inválido ou não encontrado. Verifique o número digitado.')
        } else if (response.status === 408) {
          showToast.warning('Timeout ao buscar CNPJ. Tente novamente.')
        } else {
          showToast.error('Ocorreu um erro ao buscar o CNPJ. Tente novamente mais tarde.')
        }
        return
      }

      const data = await response.json()

      // Preenche APENAS os dados pessoais (não preenche endereço)
      if (data.razaoSocial) {
        setRazaoSocial(data.razaoSocial)
      }
      if (data.nomeFantasia) {
        setNomeFantasia(data.nomeFantasia)
      }
      if (data.email) {
        setEmail(data.email)
      }

      showToast.success('Dados do CNPJ carregados com sucesso!')
    } catch (error) {
      console.error('Erro ao buscar CNPJ:', error)
      showToast.error('Ocorreu um erro ao buscar o CNPJ. Tente novamente mais tarde.')
    } finally {
      setIsLoadingCNPJ(false)
    }
  }

  const handleClearDocumento = () => {
    setDocumento('')
  }

  /**
   * Busca dados do CEP em API pública (ViaCEP)
   */
  const handleBuscarCEP = async () => {
    const rawCEP = cep.replace(/\D/g, '')
    
    if (rawCEP.length !== 8) {
      showToast.warning('CEP inválido. Deve conter 8 dígitos.')
      return
    }

    setIsLoadingCEP(true)

    // Limpa campos de endereço antes de buscar
    setRua('')
    setNumero('')
    setBairro('')
    setComplemento('')
    setCidade('')
    setEstado('')
    setCodigoCidadeIbge('')
    setCodigoEstadoIbge('')
    setCidadeValida(null)

    try {
      // API ViaCEP - gratuita e pública
      const response = await fetch(`https://viacep.com.br/ws/${rawCEP}/json/`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        if (response.status === 400 || response.status === 404) {
          showToast.warning('Formato de CEP inválido. O CEP deve conter 8 dígitos.')
        } else {
          showToast.error('Ocorreu um erro ao buscar o CEP. Verifique o número digitado.')
        }
        return
      }

      const data = await response.json()

      // Verifica se a API retornou erro
      if (data.erro === true) {
        showToast.warning('CEP não encontrado. Verifique o número digitado e tente novamente.')
        return
      }

      // Preenche os campos de endereço automaticamente
      if (data.logradouro) {
        setRua(String(data.logradouro).toLocaleUpperCase('pt-BR'))
      }
      if (data.bairro) {
        setBairro(String(data.bairro).toLocaleUpperCase('pt-BR'))
      }
      if (data.complemento) {
        setComplemento(String(data.complemento).toLocaleUpperCase('pt-BR'))
      }
      if (data.localidade) {
        setCidade(String(data.localidade).toLocaleUpperCase('pt-BR'))
      }
      if (data.uf) {
        const ufUpper = data.uf.toUpperCase()
        setEstado(ufUpper)
        setCodigoEstadoIbge(getCodigoEstadoIbge(ufUpper))
      }

      // Garante que o endereço está incluído
      if (!incluirEndereco) {
        setIncluirEndereco(true)
      }

      showToast.success('Endereço encontrado com sucesso!')
    } catch (error) {
      console.error('Erro ao buscar CEP:', error)
      showToast.error('Ocorreu um erro ao buscar o CEP. Verifique o número digitado.')
    } finally {
      setIsLoadingCEP(false)
    }
  }

  /**
   * Limpa o campo CEP
   */
  const handleClearCEP = () => {
    setCep('')
  }

  /**
   * Limpa todos os campos de endereço
   */
  const handleLimparEndereco = () => {
    setRua('')
    setNumero('')
    setBairro('')
    setCidade('')
    setEstado('')
    setCep('')
    setComplemento('')
    setCidadeValida(null)
    setCodigoCidadeIbge('')
    setCodigoEstadoIbge('')
  }

  /**
   * Handler para mudança do switch "Incluir Endereço"
   * Limpa os campos quando o switch é desativado
   */
  const handleToggleEndereco = (checked: boolean) => {
    setIncluirEndereco(checked)
    if (!checked) {
      // Limpa os campos quando desativar o switch
      handleLimparEndereco()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const shouldClosePanel = embeddedCloseAfterSaveRef.current
    embeddedCloseAfterSaveRef.current = false

    const token = useAuthStore.getState().tenantAuth?.getAccessToken()
    if (!token) {
      showToast.error('Token não encontrado')
      return
    }

    const documentoDigitos = extrairDigitosDocumento(documento)

    if (documentoParcialInvalido(documento)) {
      showToast.error('CPF deve ter 11 dígitos ou CNPJ 14 dígitos. Verifique o documento digitado.')
      return
    }

    const telefoneLimpo = extrairDigitosTelefone(telefone)
    // API externa exige DDD + número completo (10 fixo ou 11 celular no Brasil)
    if (telefoneLimpo.length > 0 && telefoneLimpo.length !== 10 && telefoneLimpo.length !== 11) {
      showToast.error(
        'Telefone com DDD deve ter 10 dígitos (fixo) ou 11 (celular). Verifique o número digitado.'
      )
      return
    }

    // Validar cidade antes de salvar
    if (cidade && estado) {
      if (cidadeValida === false) {
        showToast.error(
          `Cidade "${cidade}" não encontrada no estado ${estado}. Por favor, selecione uma cidade válida da lista de sugestões.`
        )
        return
      }

      // Se ainda não foi validada, validar agora
      if (cidadeValida === null) {
        try {
          const response = await fetchGestorApi(
            `/api/v1/ibge/validar-cidade?cidade=${encodeURIComponent(cidade)}&uf=${estado}`
          )
          if (response.ok) {
            const data = await response.json()
            if (!data.valido) {
              showToast.error(
                `Cidade "${cidade}" não encontrada no estado ${estado}. Por favor, selecione uma cidade válida da lista de sugestões.`
              )
              return
            }
          }
        } catch (error) {
          console.error('Erro ao validar cidade:', error)
          // Continuar mesmo se a validação falhar (pode ser problema de rede)
        }
      }
    }

    setIsLoading(true)
    onEmbedFormStateChange?.({ isSubmitting: true, canSubmit })

    try {
      const cepLimpo = cep.replace(/\D/g, '')
      const toNullableString = (value: string): string | null => {
        const trimmed = value.trim()
        return trimmed ? trimmed : null
      }

      const body: any = {
        nome,
        razaoSocial: isEditing ? toNullableString(razaoSocial) : razaoSocial || undefined,
        email: isEditing ? toNullableString(email) : email || undefined,
        nomeFantasia: isEditing ? toNullableString(nomeFantasia) : nomeFantasia || undefined,
        ativo,
      }
      body.etiquetaIds = etiquetaIds

      if (!isEditing) {
        const papeis = [
          papelCliente ? 'CLIENTE' : null,
          papelFornecedor ? 'FORNECEDOR' : null,
        ].filter((papel): papel is 'CLIENTE' | 'FORNECEDOR' => papel !== null)
        if (papeis.length > 0) body.papeis = papeis
      }

      // Fiscal (raiz do payload — alinhado a POST/PATCH /pessoas/clientes)
      if (indicadorInscricaoEstadual.trim()) {
        body.indicadorInscricaoEstadual = indicadorInscricaoEstadual.trim()
      }
      body.inscricaoEstadual = isEditing ? toNullableString(inscricaoEstadual) : inscricaoEstadual.trim()

      const documentoApi = mapearDocumentoParaApi(
        documento,
        isEditing ? 'editar' : 'criar'
      )
      if (documentoApi.cpf !== undefined) body.cpf = documentoApi.cpf
      if (documentoApi.cnpj !== undefined) body.cnpj = documentoApi.cnpj

      if (isEditing) {
        // Telefone: null limpa na API externa (string vazia aciona validação de 11 dígitos)
        body.telefone = telefoneLimpo ? telefoneLimpo : null
      } else if (telefoneLimpo) {
        body.telefone = telefoneLimpo
      }

      // Tratamento do endereço
      if (incluirEndereco) {
        // Se o switch estiver ativado, envia os dados do endereço
        body.endereco = {
          rua: isEditing ? toNullableString(rua) : rua || undefined,
          numero: isEditing ? toNullableString(numero) : numero || undefined,
          bairro: isEditing ? toNullableString(bairro) : bairro || undefined,
          cidade: isEditing ? toNullableString(cidade) : cidade || undefined,
          estado: estado || undefined,
          cep: isEditing ? (cepLimpo ? cepLimpo : null) : cepLimpo || undefined,
          complemento: isEditing ? toNullableString(complemento) : complemento || undefined,
          codigoCidadeIbge: codigoCidadeIbge || undefined,
          codigoEstadoIbge: codigoEstadoIbge || undefined,
        }
      }
      // Se o switch estiver desativado, não envia o campo endereco

      console.log('📤 Dados sendo enviados do componente:', {
        modo: isEditing ? 'edição' : 'criação',
        pessoaId: pessoaId || 'novo',
        documentoOriginal: documento,
        documentoDigitos,
        cpfEnviado: body.cpf,
        cnpjEnviado: body.cnpj,
        incluirEndereco,
        enderecoEnviado: body.endereco,
        bodyCompleto: JSON.stringify(body, null, 2),
      })

      const url = isEditing
        ? `/api/pessoas/cadastros/${pessoaId}`
        : '/api/pessoas/cadastros'
      const method = isEditing ? 'PATCH' : 'POST'

      const response = await fetchGestorApi(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      })

      const result: { error?: string; message?: string } = await response
        .json()
        .catch(() => ({}))

      if (!response.ok) {
        const msgErro =
          (typeof result.error === 'string' && result.error.trim()) ||
          (typeof result.message === 'string' && result.message.trim()) ||
          'Erro ao salvar pessoa'
        throw new Error(msgErro)
      }

      showToast.success(isEditing ? 'Pessoa atualizada com sucesso!' : 'Pessoa criada com sucesso!')

      // API pode retornar aviso informativo no corpo (ex.: prioridade CPF ao enviar CPF + CNPJ)
      const mensagemApi =
        typeof result.message === 'string' ? result.message.trim() : ''

      // Debug: conferir se `message` veio na resposta (toasts podem sobrepor no tempo)
      console.debug('[NovoPessoa] salvar cliente — campo message da API', {
        'result.message': result.message,
        mensagemApiAposTrim: mensagemApi || '(vazia — sem toast info)',
        chavesNoBody: Object.keys(result),
      })

      if (mensagemApi) {
        showToast.info(mensagemApi)
      }

      window.setTimeout(() => {
        commitBaselineLatestRef.current()
      }, 0)

      if (isEmbedded) {
        onSaved?.()
        if (shouldClosePanel) {
          onCloseAfterSave?.()
        }
      } else if (onSaved) {
        onSaved()
      } else {
        router.push('/pessoas')
      }
    } catch (error) {
      console.error('Erro ao salvar pessoa:', error)
      const mensagem =
        error instanceof Error
          ? error.message
          : typeof error === 'string'
            ? error
            : 'Erro ao salvar pessoa'
      // Remove prefixo do repositório para o toast mostrar só o texto da API quando existir
      const textoToast = mensagem
        .replace(/^Erro ao (atualizar|criar) fornecedor:\s*/i, '')
        .trim()
      showToast.error(textoToast || mensagem)
    } finally {
      setIsLoading(false)
      onEmbedFormStateChange?.({ isSubmitting: false, canSubmit })
    }
  }

  useImperativeHandle(
    ref,
    () => ({
      isDirty: () => {
        if (isLoadingCliente) return false
        return getFormSnapshot() !== baselineSerializedRef.current
      },
      saveCliente: () => {
        embeddedCloseAfterSaveRef.current = false
        const el = document.getElementById(formId)
        if (el instanceof HTMLFormElement) {
          el.requestSubmit()
        }
      },
      saveClienteAndClose: () => {
        embeddedCloseAfterSaveRef.current = true
        const el = document.getElementById(formId)
        if (el instanceof HTMLFormElement) {
          el.requestSubmit()
        }
      },
    }),
    [formId, getFormSnapshot, isLoadingCliente]
  )

  const handleCancel = () => {
    if (isEmbedded) {
      onClose?.()
    } else {
      if (confirm('Tem certeza que deseja cancelar?')) {
        router.push('/pessoas')
      }
    }
  }

  if (isLoadingCliente) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2">
        <JiffyLoading />
      </div>
    )
  }

  const documentoDigitos = extrairDigitosDocumento(documento)
  const isCnpjCompleto = documentoDigitos.length === 14

  return (
    <div className="flex flex-col h-full">
      {/* Header fixo */}
      {!isEmbedded || !hideEmbeddedHeader ? (
        <div className="sticky top-0 z-10 bg-primary-bg px-1 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  nome ? 'bg-primary/25 text-primary' : 'bg-secondary-text/10 text-secondary-text'
                }`}
              >
                <span className="text-2xl">
                  <MdPerson />
                </span>
              </div>
              <h1 className="text-primary text-lg font-semibold ">
                {isEditing ? 'Editar pessoa' : 'Nova pessoa'}
              </h1>
            </div>
            <Button
              onClick={handleCancel}
              variant="outlined"
              className="px-6 h-8 rounded-lg border-primary hover:bg-primary/10"
              sx={{
                color: 'var(--color-primary)',
                borderColor: 'var(--color-primary)',
                '&:hover': {
                  backgroundColor: 'primary.100',
                },
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : null}

      {/* Campos rolam; etiquetas ocupam o restante da altura do modal */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-1">
        <form
          id={formId}
          onSubmit={handleSubmit}
          className="grid min-h-0 flex-1 grid-rows-[minmax(0,auto)_minmax(8rem,1fr)_auto]"
        >
          <div className="min-h-0 overflow-y-auto">
          {/* Toggle Pessoa Física/Jurídica */}
          <div className="md:px-5 px-1 py-3 bg-info">
            <div className="flex items-center gap-3">
              <h2 className="text-primary text-xl font-semibold">
                Dados da pessoa
              </h2>
              <div className="flex-1 border-t border-primary/40" aria-hidden />
            </div>
            <fieldset className="mt-3 flex flex-col gap-2">
              <legend className="text-sm font-semibold text-primary-text">Papéis</legend>
              {isEditing ? (
                <p className="text-xs text-secondary-text">Os papéis não mudam nesta edição.</p>
              ) : null}
              <label className="flex items-center gap-2 text-sm text-primary-text">
                <input
                  type="checkbox"
                  checked={papelCliente}
                  disabled={isEditing || isLoading}
                  onChange={event => setPapelCliente(event.target.checked)}
                />
                Cliente
              </label>
              <label className="flex items-center gap-2 text-sm text-primary-text">
                <input
                  type="checkbox"
                  checked={papelFornecedor}
                  disabled={isEditing || isLoading}
                  onChange={event => setPapelFornecedor(event.target.checked)}
                />
                Fornecedor
              </label>
            </fieldset>
          </div>

          {/* Dados Pessoais */}
          <div className="bg-info rounded-lg md:px-5 py-2 space-y-4">
            <div className="flex items-center gap-1">
              <MdPerson className="text-primary text-2xl" />
              <h2 className="text-primary text-base font-semibold ">
                Dados Pessoais
              </h2>
              <div className="flex-1" aria-hidden />
              <div className="shrink-0">
                <JiffyIconSwitch
                  checked={ativo}
                  onChange={e => setAtivo(e.target.checked)}
                  disabled={isLoading}
                  label="Ativo"
                  labelPosition="start"
                  bordered={false}
                  size="sm"
                  className="shrink-0"
                  inputProps={{ 'aria-label': ativo ? 'Desativar pessoa' : 'Ativar pessoa' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <UppercaseLocaleInput
                label="Nome"
                value={nome}
                onValueChange={setNome}
                required
                placeholder="Nome Completo"
                size="small"
                InputLabelProps={INPUT_LABEL_PROPS}
                inputProps={UPPERCASE_INPUT_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
              />
              <UppercaseLocaleInput
                label="Razão Social"
                value={razaoSocial}
                onValueChange={setRazaoSocial}
                placeholder="Razão Social"
                size="small"
                InputLabelProps={INPUT_LABEL_PROPS}
                inputProps={UPPERCASE_INPUT_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
              />
              <div className="relative">
              <Input
                label="CPF/CNPJ"
                value={documento}
                onChange={e => setDocumento(formatarCpfCnpjInput(e.target.value))}
                placeholder="CPF ou CNPJ"
                inputProps={{ maxLength: 18 }}
                size="small"
                InputLabelProps={INPUT_LABEL_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
                InputProps={{
                  endAdornment: (
                    <div className="flex items-center gap-1 md:pr-1">
                      {documento && (
                        <button
                          type="button"
                          onClick={handleClearDocumento}
                          className="md:p-1 hover:bg-gray-200 rounded transition-colors"
                          aria-label="Limpar documento"
                        >
                          <MdClear className="text-gray-500" size={18} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleBuscarCNPJ}
                        disabled={isLoadingCNPJ || !isCnpjCompleto}
                        className="md:p-1 hover:bg-primary/10 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Buscar dados do CNPJ"
                        title={
                          isCnpjCompleto
                            ? 'Buscar dados do CNPJ na Receita'
                            : 'Disponível quando o CNPJ estiver completo (14 dígitos)'
                        }
                      >
                        {isLoadingCNPJ ? (
                          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <MdSearch className="text-primary" size={18} />
                        )}
                      </button>
                    </div>
                  ),
                }}
              />
              </div>
              <Input
                label="Telefone"
                value={telefone}
                onChange={e => setTelefone(formatarTelefoneBr(e.target.value))}
                placeholder="(00) 00000-0000"
                inputProps={{ maxLength: 15 }}
                size="small"
                InputLabelProps={INPUT_LABEL_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
              />
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@exemplo.com"
                size="small"
                InputLabelProps={INPUT_LABEL_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
              />
            <UppercaseLocaleInput
              label="Nome Fantasia"
              value={nomeFantasia}
              onValueChange={setNomeFantasia}
              placeholder="Nome Fantasia"
              size="small"
              InputLabelProps={INPUT_LABEL_PROPS}
              inputProps={UPPERCASE_INPUT_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
            />
            </div>
          </div>

          {/* Fiscal (antes do endereço — mesmo nível do payload da API) */}
          <div className="mt-2 rounded-lg bg-info md:px-5 px-1 py-2 space-y-4">
            <div className="flex items-center gap-3">
              <h2 className="text-primary text-base font-semibold flex items-center gap-2">
                <span className="text-xl text-primary">
                  <MdReceiptLong />
                </span>
                Fiscal
              </h2>
              <div className="flex-1 border-t border-primary/40" aria-hidden />
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:items-start">
              <div className="flex min-h-0 flex-col">
                <Input
                  select
                  id="cliente-indicador-ie"
                  label="Indicador da inscrição estadual"
                  value={indicadorInscricaoEstadual}
                  onChange={(e) => {
                    const newValue = e.target.value
                    setIndicadorInscricaoEstadual(newValue)

                    // Se o usuário escolher "Contribuinte ICMS", não faz sentido manter "ISENTO" no campo IE
                    if (newValue === '1' && inscricaoEstadual.trim().toUpperCase() === 'ISENTO') {
                      setInscricaoEstadual('')
                    }

                    // Se o usuário escolher "Contribuinte isento" ou "Não contribuinte", preenche como ISENTO
                    if (newValue === '2' || newValue === '9') {
                      setInscricaoEstadual('ISENTO')
                    }
                  }}
                  size="small"
                  InputLabelProps={INPUT_LABEL_PROPS}
                  sx={inputSx}
                >
                  {INDICADOR_IE_OPCOES.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Input>
              </div>
              <div className="flex min-h-0 flex-col">
                <Input
                  id="cliente-inscricao-estadual"
                  label="Inscrição estadual"
                  value={inscricaoEstadual}
                  onChange={(e) => setInscricaoEstadual(e.target.value)}
                  placeholder="Número Da IE Ou Isento"
                  size="small"
                  disabled={!indicadorPermiteEditarIe(indicadorInscricaoEstadual)}
                  InputLabelProps={INPUT_LABEL_PROPS}
                  sx={{
                    ...inputSx,
                    '& .MuiInputBase-root': {
                      marginTop: 0,
                    },
                  }}
                />
              </div>
            </div>
          </div>

          {/* Toggle Endereço */}
          <div className="flex items-center justify-end gap-2 px-5 pt-4 bg-info">
            <JiffyIconSwitch
              checked={incluirEndereco}
              onChange={e => handleToggleEndereco(e.target.checked)}
              disabled={isLoading}
              label="Incluir Endereço"
              labelPosition="start"
              bordered={false}
              size="sm"
              className="shrink-0"
              inputProps={{
                'aria-label': incluirEndereco ? 'Remover endereço do fornecedor' : 'Incluir endereço no fornecedor',
              }}
            />
          </div>

          {/* Endereço */}
          {incluirEndereco && (
            <div className="bg-info md:px-5 py-1 space-y-4">
              <div className="flex items-center gap-1">
              <MdLocationOn className="text-primary text-2xl" />
                <h2 className="text-primary text-base font-semibold ">
                  Endereço
                </h2>
                <div className="flex-1 border-t border-primary/40" aria-hidden />
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="relative">
                  <Input
                    label="CEP"
                    value={cep}
                    onChange={(e) => setCep(formatCEP(e.target.value))}
                    placeholder="00000-000"
                    inputProps={{ maxLength: 9 }}
                    size="small"
                    InputLabelProps={INPUT_LABEL_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
                    InputProps={{
                      endAdornment: (
                        <div className="flex items-center gap-1 pr-1">
                          {cep && (
                            <button
                              type="button"
                              onClick={handleClearCEP}
                              className="p-1 hover:bg-gray-200 rounded transition-colors"
                              aria-label="Limpar CEP"
                            >
                              <MdClear className="text-gray-500" size={18} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleBuscarCEP}
                            disabled={isLoadingCEP || !cep}
                            className="p-1 hover:bg-primary/10 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="Buscar CEP"
                          >
                            {isLoadingCEP ? (
                              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <MdSearch className="text-primary" size={18} />
                            )}
                          </button>
                        </div>
                      ),
                    }}
                  />
                </div>
                <UppercaseLocaleInput
                  label="Rua"
                  value={rua}
                  onValueChange={setRua}
                  placeholder="Nome Da Rua"
                  size="small"
                  InputLabelProps={INPUT_LABEL_PROPS}
                  inputProps={UPPERCASE_INPUT_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
                />
                <Input
                  label="Número"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  placeholder="Número"
                  size="small"
                  InputLabelProps={INPUT_LABEL_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
                />
                <UppercaseLocaleInput
                  label="Bairro"
                  value={bairro}
                  onValueChange={setBairro}
                  placeholder="Bairro"
                  size="small"
                  InputLabelProps={INPUT_LABEL_PROPS}
                  inputProps={UPPERCASE_INPUT_PROPS}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '38px',
                    backgroundColor: 'var(--color-primary-bg)',
                    borderRadius: '8px',
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 14px',
                    fontSize: '14px',
                  },
                }}
                />
                <div className="flex flex-col">
                  <Input
                    select
                    label="Estado"
                    value={estado}
                    onChange={(e) => handleEstadoChange(e.target.value)}
                    size="small"
                    InputLabelProps={INPUT_LABEL_PROPS}
                    inputProps={UPPERCASE_INPUT_PROPS}
                    sx={inputSx}
                  >
                    <MenuItem value="">Selecione o estado</MenuItem>
                    {ESTADOS_BRASILEIROS.map((estadoOption) => (
                      <MenuItem key={estadoOption.sigla} value={estadoOption.sigla}>
                        {estadoOption.sigla} - {estadoOption.nome}
                      </MenuItem>
                    ))}
                  </Input>
                </div>
                <div className="flex flex-col">
                  <CidadeAutocomplete
                    value={cidade}
                    onChange={setCidade}
                    estado={estado}
                    label="Cidade"
                    placeholder="Digite O Nome Da Cidade"
                    required={false}
                    disabled={!estado}
                    onValidationChange={setCidadeValida}
                    onCidadeSelecionada={(_, codigoIbge) => setCodigoCidadeIbge(codigoIbge)}
                    className="w-full"
                    size="small"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        height: '38px',
                        backgroundColor: 'var(--color-primary-bg)',
                        borderRadius: '8px',
                      },
                      '& .MuiInputBase-input': {
                        padding: '8px 14px',
                        fontSize: '14px',
                      },
                    }}
                  />
                </div>
                <UppercaseLocaleInput
                  label="Complemento"
                  value={complemento}
                  onValueChange={setComplemento}
                  placeholder="Complemento"
                  size="small"
                  InputLabelProps={INPUT_LABEL_PROPS}
                  inputProps={UPPERCASE_INPUT_PROPS}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      height: '38px',
                      backgroundColor: 'var(--color-primary-bg)',
                      borderRadius: '8px',
                    },
                    '& .MuiInputBase-input': {
                      padding: '8px 14px',
                      fontSize: '14px',
                    },
                  }}
                />
              </div>
            </div>
          )}
          </div>

          <SeletorEtiquetasCliente
            selecionadas={etiquetaIds}
            onChange={setEtiquetaIds}
            disabled={isLoading}
            mensagemSemVinculo="Nenhuma etiqueta vinculada a esta pessoa."
          />

          {/* Botões de ação */}
          {!isEmbedded ? (
            <div className="flex justify-end gap-4 py-4">
              <Button
                type="button"
                onClick={handleCancel}
                variant="outlined"
                className="px-6 h-8 rounded-lg border-primary hover:bg-primary/10"
                sx={{
                  color: 'var(--color-primary)',
                  borderColor: 'var(--color-primary)',
                  '&:hover': {
                    backgroundColor: 'primary.100',
                  },
                }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isLoading || !nome}
                className="px-6 h-8 rounded-lg border-primary hover:bg-primary/90"
                sx={{
                  color: 'var(--color-info)',
                  borderColor: 'var(--color-primary)',
                  backgroundColor: 'var(--color-primary)',
                }}
              >
                {isLoading ? 'Salvando...' : isEditing ? 'Atualizar' : 'Salvar'}
              </Button>
            </div>
          ) : null}
        </form>
      </div>
    </div>
  )
})

NovoPessoa.displayName = 'NovoPessoa'

