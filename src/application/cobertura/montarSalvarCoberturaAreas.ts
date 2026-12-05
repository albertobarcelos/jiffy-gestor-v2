import type {
  AreaEntregaDTO,
  UpdateAreaEntregaInput,
} from '@/src/application/dto/delivery/CoberturaEntregaDTO'
import {
  ativoCoberturaPendente,
  parsePrazoDraftCobertura,
  parseTaxaDraftCobertura,
} from '@/src/application/cobertura/parseDraftCobertura'
import {
  latLngPathsToGeoJsonPolygon,
  type GeoJsonPolygon,
  type LatLngLiteral,
} from '@/src/shared/types/geoJsonPolygon'

/** Área desenhada ainda não persistida — nome, taxa e prazo entram no Salvar do painel. */
export type AreaCoberturaRascunho = {
  id: string
  paths: LatLngLiteral[]
  /** Origem do desenho. Círculo vira Polygon desta área — não vai para raios-entrega. */
  forma?: 'circulo' | 'poligono'
  nome: string
  valorTaxa: string
  /** Minutos, já preenchido com o padrão e editável antes do Salvar. */
  tempoEntrega: string
  ativo: boolean
}

export type AreaCoberturaPatch = {
  id: string
  input: UpdateAreaEntregaInput
}

export type AreaCoberturaCriacao = {
  id: string
  area: GeoJsonPolygon
  nome: string
  valorTaxa: number
  tempoEntregaInMinutes: number
  ativo: boolean
}

export type ResultadoMontagemCoberturaAreas =
  | { ok: true; patches: AreaCoberturaPatch[]; criacoes: AreaCoberturaCriacao[] }
  | { ok: false; erro: string }

/**
 * Monta patches de atualização + geometrias de criação a partir dos rascunhos do painel.
 * Puro: validação de nome/taxa/prazo/geometria sem efeitos colaterais.
 */
export function montarSalvarCoberturaAreas(params: {
  areas: AreaEntregaDTO[]
  taxasAreaDraft: Record<string, string>
  prazosAreaDraft: Record<string, string>
  ativosAreaDraft: Record<string, boolean>
  nomesAreaDraft: Record<string, string>
  geometriasAreaDraft: Record<string, LatLngLiteral[]>
  areasCriacaoDraft: AreaCoberturaRascunho[]
}): ResultadoMontagemCoberturaAreas {
  const {
    areas,
    taxasAreaDraft,
    prazosAreaDraft,
    ativosAreaDraft,
    nomesAreaDraft,
    geometriasAreaDraft,
    areasCriacaoDraft,
  } = params

  const patches: AreaCoberturaPatch[] = []
  for (const area of areas) {
    const input: UpdateAreaEntregaInput = {}
    const brutoNome = nomesAreaDraft[area.id]
    if (brutoNome != null) {
      const nome = brutoNome.trim()
      if (!nome) {
        return {
          ok: false,
          erro: `Informe o nome de ${area.nome?.trim() || 'área sem nome'}.`,
        }
      }
      if (nome !== (area.nome ?? '').trim()) input.nome = nome
    }
    const brutoTaxa = taxasAreaDraft[area.id]
    if (brutoTaxa != null) {
      const valor = parseTaxaDraftCobertura(brutoTaxa)
      if (valor === null) {
        return {
          ok: false,
          erro: `Taxa inválida em ${area.nome?.trim() || 'área sem nome'}.`,
        }
      }
      if (valor !== area.valorTaxa) input.valorTaxa = valor
    }
    const brutoPrazo = prazosAreaDraft[area.id]
    if (brutoPrazo != null) {
      const minutos = parsePrazoDraftCobertura(brutoPrazo)
      if (minutos === null) {
        return {
          ok: false,
          erro: `Prazo inválido em ${area.nome?.trim() || 'área sem nome'}. Use minutos inteiros.`,
        }
      }
      if (minutos !== area.tempoEntregaInMinutes) input.tempoEntregaInMinutes = minutos
    }
    if (ativoCoberturaPendente(ativosAreaDraft[area.id], area.ativo)) {
      input.ativo = ativosAreaDraft[area.id]
    }
    const pathsDraft = geometriasAreaDraft[area.id]
    if (pathsDraft) {
      try {
        input.area = latLngPathsToGeoJsonPolygon(pathsDraft)
      } catch (error) {
        return {
          ok: false,
          erro:
            error instanceof Error
              ? error.message
              : `Geometria inválida em ${area.nome?.trim() || 'área sem nome'}.`,
        }
      }
    }
    if (
      input.nome !== undefined ||
      input.valorTaxa !== undefined ||
      input.tempoEntregaInMinutes !== undefined ||
      input.ativo !== undefined ||
      input.area !== undefined
    ) {
      patches.push({ id: area.id, input })
    }
  }

  const criacoes: AreaCoberturaCriacao[] = []
  for (const rascunho of areasCriacaoDraft) {
    const nome = rascunho.nome.trim()
    if (!nome) {
      return { ok: false, erro: 'Informe o nome da área nova.' }
    }
    const brutoTaxa = rascunho.valorTaxa.trim()
    if (!brutoTaxa) {
      return { ok: false, erro: `Informe a taxa de ${nome}.` }
    }
    const valorTaxa = parseTaxaDraftCobertura(brutoTaxa)
    if (valorTaxa === null) {
      return { ok: false, erro: `Taxa inválida em ${nome}.` }
    }
    const brutoPrazo = rascunho.tempoEntrega.trim()
    const tempoEntregaInMinutes = parsePrazoDraftCobertura(brutoPrazo)
    if (!brutoPrazo || tempoEntregaInMinutes === null) {
      return {
        ok: false,
        erro: `Prazo inválido em ${nome}. Use minutos inteiros.`,
      }
    }
    try {
      criacoes.push({
        id: rascunho.id,
        nome,
        valorTaxa,
        tempoEntregaInMinutes,
        ativo: rascunho.ativo,
        area: latLngPathsToGeoJsonPolygon(rascunho.paths),
      })
    } catch (error) {
      return {
        ok: false,
        erro: error instanceof Error ? error.message : `Geometria inválida em ${nome}.`,
      }
    }
  }

  return { ok: true, patches, criacoes }
}

