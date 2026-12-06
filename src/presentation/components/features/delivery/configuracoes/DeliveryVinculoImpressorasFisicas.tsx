'use client'

import { useCallback, useEffect, useMemo, useState, type ReactNode, type SelectHTMLAttributes } from 'react'
import { MdKeyboardArrowDown } from 'react-icons/md'
import type { ImpressoraLogica } from '@/src/domain/estacao-impressao/EstacaoImpressao'
import {
  jaPediuDownloadJiffyPrint,
  marcarDownloadJiffyPrintIniciado,
  mensagemJiffyPrintIndisponivel,
} from '@/src/infrastructure/printing/agent/localAgentClient'
import {
  nomeFicheiroInstaladorJiffyPrint,
  urlInstaladorJiffyPrint,
} from '@/src/shared/constants/jiffyPrintSetup'
import { fetchAgentSystemPrinters } from '@/src/infrastructure/printing/agent/systemPrintersClient'
import {
  SUNMI_INNER_PRINTER_REF,
  isSunmiInnerPrinterRef,
} from '@/src/domain/estacao-impressao/sunmiInnerPrinterRef'
import {
  formatTcpPrinterRef,
  isTcpPrinterRef,
  parseTcpPrinterRef,
  refTcpEmEdicao,
  vinculoFisicoIncompativelComApk,
} from '@/src/domain/estacao-impressao/tcpPrinterRef'
import { CampoHostTcpImpressora } from './CampoHostTcpImpressora'
import { CampoPortaTcpImpressora } from './CampoPortaTcpImpressora'
import {
  MODO_IMPRESSAO_IMPRESSORA_OPCOES,
  parseModoImpressaoImpressora,
  type ModoImpressaoImpressora,
} from '@/src/domain/types/modoImpressaoImpressora'
import { CupomCampoInfo } from './DeliveryModoPapelToggle'

const OPCAO_TCP = '__tcp__'

const HINT_MODO_VIA_ESTACAO =
  'Como a cozinha recebe os itens nesta estação, no modo de cupom separado. Unificado e expedição não usam isto. Ficha no delivery sai como Normal.'

const SELECT_CLASS =
  'h-9 w-full cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white px-3 pr-9 text-sm outline-none transition-colors focus:border-secondary disabled:cursor-not-allowed disabled:opacity-60'

