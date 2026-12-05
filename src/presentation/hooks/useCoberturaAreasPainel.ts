'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { nomeAreaCoberturaPendente } from '@/src/application/cobertura/parseDraftCobertura'
import {
  mensagemSucessoSalvarCoberturaAreas,
  montarSalvarCoberturaAreas,
  removerRascunhoCriacaoPorId,
  type AreaCoberturaRascunho,
} from '@/src/application/cobertura/montarSalvarCoberturaAreas'
import type { AreaEntregaDTO } from '@/src/application/dto/delivery/CoberturaEntregaDTO'
import { isSalvarCoberturaAreasParcial } from '@/src/application/errors/SalvarCoberturaAreasParcialError'
import type {
  AcoesDesenhoCobertura,
  EstadoDesenhoCobertura,
  FerramentaCobertura,
} from '@/src/presentation/components/features/configuracoes/CoberturaDeliveryMap'
import {
  ativoCoberturaPendente,
  linhaTaxaPrazoPendente,
  mensagemFalhaLoteCobertura,
  type CoberturaPainelAba,
} from '@/src/presentation/components/features/configuracoes/coberturaPainelAbas'
import {
  useExcluirAreaEntregaDelivery,
  useSalvarCoberturaAreas,
} from '@/src/presentation/hooks/useAreasEntregaDelivery'
import {
  geoJsonToLatLngPath,
  latLngPathsToGeoJsonPolygon,
  type LatLngLiteral,
} from '@/src/shared/types/geoJsonPolygon'
import { geoJsonPolygonDeCirculo } from '@/src/shared/utils/geoJsonCircle'
import { showToast } from '@/src/shared/utils/toast'

const TEMPO_PADRAO_AREA_NOVA = 45

function mensagemErroArea(error: unknown): string {
  const msg = error instanceof Error ? error.message : 'Não foi possível salvar a área.'
  if (/sobrepos|overlap|intersect/i.test(msg)) {
    return 'Esta área sobrepõe outra já cadastrada. Ajuste o desenho e tente novamente.'
  }
  return msg
}

export type UseCoberturaAreasPainelParams = {
  areas: AreaEntregaDTO[]
  painelAba: CoberturaPainelAba
  onIrParaAbaAreas: () => void
  onExibirMapa: () => void
}

/**
 * Estado de UI do painel Taxas por Área. Persistência do Salvar fica no use case.
 */
