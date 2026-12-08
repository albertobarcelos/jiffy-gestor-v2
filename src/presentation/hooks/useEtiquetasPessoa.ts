'use client'

import { useCallback, useEffect, useState } from 'react'
import { EtiquetaPessoa } from '@/src/domain/entities/EtiquetaPessoa'
import { fetchGestorApi } from '@/src/presentation/utils/fetchGestorApi'
import { useAuthStore } from '@/src/presentation/stores/authStore'

async function mensagemResposta(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => ({}))
  const nome = data?.details?.fieldErrors?.nome?.[0]
  if (typeof nome === 'string' && nome.trim()) return nome
  if (typeof data?.error === 'string' && data.error.trim()) return data.error
  return fallback
}

function cabecalhos(): HeadersInit {
  const token = useAuthStore.getState().tenantAuth?.getAccessToken()
  return {
    Authorization: token ? `Bearer ${token}` : '',
    'Content-Type': 'application/json',
  }
}

export function useEtiquetasPessoa(ativo: boolean) {
  const [etiquetas, setEtiquetas] = useState<EtiquetaPessoa[]>([])
  const [carregando, setCarregando] = useState(false)
  const [carregou, setCarregou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    try {
      const response = await fetchGestorApi('/api/pessoas/etiquetas', { headers: cabecalhos() })
      if (!response.ok) {
        throw new Error(await mensagemResposta(response, 'Erro ao listar etiquetas'))
      }
      const data = await response.json()
      const items = Array.isArray(data.items) ? data.items : []
      setEtiquetas(items.map((item: Record<string, unknown>) => EtiquetaPessoa.fromJSON(item)))
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : 'Erro ao listar etiquetas'
      setErro(mensagem)
      throw error
    } finally {
      setCarregando(false)
      setCarregou(true)
    }
  }, [])

  useEffect(() => {
    if (!ativo) return
    void carregar().catch(() => undefined)
  }, [ativo, carregar])

  const criar = useCallback(async (nome: string) => {
    const response = await fetchGestorApi('/api/pessoas/etiquetas', {
      method: 'POST',
      headers: cabecalhos(),
      body: JSON.stringify({ nome }),
    })
    if (!response.ok) {
      throw new Error(await mensagemResposta(response, 'Erro ao criar etiqueta'))
    }
    await carregar()
  }, [carregar])

  const renomear = useCallback(async (id: string, nome: string) => {
    const response = await fetchGestorApi(`/api/pessoas/etiquetas/${id}`, {
      method: 'PATCH',
      headers: cabecalhos(),
      body: JSON.stringify({ nome }),
    })
    if (!response.ok) {
      throw new Error(await mensagemResposta(response, 'Erro ao renomear etiqueta'))
    }
    await carregar()
  }, [carregar])

  const excluir = useCallback(async (id: string) => {
    const response = await fetchGestorApi(`/api/pessoas/etiquetas/${id}`, {
      method: 'DELETE',
      headers: cabecalhos(),
    })
    if (!response.ok) {
      throw new Error(await mensagemResposta(response, 'Erro ao excluir etiqueta'))
    }
    await carregar()
  }, [carregar])

  return { etiquetas, carregando, carregou, erro, criar, renomear, excluir }
}