function VinculoSelect({
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return (
    <div className={`relative min-w-0 ${className ?? 'w-full'}`}>
      <select {...props} className={SELECT_CLASS}>
        {children}
      </select>
      <MdKeyboardArrowDown
        className="pointer-events-none absolute right-2 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
        aria-hidden
      />
    </div>
  )
}

type DeliveryVinculoImpressorasFisicasProps = {
  impressorasLogicas: ImpressoraLogica[]
  vinculos: Record<string, string>
  onChange: (vinculos: Record<string, string>) => void
  modos: Record<string, ModoImpressaoImpressora>
  onChangeModos: (modos: Record<string, ModoImpressaoImpressora>) => void
  disabled?: boolean
  enabled: boolean
  /** APK: `tcp://IP:porta` ou impressora do aparelho. Windows continua com spooler + rede. */
  somenteTcp?: boolean
}

export function DeliveryVinculoImpressorasFisicas(props: DeliveryVinculoImpressorasFisicasProps) {
  const {
    impressorasLogicas,
    vinculos,
    onChange,
    modos,
    onChangeModos,
    disabled,
    enabled,
    somenteTcp = false,
  } = props
  const [fisicas, setFisicas] = useState<string[]>([])
  const [carregandoFisicas, setCarregandoFisicas] = useState(false)
  const [erroFisicas, setErroFisicas] = useState<string | null>(null)
  const [downloadPedido, setDownloadPedido] = useState(false)

  useEffect(() => {
    setDownloadPedido(jaPediuDownloadJiffyPrint())
  }, [])

  const carregarFisicas = useCallback(async () => {
    if (!enabled || somenteTcp) return
    setCarregandoFisicas(true)
    setErroFisicas(null)
    try {
      const items = await fetchAgentSystemPrinters()
      setFisicas(items.map(item => item.name))
    } catch (error) {
      setFisicas([])
      setErroFisicas(
        error instanceof Error && !/failed to fetch/i.test(error.message)
          ? error.message
          : mensagemJiffyPrintIndisponivel()
      )
    } finally {
      setCarregandoFisicas(false)
    }
  }, [enabled, somenteTcp])

  useEffect(() => {
    if (!enabled || somenteTcp) return
    void carregarFisicas()
  }, [enabled, somenteTcp, carregarFisicas])

  useEffect(() => {
    if (!somenteTcp) return
    let mudou = false
    const next = { ...vinculos }
    for (const [id, nome] of Object.entries(next)) {
      if (vinculoFisicoIncompativelComApk(nome)) {
        next[id] = ''
        mudou = true
      }
    }
    if (mudou) onChange(next)
  }, [somenteTcp, vinculos, onChange])

  const opcoesFisicas = useMemo(() => {
    const seen = new Set<string>()
    const out: string[] = []
    for (const raw of [...fisicas, ...Object.values(vinculos)]) {
      const nome = raw.trim()
      if (!nome || isTcpPrinterRef(nome) || isSunmiInnerPrinterRef(nome)) continue
      const key = nome.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      out.push(nome)
    }
    return out
  }, [fisicas, vinculos])

  function setVinculo(impressoraId: string, value: string) {
    onChange({ ...vinculos, [impressoraId]: value })
  }

  function setModo(impressoraId: string, value: string) {
    onChangeModos({ ...modos, [impressoraId]: parseModoImpressaoImpressora(value) })
  }

  if (impressorasLogicas.length === 0) {
    return (
      <p className="text-xs text-amber-800">
        Nenhuma impressora lógica cadastrada. Cadastre em Configurações → Impressoras e volte aqui para
        vincular à impressora física {somenteTcp ? 'deste aparelho' : 'deste PC'}.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {erroFisicas && !somenteTcp ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <p>{erroFisicas}</p>
          <p className="mt-1 text-xs">
            Cozinha, Caixa e as outras linhas são só os nomes do Gestor. A impressora de verdade
            aparece no menu depois que o Jiffy Print estiver aberto.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={urlInstaladorJiffyPrint()}
              download={nomeFicheiroInstaladorJiffyPrint()}
              className="inline-flex rounded-lg bg-secondary px-3 py-2 text-sm font-semibold text-white hover:opacity-90"
              onClick={() => {
                marcarDownloadJiffyPrintIniciado()
                setDownloadPedido(true)
              }}
            >
              {downloadPedido ? 'Baixar de novo' : 'Baixar o Jiffy Print'}
            </a>
            <button
              type="button"
              className="inline-flex rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
              onClick={() => void carregarFisicas()}
              disabled={carregandoFisicas || disabled}
            >
              Já instalei — tentar de novo
            </button>
          </div>
          {downloadPedido ? (
            <p
              role="status"
              className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
            >
              Download iniciado. Procure <strong>{nomeFicheiroInstaladorJiffyPrint()}</strong> na
              pasta Downloads, instale, abra o Jiffy Print e depois clique em «Já instalei —
              tentar de novo».
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-gray-100 bg-white ring-1 ring-gray-100">
        <div className="hidden grid-cols-[9rem_minmax(0,1fr)_11rem] items-center gap-3 border-b border-gray-100 px-3 py-2 text-xs font-semibold text-secondary-text sm:grid">
          <span>Impressora</span>
          <span>{somenteTcp ? 'Deste aparelho' : 'Deste PC'}</span>
          <span className="flex items-center gap-1">
            Via de produção
            <CupomCampoInfo texto={HINT_MODO_VIA_ESTACAO} ariaLabel="Via de produção" />
          </span>
        </div>
        <ul className="divide-y divide-gray-100">
          {impressorasLogicas.map(logica => {
            const atual = vinculos[logica.id]?.trim() ?? ''
            const usandoSunmi = isSunmiInnerPrinterRef(atual)
            const usandoTcp = !usandoSunmi && (isTcpPrinterRef(atual) || refTcpEmEdicao(atual))
            const tcp = parseTcpPrinterRef(atual)
            const selectValue = usandoSunmi
              ? SUNMI_INNER_PRINTER_REF
              : usandoTcp
                ? OPCAO_TCP
                : somenteTcp
                  ? atual
                    ? OPCAO_TCP
                    : ''
                  : atual
            const bloquearPorAgente = !somenteTcp && (carregandoFisicas || Boolean(erroFisicas))
            const modoAtual = parseModoImpressaoImpressora(modos[logica.id])
            const hintModo = MODO_IMPRESSAO_IMPRESSORA_OPCOES.find(o => o.valor === modoAtual)?.hint

            return (
              <li key={logica.id} className="space-y-2 px-3 py-2.5">
                <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[9rem_minmax(0,1fr)_11rem] sm:gap-3">
                  <label
                    htmlFor={`vinculo-fisica-${logica.id}`}
                    title={logica.nome}
                    className="truncate text-sm font-semibold text-primary-text"
                  >
                    {logica.nome}
                  </label>
                  <VinculoSelect
                    id={`vinculo-fisica-${logica.id}`}
                    value={selectValue}
                    disabled={disabled || bloquearPorAgente}
                    onChange={e => {
                      const value = e.target.value
                      if (value === OPCAO_TCP) {
                        setVinculo(
                          logica.id,
                          formatTcpPrinterRef(tcp?.host || '192.168.0.10', tcp?.port ?? 9100)
                        )
                        return
                      }
                      setVinculo(logica.id, value)
                    }}
                  >
                    <option value="">Não vinculada</option>
                    {somenteTcp ? (
                      <option value={SUNMI_INNER_PRINTER_REF}>Impressora do aparelho</option>
                    ) : (
                      opcoesFisicas.map(nome => (
                        <option key={nome} value={nome}>
                          {nome}
                        </option>
                      ))
                    )}
                    <option value={OPCAO_TCP}>Rede (IP e porta)</option>
                  </VinculoSelect>
                  <div className="flex min-w-0 items-center gap-2 sm:block">
                    <span className="shrink-0 text-xs font-semibold text-secondary-text sm:hidden">
                      Via de produção
                    </span>
                    <VinculoSelect
                      id={`vinculo-modo-${logica.id}`}
                      value={modoAtual}
                      disabled={disabled}
                      title={hintModo}
                      aria-label={`Via de produção — ${logica.nome}`}
                      onChange={e => setModo(logica.id, e.target.value)}
                    >
                      {MODO_IMPRESSAO_IMPRESSORA_OPCOES.map(opcao => (
                        <option key={opcao.valor} value={opcao.valor}>
                          {opcao.label}
                        </option>
                      ))}
                    </VinculoSelect>
                  </div>
                </div>

                {usandoTcp || (somenteTcp && selectValue === OPCAO_TCP) ? (
                  <div className="flex flex-wrap items-center gap-2 sm:pl-[calc(9rem+0.75rem)]">
                    <CampoHostTcpImpressora
                      ariaLabel={`IP da impressora ${logica.nome}`}
                      host={tcp?.host ?? ''}
                      disabled={disabled || (!somenteTcp && Boolean(erroFisicas))}
                      onHostValido={host =>
                        setVinculo(logica.id, formatTcpPrinterRef(host, tcp?.port ?? 9100))
                      }
                    />
                    <CampoPortaTcpImpressora
                      ariaLabel={`Porta da impressora ${logica.nome}`}
                      porta={tcp?.port ?? null}
                      disabled={disabled || (!somenteTcp && Boolean(erroFisicas))}
                      onPortaValida={porta =>
                        setVinculo(
                          logica.id,
                          formatTcpPrinterRef(tcp?.host || '192.168.0.10', porta)
                        )
                      }
                    />
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
