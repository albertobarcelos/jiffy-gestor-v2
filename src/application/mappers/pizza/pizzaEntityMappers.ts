import { CategoriaPizza } from '@/src/domain/entities/pizza/CategoriaPizza'
import { SaborPizza } from '@/src/domain/entities/pizza/SaborPizza'
import type {
  CategoriaPizza as CategoriaPizzaRecord,
  SaborPizza as SaborPizzaRecord,
  SaborPizzaSummary,
} from '@/src/shared/types/pizza'

export function mapCategoriaPizzaToEntity(input: CategoriaPizzaRecord): CategoriaPizza {
  return CategoriaPizza.create({
    id: input.id,
    nome: input.nome,
    ordem: input.ordem,
    corHex: input.corHex,
    iconName: input.iconName,
    regraPrecoMultiplosSabores: input.regraPrecoMultiplosSabores,
    ativoLocal: input.ativoLocal,
    ativo: input.ativo,
    permiteDesconto: input.permiteDesconto ?? true,
    permiteAcrescimo: input.permiteAcrescimo ?? true,
    impressorasIds: [...(input.impressorasIds ?? [])],
    imagemUrl: input.imagemUrl ?? null,
    dataCriacao: input.dataCriacao,
    dataAtualizacao: input.dataAtualizacao,
  })
}

export function mapCategoriaPizzaFromEntity(entity: CategoriaPizza): CategoriaPizzaRecord {
  const snapshot = entity.toJSON()
  return {
    id: snapshot.id,
    nome: snapshot.nome,
    ordem: snapshot.ordem,
    corHex: snapshot.corHex,
    iconName: snapshot.iconName,
    regraPrecoMultiplosSabores: snapshot.regraPrecoMultiplosSabores,
    ativoLocal: snapshot.ativoLocal,
    ativo: snapshot.ativo,
    permiteDesconto: snapshot.permiteDesconto,
    permiteAcrescimo: snapshot.permiteAcrescimo,
    impressorasIds: snapshot.impressorasIds,
    imagemUrl: snapshot.imagemUrl,
    dataCriacao: snapshot.dataCriacao,
    dataAtualizacao: snapshot.dataAtualizacao,
  }
}

export function mapSaborPizzaToEntity(input: SaborPizzaRecord): SaborPizza {
  return SaborPizza.create({
    id: input.id,
    nome: input.nome,
    descricao: input.descricao,
    imagemUrl: input.imagemUrl ?? null,
    ativo: input.ativo,
    ordem: input.ordem,
    categoriaPizzaId: input.categoriaPizzaId,
    dataCriacao: input.dataCriacao,
    dataAtualizacao: input.dataAtualizacao,
    precosTamanho: [...(input.precosTamanho ?? [])],
  })
}

export function mapSaborPizzaSummaryToEntity(input: SaborPizzaSummary): SaborPizza {
  return SaborPizza.fromSummary({
    id: input.id,
    nome: input.nome,
    descricao: input.descricao,
    imagemUrl: input.imagemUrl ?? null,
    ativo: input.ativo,
    ordem: input.ordem,
    categoriaPizzaId: input.categoriaPizzaId,
    dataCriacao: input.dataCriacao,
    dataAtualizacao: input.dataAtualizacao,
  })
}

export function mapSaborPizzaFromEntity(entity: SaborPizza): SaborPizzaRecord {
  const snapshot = entity.toJSON()
  return {
    id: snapshot.id,
    nome: snapshot.nome,
    descricao: snapshot.descricao,
    imagemUrl: snapshot.imagemUrl,
    ativo: snapshot.ativo,
    ordem: snapshot.ordem,
    categoriaPizzaId: snapshot.categoriaPizzaId,
    dataCriacao: snapshot.dataCriacao,
    dataAtualizacao: snapshot.dataAtualizacao,
    precosTamanho: snapshot.precosTamanho.map(preco => ({
      pizzaTamanhoId: preco.pizzaTamanhoId,
      nome: preco.nome ?? '',
      precoCheio: preco.precoCheio,
    })),
  }
}
