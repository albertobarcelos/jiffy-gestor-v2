import { PizzaCadastroInvalidoError } from '@/src/domain/pizza/PizzaCadastroInvalidoError'

export type PrecoSaborTamanho = {
  pizzaTamanhoId: string
  nome?: string
  precoCheio: number
}

export type SaborPizzaProps = {
  id: string
  nome: string
  descricao: string | null
  imagemUrl: string | null
  ativo: boolean
  ordem: number
  categoriaPizzaId: string
  dataCriacao: string
  dataAtualizacao: string
  precosTamanho: PrecoSaborTamanho[]
}

export class SaborPizza {
  private constructor(
    private readonly id: string,
    private readonly nome: string,
    private readonly descricao: string | null,
    private readonly imagemUrl: string | null,
    private readonly ativo: boolean,
    private readonly ordem: number,
    private readonly categoriaPizzaId: string,
    private readonly dataCriacao: string,
    private readonly dataAtualizacao: string,
    private readonly precosTamanho: PrecoSaborTamanho[]
  ) {}

  static create(input: SaborPizzaProps): SaborPizza {
    if (!input.id?.trim() || !input.nome?.trim()) {
      throw new PizzaCadastroInvalidoError('ID e nome do sabor pizza sao obrigatorios')
    }
    if (!input.categoriaPizzaId?.trim()) {
      throw new PizzaCadastroInvalidoError('Categoria do sabor pizza e obrigatoria')
    }

    return new SaborPizza(
      input.id,
      input.nome.trim(),
      input.descricao ?? null,
      input.imagemUrl ?? null,
      input.ativo,
      input.ordem,
      input.categoriaPizzaId,
      input.dataCriacao,
      input.dataAtualizacao,
      [...input.precosTamanho]
    )
  }

  static fromDatabase(input: SaborPizzaProps): SaborPizza {
    return SaborPizza.create(input)
  }

  static fromSummary(input: Omit<SaborPizzaProps, 'precosTamanho'>): SaborPizza {
    return SaborPizza.create({ ...input, precosTamanho: [] })
  }

  getId(): string {
    return this.id
  }

  getNome(): string {
    return this.nome
  }

  getDescricao(): string | null {
    return this.descricao
  }

  getImagemUrl(): string | null {
    return this.imagemUrl
  }

  isAtivo(): boolean {
    return this.ativo
  }

  getOrdem(): number {
    return this.ordem
  }

  getCategoriaPizzaId(): string {
    return this.categoriaPizzaId
  }

  getPrecosTamanho(): PrecoSaborTamanho[] {
    return [...this.precosTamanho]
  }

  getDataCriacao(): string {
    return this.dataCriacao
  }

  getDataAtualizacao(): string {
    return this.dataAtualizacao
  }

  toJSON(): SaborPizzaProps {
    return {
      id: this.id,
      nome: this.nome,
      descricao: this.descricao,
      imagemUrl: this.imagemUrl,
      ativo: this.ativo,
      ordem: this.ordem,
      categoriaPizzaId: this.categoriaPizzaId,
      dataCriacao: this.dataCriacao,
      dataAtualizacao: this.dataAtualizacao,
      precosTamanho: [...this.precosTamanho],
    }
  }
}
