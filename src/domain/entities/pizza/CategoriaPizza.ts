import { PizzaCadastroInvalidoError } from '@/src/domain/pizza/PizzaCadastroInvalidoError'
import type {
  CategoriaPizzaProps,
  RegraPrecoMultiplosSabores,
} from '@/src/domain/pizza/CategoriaPizzaProps'
import {
  validarRascunhoCategoriaPizza,
  type RascunhoCategoriaPizza,
} from '@/src/domain/pizza/validarRascunhoCategoriaPizza'

export class CategoriaPizza {
  private constructor(
    private readonly id: string,
    private readonly nome: string,
    private readonly ordem: number,
    private readonly corHex: string,
    private readonly iconName: string,
    private readonly regraPrecoMultiplosSabores: RegraPrecoMultiplosSabores,
    private readonly ativoLocal: boolean,
    private readonly ativo: boolean,
    private readonly permiteDesconto: boolean,
    private readonly permiteAcrescimo: boolean,
    private readonly impressorasIds: string[],
    private readonly imagemUrl: string | null,
    private readonly dataCriacao: string,
    private readonly dataAtualizacao: string
  ) {}

  static validarRascunho(rascunho: RascunhoCategoriaPizza): void {
    validarRascunhoCategoriaPizza(rascunho)
  }

  static create(input: CategoriaPizzaProps): CategoriaPizza {
    if (!input.id?.trim() || !input.nome?.trim()) {
      throw new PizzaCadastroInvalidoError('ID e nome da categoria pizza sao obrigatorios')
    }

    return new CategoriaPizza(
      input.id,
      input.nome.trim(),
      input.ordem,
      input.corHex,
      input.iconName,
      input.regraPrecoMultiplosSabores,
      input.ativoLocal,
      input.ativo,
      input.permiteDesconto,
      input.permiteAcrescimo,
      [...input.impressorasIds],
      input.imagemUrl,
      input.dataCriacao,
      input.dataAtualizacao
    )
  }

  static fromDatabase(input: CategoriaPizzaProps): CategoriaPizza {
    return CategoriaPizza.create(input)
  }

  getId(): string {
    return this.id
  }

  getNome(): string {
    return this.nome
  }

  getOrdem(): number {
    return this.ordem
  }

  getCorHex(): string {
    return this.corHex
  }

  getIconName(): string {
    return this.iconName
  }

  getRegraPrecoMultiplosSabores(): RegraPrecoMultiplosSabores {
    return this.regraPrecoMultiplosSabores
  }

  isAtivoLocal(): boolean {
    return this.ativoLocal
  }

  isAtivo(): boolean {
    return this.ativo
  }

  permiteDescontoAtivo(): boolean {
    return this.permiteDesconto
  }

  permiteAcrescimoAtivo(): boolean {
    return this.permiteAcrescimo
  }

  getImpressorasIds(): string[] {
    return [...this.impressorasIds]
  }

  getImagemUrl(): string | null {
    return this.imagemUrl
  }

  getDataCriacao(): string {
    return this.dataCriacao
  }

  getDataAtualizacao(): string {
    return this.dataAtualizacao
  }

  toJSON(): CategoriaPizzaProps {
    return {
      id: this.id,
      nome: this.nome,
      ordem: this.ordem,
      corHex: this.corHex,
      iconName: this.iconName,
      regraPrecoMultiplosSabores: this.regraPrecoMultiplosSabores,
      ativoLocal: this.ativoLocal,
      ativo: this.ativo,
      permiteDesconto: this.permiteDesconto,
      permiteAcrescimo: this.permiteAcrescimo,
      impressorasIds: [...this.impressorasIds],
      imagemUrl: this.imagemUrl,
      dataCriacao: this.dataCriacao,
      dataAtualizacao: this.dataAtualizacao,
    }
  }
}
