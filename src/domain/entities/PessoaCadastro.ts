import type { Endereco } from '@/src/domain/entities/Cliente'
import { ehPapelPessoa, type PapelPessoa } from '@/src/domain/entities/PapelPessoa'

export type EtiquetaResumo = {
  id: string
  nome: string
}

/**
 * Pessoa da empresa, com ou sem papel.
 * O PATCH não altera papéis: isso fica só na criação.
 */
export class PessoaCadastro {
  private constructor(
    private readonly id: string,
    private readonly nome: string,
    private readonly razaoSocial?: string,
    private readonly cpf?: string,
    private readonly cnpj?: string,
    private readonly telefone?: string,
    private readonly email?: string,
    private readonly nomeFantasia?: string,
    private readonly indicadorInscricaoEstadual?: string,
    private readonly inscricaoEstadual?: string,
    private readonly ativo: boolean = true,
    private readonly empresaId?: string,
    private readonly endereco?: Endereco,
    private readonly etiquetas: EtiquetaResumo[] = [],
    private readonly papeis: PapelPessoa[] = [],
    private readonly mensagemApi?: string
  ) {}

  static fromJSON(data: Record<string, unknown>): PessoaCadastro {
    const id = texto(data.id) || texto(data._id)
    const nome =
      texto(data.nome) ||
      texto(data.razaoSocial) ||
      texto(data.nomeFantasia) ||
      ''
    if (!id || !nome) {
      throw new Error('Resposta de pessoa sem id ou nome')
    }

    const enderecoBruto = (data.endereco ?? data.endereco_data) as
      | Record<string, unknown>
      | undefined

    return new PessoaCadastro(
      id,
      nome,
      texto(data.razaoSocial) || texto(data.razao_social),
      documento(data.cpf),
      documento(data.cnpj),
      texto(data.telefone),
      texto(data.email),
      texto(data.nomeFantasia) || texto(data.nome_fantasia),
      texto(data.indicadorInscricaoEstadual),
      texto(data.inscricaoEstadual),
      data.ativo === true || data.ativo === 'true',
      texto(data.empresaId) || texto(data.empresa_id),
      enderecoBruto ? mapearEndereco(enderecoBruto) : undefined,
      mapearEtiquetas(data.etiquetas),
      mapearPapeis(data.papeis),
      texto(data.message) || texto(data.mensagem)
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

  getMensagemApi(): string | undefined {
    return this.mensagemApi
  }

  getEtiquetas(): EtiquetaResumo[] {
    return this.etiquetas
  }

  getPapeis(): PapelPessoa[] {
    return this.papeis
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
      papeis: this.papeis,
    }
    if (this.mensagemApi) return { ...base, message: this.mensagemApi }
    return base
  }
}

function texto(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined
  const limpo = valor.trim()
  return limpo.length > 0 ? limpo : undefined
}

function documento(valor: unknown): string | undefined {
  if (valor === undefined || valor === null) return undefined
  return String(valor)
}

function mapearEndereco(data: Record<string, unknown>): Endereco {
  return {
    rua: texto(data.rua),
    numero: texto(data.numero),
    bairro: texto(data.bairro),
    cidade: texto(data.cidade),
    estado: texto(data.estado),
    cep: texto(data.cep),
    complemento: texto(data.complemento),
    codigoCidadeIbge: texto(data.codigoCidadeIbge),
    codigoEstadoIbge: texto(data.codigoEstadoIbge),
  }
}

function mapearEtiquetas(valor: unknown): EtiquetaResumo[] {
  if (!Array.isArray(valor)) return []
  return valor.flatMap(item => {
    if (!item || typeof item !== 'object') return []
    const registro = item as Record<string, unknown>
    const id = texto(registro.id)
    const nome = texto(registro.nome)
    if (!id || !nome) return []
    return [{ id, nome }]
  })
}

function mapearPapeis(valor: unknown): PapelPessoa[] {
  if (!Array.isArray(valor)) return []
  return valor.flatMap(item => (typeof item === 'string' && ehPapelPessoa(item) ? [item] : []))
}