/** Remove um rascunho de criação já persistido (idempotência do Salvar lote). */
export function removerRascunhoCriacaoPorId(
  rascunhos: AreaCoberturaRascunho[],
  id: string
): AreaCoberturaRascunho[] {
  return rascunhos.filter(rascunho => rascunho.id !== id)
}

export function mensagemSucessoSalvarCoberturaAreas(params: {
  criadas: number
  patches: AreaCoberturaPatch[]
}): string {
  const { criadas, patches } = params
  const mudouGeometria = patches.some(p => p.input.area !== undefined)
  const mudouTaxa = patches.some(p => p.input.valorTaxa !== undefined)
  const mudouPrazo = patches.some(p => p.input.tempoEntregaInMinutes !== undefined)
  const mudouAtivo = patches.some(p => p.input.ativo !== undefined)
  const mudouNome = patches.some(p => p.input.nome !== undefined)

  if (criadas > 0 && patches.length === 0) {
    return criadas === 1 ? 'Área criada.' : `${criadas} áreas criadas.`
  }
  if (criadas > 0) return 'Cobertura das áreas atualizada.'
  if (mudouGeometria && !mudouTaxa && !mudouPrazo && !mudouAtivo && !mudouNome) {
    return patches.length === 1
      ? 'Posição da área atualizada.'
      : `${patches.length} áreas reposicionadas.`
  }
  if (mudouNome && !mudouGeometria && !mudouTaxa && !mudouPrazo && !mudouAtivo) {
    return patches.length === 1 ? 'Nome da área atualizado.' : `${patches.length} nomes atualizados.`
  }
  if (mudouTaxa && mudouPrazo) return 'Taxas e prazos das áreas atualizados.'
  if (mudouPrazo) {
    return patches.length === 1 ? 'Prazo atualizado.' : `${patches.length} prazos atualizados.`
  }
  if (mudouTaxa) {
    return patches.length === 1 ? 'Taxa atualizada.' : `${patches.length} taxas atualizadas.`
  }
  return 'Cobertura das áreas atualizada.'
}
