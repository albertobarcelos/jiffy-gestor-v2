/**
 * Entidade de domínio representando um Cliente
 */
export interface Endereco {
  rua?: string
  numero?: string
  bairro?: string
  cidade?: string
  estado?: string
  cep?: string
  complemento?: string
  codigoCidadeIbge?: string
  codigoEstadoIbge?: string
}

export type EtiquetaCliente = {
  id: string
  nome: string
}

export class Cliente {
  private constructor(
    private readonly id: string,
    private readonly nome: string,
    private readonly razaoSocial?: string,
    private readonly cpf?: string,
    private readonly cnpj?: string,
    private readonly telefone?: string,
    private readonly email?: string,
    private readonly nomeFantasia?: string,
    /** Indicador da IE (ex.: SPED — 1 contribuinte, 2 isento, 9 não contribuinte) */
    private readonly indicadorInscricaoEstadual?: string,
    private readonly inscricaoEstadual?: string,
    private readonly ativo: boolean = true,
    private readonly empresaId?: string,
    private readonly endereco?: Endereco,
    /** Texto informativo retornado pela API (ex.: CPF/CNPJ prioritário) */
    private readonly mensagemApi?: string,
    private readonly etiquetas: EtiquetaCliente[] = []
  ) {}

  static create(
    id: string,
    nome: string,
    razaoSocial?: string,
    cpf?: string,
    cnpj?: string,
    telefone?: string,
    email?: string,
    nomeFantasia?: string,
    indicadorInscricaoEstadual?: string,
    inscricaoEstadual?: string,
    ativo: boolean = true,
    empresaId?: string,
    endereco?: Endereco,
    mensagemApi?: string,
    etiquetas: EtiquetaCliente[] = []
  ): Cliente {
    // Validação mais flexível - permite valores padrão
    const validId = id || `temp-${Date.now()}-${Math.random()}`
    const validNome = nome || razaoSocial || nomeFantasia || 'Empresa sem nome'

    return new Cliente(
      validId,
      validNome,
      razaoSocial,
      cpf,
      cnpj,
      telefone,
      email,
      nomeFantasia,
      indicadorInscricaoEstadual,
      inscricaoEstadual,
      ativo,
      empresaId,
      endereco,
      mensagemApi,
      etiquetas
    )
  }

  static fromJSON(data: any): Cliente {
    // Valores padrão se id ou nome estiverem ausentes
    // Tenta múltiplas variações de nomes de campos
    const id = data.id?.toString() || 
               data._id?.toString() || 
               data.empresaId?.toString() ||
               data.clienteId?.toString() ||
               `temp-${Date.now()}-${Math.random()}`
    
    const nome = data.nome?.toString() || 
                 data.name?.toString() || 
                 data.razaoSocial?.toString() ||
                 data.nomeFantasia?.toString() ||
                 data.empresaNome?.toString() ||
                 'Empresa sem nome'
    
    // CPF e CNPJ: preserva string vazia se existir, undefined se não existir
    const cpf = data.cpf !== undefined && data.cpf !== null ? String(data.cpf) : undefined
    const cnpj = data.cnpj !== undefined && data.cnpj !== null ? String(data.cnpj) : undefined

    const mensagemRaw = data.message ?? data.mensagem
    const mensagemApi =
      typeof mensagemRaw === 'string' && mensagemRaw.trim() !== ''
        ? mensagemRaw.trim()
        : undefined

    return Cliente.create(
      id,
      nome,
      data.razaoSocial?.toString() || data.razao_social?.toString(),
      cpf, // Usa a variável processada
      cnpj, // Usa a variável processada
      data.telefone?.toString() || data.phone?.toString(),
      data.email?.toString(),
      data.nomeFantasia?.toString() || data.nome_fantasia?.toString(),
      data.indicadorInscricaoEstadual != null && data.indicadorInscricaoEstadual !== ''
        ? String(data.indicadorInscricaoEstadual)
        : undefined,
      data.inscricaoEstadual != null && String(data.inscricaoEstadual).trim() !== ''
        ? String(data.inscricaoEstadual).trim()
        : undefined,
      data.ativo === true || data.ativo === 'true',
      data.empresaId?.toString() || data.empresa_id?.toString(),
      data.endereco || data.endereco_data
        ? {
            rua: (data.endereco?.rua || data.endereco_data?.rua)?.toString(),
            numero: (data.endereco?.numero || data.endereco_data?.numero)?.toString(),
            bairro: (data.endereco?.bairro || data.endereco_data?.bairro)?.toString(),
            cidade: (data.endereco?.cidade || data.endereco_data?.cidade)?.toString(),
            estado: (data.endereco?.estado || data.endereco_data?.estado)?.toString(),
            cep: (data.endereco?.cep || data.endereco_data?.cep)?.toString(),
            complemento: (data.endereco?.complemento || data.endereco_data?.complemento)?.toString(),
            codigoCidadeIbge: (data.endereco?.codigoCidadeIbge || data.endereco_data?.codigoCidadeIbge)?.toString(),
            codigoEstadoIbge: (data.endereco?.codigoEstadoIbge || data.endereco_data?.codigoEstadoIbge)?.toString(),
          }
        : undefined,
      mensagemApi,
      mapearEtiquetasCliente(data.etiquetas)
    )
  }

  getId(): string {
    return this.id
  }

  getNome(): string {
    return this.nome
  }

  getRazaoSocial(): string | undefined {
    return this.razaoSocial
  }

  getCpf(): string | undefined {
    return this.cpf
  }

  getCnpj(): string | undefined {
    return this.cnpj
  }

  getTelefone(): string | undefined {
    return this.telefone
  }

  getEmail(): string | undefined {
    return this.email
  }

  getNomeFantasia(): string | undefined {
    return this.nomeFantasia
  }

  getIndicadorInscricaoEstadual(): string | undefined {
    return this.indicadorInscricaoEstadual
  }

  getInscricaoEstadual(): string | undefined {
    return this.inscricaoEstadual
  }

  isAtivo(): boolean {
    return this.ativo
  }

  getEmpresaId(): string | undefined {
    return this.empresaId
  }

  getEndereco(): Endereco | undefined {
    return this.endereco
  }

  /** Mensagem informativa da API (quando existir), ex.: prioridade CPF sobre CNPJ */
  getMensagemApi(): string | undefined {
    return this.mensagemApi
  }

  getEtiquetas(): EtiquetaCliente[] {
    return this.etiquetas
  }

  toJSON() {
    const base = {
      id: this.id,
      nome: this.nome,
      razaoSocial: this.razaoSocial,
      cpf: this.cpf,
      cnpj: this.cnpj,
      telefone: this.telefone,
      email: this.email,
      nomeFantasia: this.nomeFantasia,
      indicadorInscricaoEstadual: this.indicadorInscricaoEstadual,
      inscricaoEstadual: this.inscricaoEstadual,
      ativo: this.ativo,
      empresaId: this.empresaId,
      endereco: this.endereco,
      etiquetas: this.etiquetas,
    }
    if (this.mensagemApi) {
      return { ...base, message: this.mensagemApi }
    }
    return base
  }
}

function mapearEtiquetasCliente(valor: unknown): EtiquetaCliente[] {
  if (!Array.isArray(valor)) return []
  return valor.flatMap(item => {
    if (!item || typeof item !== 'object') return []
    const registro = item as Record<string, unknown>
    const id = typeof registro.id === 'string' ? registro.id.trim() : ''
    const nome = typeof registro.nome === 'string' ? registro.nome.trim() : ''
    if (!id || !nome) return []
    return [{ id, nome }]
  })
}