export function useCoberturaAreasPainel({
  areas,
  painelAba,
  onIrParaAbaAreas,
  onExibirMapa,
}: UseCoberturaAreasPainelParams) {
  const salvarAreasMutation = useSalvarCoberturaAreas()
  const desativarAreaMutation = useExcluirAreaEntregaDelivery()

  const [areaDesativando, setAreaDesativando] = useState<AreaEntregaDTO | null>(null)
  const [ferramenta, setFerramenta] = useState<FerramentaCobertura>('navegar')
  const [areasCriacaoDraft, setAreasCriacaoDraft] = useState<AreaCoberturaRascunho[]>([])
  const [areaFormaEditandoId, setAreaFormaEditandoId] = useState<string | null>(null)
  const [pontosDesenho, setPontosDesenho] = useState(0)
  const [podeConcluirDesenho, setPodeConcluirDesenho] = useState(false)
  const [taxasAreaDraft, setTaxasAreaDraft] = useState<Record<string, string>>({})
  const [prazosAreaDraft, setPrazosAreaDraft] = useState<Record<string, string>>({})
  const [ativosAreaDraft, setAtivosAreaDraft] = useState<Record<string, boolean>>({})
  const [nomesAreaDraft, setNomesAreaDraft] = useState<Record<string, string>>({})
  const [geometriasAreaDraft, setGeometriasAreaDraft] = useState<Record<string, LatLngLiteral[]>>(
    {}
  )
  /** Remonta só os overlays de área (não o Google Map inteiro). */
  const [areasPoligonosEpoch, setAreasPoligonosEpoch] = useState(0)
  const acoesDesenhoRef = useRef<AcoesDesenhoCobertura | null>(null)

  const areasComDraft = useMemo(
    () =>
      areas.map(area => {
        const ativo = ativosAreaDraft[area.id] ?? area.ativo
        const nome = nomesAreaDraft[area.id] ?? area.nome
        const pathsDraft = geometriasAreaDraft[area.id]
        // Sempre espelha o rascunho (trocar Editar↔Mover↔mão mantém a forma atual).
        // Remount durante edição de vértices é evitado no Map (signature estável por área).
        if (!pathsDraft) {
          return { ...area, ativo, nome }
        }
        try {
          return { ...area, ativo, nome, area: latLngPathsToGeoJsonPolygon(pathsDraft) }
        } catch {
          return { ...area, ativo, nome }
        }
      }),
    [areas, ativosAreaDraft, geometriasAreaDraft, nomesAreaDraft]
  )

  const areasTaxaSignature = areas
    .map(
      area =>
        `${area.id}:${area.nome ?? ''}:${area.valorTaxa}:${area.tempoEntregaInMinutes}:${area.ativo ? 1 : 0}`
    )
    .join('|')
  useEffect(() => {
    setTaxasAreaDraft(
      Object.fromEntries(areas.map(area => [area.id, String(area.valorTaxa).replace('.', ',')]))
    )
    setPrazosAreaDraft(
      Object.fromEntries(areas.map(area => [area.id, String(area.tempoEntregaInMinutes)]))
    )
    setAtivosAreaDraft(Object.fromEntries(areas.map(area => [area.id, area.ativo])))
    setNomesAreaDraft(Object.fromEntries(areas.map(area => [area.id, area.nome ?? ''])))
    // Só ressincroniza quando id/nome/valor/prazo/ativo da API muda — não enquanto o operador edita.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areasTaxaSignature])

  const limparEdicaoForma = useCallback(() => {
    setAreaFormaEditandoId(null)
  }, [])

  const limparDesenhoEmAndamento = useCallback(() => {
    setFerramenta('navegar')
    setPontosDesenho(0)
    setPodeConcluirDesenho(false)
  }, [])

  const handleFerramentaChange = useCallback(
    (proxima: FerramentaCobertura) => {
      if (proxima !== 'editar') {
        limparEdicaoForma()
      }
      if (proxima === 'poligono' || proxima === 'circulo' || proxima === 'editar') {
        onExibirMapa()
      }
      setFerramenta(proxima)
    },
    [limparEdicaoForma, onExibirMapa]
  )

  useEffect(() => {
    if (painelAba === 'areas') return
    // Mantém geometrias/criação em memória — só sai do modo desenho/edição.
    setFerramenta('navegar')
    setPontosDesenho(0)
    setPodeConcluirDesenho(false)
    setAreaFormaEditandoId(null)
  }, [painelAba])

  const handleDesenhoEstadoChange = useCallback((estado: EstadoDesenhoCobertura) => {
    setPontosDesenho(estado.pontos)
    setPodeConcluirDesenho(estado.podeConcluir)
  }, [])

  const handleAcoesDesenhoProntas = useCallback((acoes: AcoesDesenhoCobertura | null) => {
    acoesDesenhoRef.current = acoes
  }, [])

  const handleSelecionarAreaParaEditar = useCallback((areaId: string) => {
    setAreaFormaEditandoId(areaId)
  }, [])

  const handleFormaAreaAlterada = useCallback((areaId: string, paths: LatLngLiteral[]) => {
    setAreaFormaEditandoId(prev => prev ?? areaId)
    setGeometriasAreaDraft(prev => ({ ...prev, [areaId]: paths }))
  }, [])

  const handleNomeAreaChange = useCallback((areaId: string, nome: string) => {
    setNomesAreaDraft(prev => ({ ...prev, [areaId]: nome }))
  }, [])

  const adicionarAreaCriacaoDraft = useCallback(
    (paths: LatLngLiteral[], forma: 'circulo' | 'poligono') => {
      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? `rascunho-${crypto.randomUUID()}`
          : `rascunho-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      setAreasCriacaoDraft(prev => [
        ...prev,
        {
          id,
          paths,
          forma,
          nome: `Área ${areas.length + prev.length + 1}`,
          valorTaxa: '',
          tempoEntrega: String(TEMPO_PADRAO_AREA_NOVA),
          ativo: true,
        },
      ])
      onIrParaAbaAreas()
      limparDesenhoEmAndamento()
    },
    [areas.length, limparDesenhoEmAndamento, onIrParaAbaAreas]
  )

  const handlePoligonoDesenhado = useCallback(
    (paths: LatLngLiteral[]) => {
      try {
        latLngPathsToGeoJsonPolygon(paths)
        adicionarAreaCriacaoDraft(paths, 'poligono')
      } catch (error) {
        showToast.error(error instanceof Error ? error.message : 'Polígono inválido')
        setFerramenta('poligono')
      }
    },
    [adicionarAreaCriacaoDraft]
  )

  const handleCirculoDesenhado = useCallback(
    (centro: LatLngLiteral, raioMetros: number) => {
      try {
        const geometria = geoJsonPolygonDeCirculo(centro, raioMetros)
        adicionarAreaCriacaoDraft(geoJsonToLatLngPath(geometria), 'circulo')
      } catch (error) {
        showToast.error(error instanceof Error ? error.message : 'Círculo inválido')
        setFerramenta('circulo')
      }
    },
    [adicionarAreaCriacaoDraft]
  )

  const handleAreaArrastada = useCallback((areaId: string, paths: LatLngLiteral[]) => {
    setGeometriasAreaDraft(prev => ({ ...prev, [areaId]: paths }))
  }, [])

  const handleAreaRascunhoArrastada = useCallback((id: string, paths: LatLngLiteral[]) => {
    setAreasCriacaoDraft(prev => prev.map(item => (item.id === id ? { ...item, paths } : item)))
  }, [])

  const handleApagarAreaRascunho = useCallback((id: string) => {
    setAreasCriacaoDraft(prev => prev.filter(item => item.id !== id))
  }, [])

  const handleNomeRascunhoChange = useCallback((id: string, nome: string) => {
    setAreasCriacaoDraft(prev => prev.map(item => (item.id === id ? { ...item, nome } : item)))
  }, [])

  const handleTaxaRascunhoChange = useCallback((id: string, valorTaxa: string) => {
    setAreasCriacaoDraft(prev =>
      prev.map(item => (item.id === id ? { ...item, valorTaxa } : item))
    )
  }, [])

  const handlePrazoRascunhoChange = useCallback((id: string, tempoEntrega: string) => {
    setAreasCriacaoDraft(prev =>
      prev.map(item => (item.id === id ? { ...item, tempoEntrega } : item))
    )
  }, [])

  const handleAtivoRascunhoChange = useCallback((id: string, ativo: boolean) => {
    setAreasCriacaoDraft(prev => prev.map(item => (item.id === id ? { ...item, ativo } : item)))
  }, [])

  const handleDesativarAreaNoMapa = useCallback(
    (areaId: string) => {
      const area = areas.find(item => item.id === areaId)
      if (!area) return
      setAreaDesativando(area)
    },
    [areas]
  )

  const handleToggleAreaAtivo = useCallback((areaId: string, ativo: boolean) => {
    setAtivosAreaDraft(prev => ({ ...prev, [areaId]: ativo }))
  }, [])

  const camposAreaPendentes = useMemo(() => {
    return areas.some(
      area =>
        linhaTaxaPrazoPendente(
          taxasAreaDraft[area.id] ?? '',
          prazosAreaDraft[area.id] ?? '',
          area.valorTaxa,
          area.tempoEntregaInMinutes
        ) ||
        ativoCoberturaPendente(ativosAreaDraft[area.id], area.ativo) ||
        nomeAreaCoberturaPendente(nomesAreaDraft[area.id], area.nome)
    )
  }, [areas, ativosAreaDraft, nomesAreaDraft, prazosAreaDraft, taxasAreaDraft])

  const geometriasAreaPendentes = Object.keys(geometriasAreaDraft).length > 0
  const criacaoAreasPendentes = areasCriacaoDraft.length > 0
  const areasPainelPendentes =
    camposAreaPendentes || geometriasAreaPendentes || criacaoAreasPendentes

  const salvandoAreas = salvarAreasMutation.isPending || desativarAreaMutation.isPending

  const sincronizarDraftsTaxaPrazoAtivo = useCallback(() => {
    setTaxasAreaDraft(
      Object.fromEntries(areas.map(area => [area.id, String(area.valorTaxa).replace('.', ',')]))
    )
    setPrazosAreaDraft(
      Object.fromEntries(areas.map(area => [area.id, String(area.tempoEntregaInMinutes)]))
    )
    setAtivosAreaDraft(Object.fromEntries(areas.map(area => [area.id, area.ativo])))
    setNomesAreaDraft(Object.fromEntries(areas.map(area => [area.id, area.nome ?? ''])))
  }, [areas])

  const descartarAlteracoesAreas = useCallback(() => {
    const tinhaGeometriaOuCriacao =
      Object.keys(geometriasAreaDraft).length > 0 || areasCriacaoDraft.length > 0
    setGeometriasAreaDraft({})
    setAreasCriacaoDraft([])
    limparEdicaoForma()
    limparDesenhoEmAndamento()
    sincronizarDraftsTaxaPrazoAtivo()
    if (tinhaGeometriaOuCriacao) setAreasPoligonosEpoch(n => n + 1)
  }, [
    areasCriacaoDraft.length,
    geometriasAreaDraft,
    limparDesenhoEmAndamento,
    limparEdicaoForma,
    sincronizarDraftsTaxaPrazoAtivo,
  ])

  const aplicarCriacoesPersistidas = useCallback((ids: string[]) => {
    if (ids.length === 0) return
    setAreasCriacaoDraft(prev => ids.reduce((acc, id) => removerRascunhoCriacaoPorId(acc, id), prev))
  }, [])

  const handleSalvarCoberturaAreas = useCallback(async (): Promise<boolean> => {
    const montagem = montarSalvarCoberturaAreas({
      areas,
      taxasAreaDraft,
      prazosAreaDraft,
      ativosAreaDraft,
      nomesAreaDraft,
      geometriasAreaDraft,
      areasCriacaoDraft,
    })
    if (!montagem.ok) {
      showToast.error(montagem.erro)
      return false
    }
    const { patches, criacoes } = montagem
    if (patches.length === 0 && criacoes.length === 0) {
      showToast.info('Nenhuma alteração para salvar.')
      return true
    }

    try {
      const resultado = await salvarAreasMutation.mutateAsync({ patches, criacoes })
      aplicarCriacoesPersistidas(resultado.criadasIds)

      if (resultado.patchesTotal > 0 && resultado.patchesOk < resultado.patchesTotal) {
        showToast.error(
          mensagemFalhaLoteCobertura({
            ok: resultado.patchesOk,
            total: resultado.patchesTotal,
          })
        )
        if (resultado.criadasIds.length > 0) setAreasPoligonosEpoch(n => n + 1)
        return false
      }

      const mudouGeometria = patches.some(p => p.input.area !== undefined)
      setGeometriasAreaDraft({})
      setAreasCriacaoDraft([])
      limparEdicaoForma()
      if (mudouGeometria || resultado.criadasIds.length > 0) setAreasPoligonosEpoch(n => n + 1)
      showToast.success(
        mensagemSucessoSalvarCoberturaAreas({
          criadas: resultado.criadasIds.length,
          patches,
        })
      )
      return true
    } catch (error) {
      if (isSalvarCoberturaAreasParcial(error)) {
        aplicarCriacoesPersistidas(error.criadasIds)
        if (error.criadasIds.length > 0) setAreasPoligonosEpoch(n => n + 1)
      }
      showToast.error(mensagemErroArea(error))
      return false
    }
  }, [
    aplicarCriacoesPersistidas,
    areas,
    areasCriacaoDraft,
    ativosAreaDraft,
    geometriasAreaDraft,
    limparEdicaoForma,
    nomesAreaDraft,
    prazosAreaDraft,
    salvarAreasMutation,
    taxasAreaDraft,
  ])

  const handleConfirmarDesativacaoArea = useCallback(async () => {
    if (!areaDesativando) return
    try {
      await desativarAreaMutation.mutateAsync(areaDesativando.id)
      showToast.success('Área desativada.')
      setAreaDesativando(null)
    } catch (error) {
      showToast.error(
        error instanceof Error ? error.message : 'Não foi possível desativar a área.'
      )
    }
  }, [areaDesativando, desativarAreaMutation])

  const cancelarDesenhoPoligono = useCallback(() => {
    if (acoesDesenhoRef.current) acoesDesenhoRef.current.cancelar()
    else limparDesenhoEmAndamento()
  }, [limparDesenhoEmAndamento])

  return {
    areasComDraft,
    areasCriacaoDraft,
    areaFormaEditandoId,
    areaDesativando,
    setAreaDesativando,
    ferramenta,
    setFerramenta,
    pontosDesenho,
    podeConcluirDesenho,
    taxasAreaDraft,
    setTaxasAreaDraft,
    prazosAreaDraft,
    setPrazosAreaDraft,
    ativosAreaDraft,
    nomesAreaDraft,
    areasPoligonosEpoch,
    acoesDesenhoRef,
    areasPainelPendentes,
    criacaoAreasPendentes,
    camposAreaPendentes,
    geometriasAreaPendentes,
    salvandoAreas,
    salvandoLoteAreas: salvarAreasMutation.isPending,
    desativandoArea: desativarAreaMutation.isPending,
    limparDesenhoEmAndamento,
    cancelarDesenhoPoligono,
    handleFerramentaChange,
    handleDesenhoEstadoChange,
    handleAcoesDesenhoProntas,
    handleSelecionarAreaParaEditar,
    handleFormaAreaAlterada,
    handleNomeAreaChange,
    handlePoligonoDesenhado,
    handleCirculoDesenhado,
    handleAreaArrastada,
    handleAreaRascunhoArrastada,
    handleApagarAreaRascunho,
    handleNomeRascunhoChange,
    handleTaxaRascunhoChange,
    handlePrazoRascunhoChange,
    handleAtivoRascunhoChange,
    handleDesativarAreaNoMapa,
    handleToggleAreaAtivo,
    handleSalvarCoberturaAreas,
    descartarAlteracoesAreas,
    handleConfirmarDesativacaoArea,
    desenharDesfazer: () => acoesDesenhoRef.current?.desfazer(),
    desenharConcluir: () => acoesDesenhoRef.current?.concluir(),
  }
}
