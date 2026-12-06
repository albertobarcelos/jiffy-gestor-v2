'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MdPrint, MdReceiptLong, MdRestartAlt } from 'react-icons/md'
import { mapTicketToGraphicPrintDocument } from '@/src/infrastructure/printing/mapTicketToGraphicPrintDocument'
import { mapTicketToPrintDocument } from '@/src/application/delivery/mapTicketToPrintDocument'
import { cupomTemplateParaImpressoraDestino } from '@/src/application/delivery/cupomTemplateParaImpressoraDestino'
import { mapTicketToProducaoHibridoDocument } from '@/src/application/delivery/mapTicketToProducaoHibridoDocument'
import { isSunmiInnerPrinterRef } from '@/src/domain/estacao-impressao/sunmiInnerPrinterRef'
import { printDeliveryCupom } from '@/src/infrastructure/printing/printDeliveryCupom'
import {
  desenharMolduraIdentidadePng,
  desenharPilulaProducaoPng,
} from '@/src/infrastructure/printing/pilulaProducaoPng'
import { desenharCodigoBarras128Png } from '@/src/infrastructure/printing/codigoBarras128Png'
import { desenharSimboloPedidoLinhaPng } from '@/src/infrastructure/printing/simboloPedidoLinhaPng'
import { desenharSeparadorTracejadoPng } from '@/src/shared/printing/receiptBitmaps'
import { showToast } from '@/src/shared/utils/toast'
import { useQuadroCompacto } from '@/src/presentation/components/features/kanban/hooks/useQuadroCompacto'
import { DeliveryConfigCollapsibleSection } from './DeliveryConfigCollapsibleSection'
import { larguraCupomDeliveryPx, renderDeliveryCupomHtml } from '@/src/application/delivery/renderDeliveryCupomHtml'
import {
  DEFAULT_DELIVERY_CUPOM_TEMPLATE,
  DELIVERY_CUPOM_MARGEM_LATERAL_MAX_MM,
  type DeliveryCupomModelo,
  type DeliveryCupomModeloFonteConfig,
  type DeliveryCupomTemplateConfig,
} from '@/src/shared/types/deliveryCupomTemplate'
import {
  CupomCampoInfo,
  DeliveryModoPapelInfoTooltip,
  DeliveryModoPapelToggle,
} from './DeliveryModoPapelToggle'
import {
  DeliverySimboloPedidoInfoTooltip,
  DeliverySimboloPedidoToggle,
} from './DeliverySimboloPedidoToggle'
import type {
  VendaGestorTicket,
  VendaGestorTicketsResponse,
} from '@/src/shared/types/vendaGestorTickets'

interface DeliveryCupomTemplateEditorProps {
  value: DeliveryCupomTemplateConfig
  onChange: (value: DeliveryCupomTemplateConfig) => void
  disabled?: boolean
  resetSectionsWhen?: unknown
  resolveImpressoraTeste?: (modelo: DeliveryCupomModelo) => string
}

function update<K extends keyof DeliveryCupomTemplateConfig>(
  value: DeliveryCupomTemplateConfig,
  key: K,
  next: DeliveryCupomTemplateConfig[K]
): DeliveryCupomTemplateConfig {
  return { ...value, [key]: next }
}

type FonteBlocoKey =
  | 'tamanhoFonteCabecalho'
  | 'tamanhoFontePedido'
  | 'tamanhoFonteClienteEndereco'
  | 'tamanhoFonteItens'
  | 'tamanhoFonteResumo'
  | 'tamanhoFontePagamento'
  | 'tamanhoFonteRodape'

type NegritoBlocoKey =
  | 'negritoCabecalho'
  | 'negritoPedido'
  | 'negritoClienteEndereco'
  | 'negritoItens'
  | 'negritoResumo'
  | 'negritoPagamento'
  | 'negritoRodape'

const MODELOS_CUPOM: Array<{ value: DeliveryCupomModelo; label: string; hint: string }> = [
  {
    value: 'producao',
    label: 'Produção',
    hint: 'Cupom da cozinha, para preparar o pedido.',
  },
  {
    value: 'expedicao',
    label: 'Expedição',
    hint: 'Cupom da entrega, com endereço e valores.',
  },
]

const FONTES_BLOCO: Array<{
  label: string
  key: FonteBlocoKey
  negritoKey: NegritoBlocoKey
  modelos: DeliveryCupomModelo[]
  labelPorModelo?: Partial<Record<DeliveryCupomModelo, string>>
}> = [
  { label: 'Cabeçalho', key: 'tamanhoFonteCabecalho', negritoKey: 'negritoCabecalho', modelos: ['producao', 'expedicao'] },
  { label: 'Pedido, data e previsão', key: 'tamanhoFontePedido', negritoKey: 'negritoPedido', modelos: ['producao', 'expedicao'] },
  {
    label: 'Cliente e endereço',
    key: 'tamanhoFonteClienteEndereco',
    negritoKey: 'negritoClienteEndereco',
    modelos: ['producao', 'expedicao'],
    labelPorModelo: { producao: 'Cliente' },
  },
  { label: 'Itens do pedido', key: 'tamanhoFonteItens', negritoKey: 'negritoItens', modelos: ['producao', 'expedicao'] },
  { label: 'Resumo do pedido', key: 'tamanhoFonteResumo', negritoKey: 'negritoResumo', modelos: ['expedicao'] },
  { label: 'Pagamento/cobrança', key: 'tamanhoFontePagamento', negritoKey: 'negritoPagamento', modelos: ['expedicao'] },
  { label: 'Empresa e rodapé', key: 'tamanhoFonteRodape', negritoKey: 'negritoRodape', modelos: ['producao', 'expedicao'] },
]

const TOGGLES_CUPOM: Array<{
  label: string
  key:
    | 'mostrarLogoTexto'
    | 'destacarProdutos'
    | 'mostrarTelefoneCliente'
    | 'mostrarEnderecoEntrega'
    | 'mostrarValores'
    | 'mostrarObservacaoPedido'
    | 'mostrarDataHora'
  modelos: DeliveryCupomModelo[]
}> = [
  { label: 'Mostrar nome/logo texto', key: 'mostrarLogoTexto', modelos: ['producao', 'expedicao'] },
  { label: 'Produtos em destaque', key: 'destacarProdutos', modelos: ['producao', 'expedicao'] },
  { label: 'Telefone do cliente', key: 'mostrarTelefoneCliente', modelos: ['expedicao'] },
  { label: 'Endereço de entrega', key: 'mostrarEnderecoEntrega', modelos: ['expedicao'] },
  { label: 'Valores', key: 'mostrarValores', modelos: ['expedicao'] },
  { label: 'Observação do pedido', key: 'mostrarObservacaoPedido', modelos: ['producao', 'expedicao'] },
  { label: 'Data/hora no rodapé', key: 'mostrarDataHora', modelos: ['producao', 'expedicao'] },
]

function parseFonteOpcional(value: string): number | null {
  if (!value.trim()) return null
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  return Math.floor(n)
}

function limitarFonteOpcional(value: number | null): number | null {
  if (value == null) return null
  return Math.min(18, Math.max(8, value))
}

const FONT_BLOCO_MIN = 8
const FONT_BLOCO_MAX = 18

function FonteBlocoInput(props: {
  label: string
  value: number | null
  padrao: number | null
  negrito: boolean
  disabled?: boolean
  onChange: (v: number | null) => void
  onNegritoChange: (v: boolean) => void
}) {
  const [draft, setDraft] = useState(props.value == null ? '' : String(props.value))

  useEffect(() => {
    setDraft(props.value == null ? '' : String(props.value))
  }, [props.value])

  const aplicarValor = (next: number | null) => {
    const limitado = limitarFonteOpcional(next)
    setDraft(limitado == null ? '' : String(limitado))
    props.onChange(limitado)
  }

  const stepDown = () => {
    if (props.disabled) return
    if (props.value == null) return
    if (props.value <= FONT_BLOCO_MIN) aplicarValor(null)
    else aplicarValor(props.value - 1)
  }

  const stepUp = () => {
    if (props.disabled) return
    if (props.value == null) aplicarValor(FONT_BLOCO_MIN)
    else aplicarValor(Math.min(FONT_BLOCO_MAX, props.value + 1))
  }

  const padraoAtivo = props.value !== props.padrao

  return (
    <div className="space-y-0.5">
      <label className="text-xs font-medium text-primary-text">{props.label}</label>
      <div className="flex flex-wrap items-center gap-1 overflow-visible">
        <div
          className={`inline-flex h-7 overflow-hidden rounded-md border border-gray-200 bg-white ${props.disabled ? 'opacity-60' : ''}`}
        >
          <button
            type="button"
            aria-label={`Diminuir fonte de ${props.label}`}
            disabled={props.disabled || props.value == null}
            onClick={stepDown}
            className="flex h-7 w-6 shrink-0 items-center justify-center border-r border-gray-200 text-sm font-normal leading-none text-secondary-text transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            −
          </button>
          <input
            type="text"
            inputMode="numeric"
            maxLength={3}
            value={draft}
            disabled={props.disabled}
            placeholder=""
            onChange={e => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 3)
              setDraft(digits)
              if (!digits) {
                props.onChange(null)
                return
              }
              props.onChange(parseFonteOpcional(digits))
            }}
            onBlur={() => {
              if (!draft.trim()) {
                aplicarValor(null)
                return
              }
              aplicarValor(parseFonteOpcional(draft))
            }}
            className="h-7 w-8 border-0 bg-transparent px-0 text-center text-xs tabular-nums outline-none focus:ring-0 disabled:cursor-not-allowed"
          />
          <button
            type="button"
            aria-label={`Aumentar fonte de ${props.label}`}
            disabled={props.disabled || (props.value != null && props.value >= FONT_BLOCO_MAX)}
            onClick={stepUp}
            className="flex h-7 w-6 shrink-0 items-center justify-center border-l border-gray-200 text-sm font-normal leading-none text-secondary-text transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            +
          </button>
        </div>
        <button
          type="button"
          aria-pressed={props.negrito}
          aria-label={`Negrito em ${props.label}`}
          disabled={props.disabled}
          onClick={() => props.onNegritoChange(!props.negrito)}
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-black transition-colors ${
            props.negrito
              ? 'border-secondary bg-secondary text-white hover:bg-secondary/90'
              : 'border-gray-200 bg-white text-primary-text hover:border-secondary/50'
          } ${props.disabled ? 'opacity-60' : ''}`}
        >
          N
        </button>
        <button
          type="button"
          disabled={props.disabled || !padraoAtivo}
          onClick={() => aplicarValor(props.padrao)}
          className={`h-7 shrink-0 rounded-md border px-2 text-xs font-semibold transition-colors ${
            padraoAtivo
              ? 'border-secondary bg-secondary text-white hover:bg-secondary/90 disabled:cursor-not-allowed disabled:opacity-50'
              : 'cursor-default border-gray-200 bg-white text-secondary-text disabled:opacity-60'
          } ${props.disabled ? 'opacity-60' : ''}`}
        >
          Padrão
        </button>
      </div>
    </div>
  )
}

function PreviewToggle(props: {
  label: string
  checked: boolean
  disabled?: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className={`flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-gray-100 ${props.disabled ? 'opacity-60' : ''}`}>
      <span className="font-medium text-primary-text">{props.label}</span>
      <input
        type="checkbox"
        checked={props.checked}
        disabled={props.disabled}
        onChange={e => props.onChange(e.target.checked)}
        className="h-4 w-4 accent-secondary"
      />
    </label>
  )
}

function sampleCupom(tipoCupom: VendaGestorTicket['tipoCupom']): {
  root: VendaGestorTicketsResponse
  ticket: VendaGestorTicket
} {
  return {
    root: {
      vendaId: 'preview',
      codigoVenda: 'TBIMLFJA',
      numeroVenda: 22,
      tipoVenda: 'entrega',
      dataPedido: '2026-05-02T15:18:00-04:00',
      dataPrevista: '2026-05-02T16:10:00-04:00',
      entregador: { nome: 'Thauan Barcelos' },
      tiradoPor: { nome: 'Carlos' },
      cliente: { nome: 'Joao', telefone: '(65) 9 9293-4536' },
      enderecoEntrega: {
        rua: 'Rua Teste',
        numero: '123',
        bairro: 'Bairro',
        cidade: 'Cidade',
        uf: 'MT',
        cep: '12345678',
        referencia: 'Próximo ao mercado',
      },
      observacaoPedido: 'Manda canudo',
      valorFinal: 30,
      resumoPedido: {
        valorItens: 20,
        valorAdicionais: 2,
        taxaEntrega: 8,
        valorTotal: 30,
      },
      pagamento: {
        status: 'pendente',
        cobrarCliente: true,
        meioPagamento: 'Dinheiro',
        valorCobrarNaEntrega: 30,
        valorReceber: 30,
        valorFaltante: 30,
      },
      empresa: {
        nomeExibicao: 'Espeto do Joaquim',
        cnpj: '12.345.678/0001-90',
        telefone: '(65) 3000-0000',
      },
      tickets: [],
      modoImpressaoDelivery: 'separado',
    },
    ticket: {
      ticketId: 'preview',
      tipoCupom,
      impressoraId: 'cozinha',
      impressoraNome: tipoCupom === 'producao' ? 'Cozinha' : 'Expedição',
      impressora: {
        nome: tipoCupom === 'producao' ? 'Cozinha' : 'Expedição',
        nomeImpressoraWindows: 'EPSON TM-T20',
      },
      copias: 1,
      itens: [
        {
          produtoId: '1',
          nomeProduto: 'X-Burger',
          quantidade: 2,
          valorFinal: 10,
          observacao: 'sem cebola',
          complementos: [
            { nome: 'Queijo', quantidade: 1, tipoImpactoPreco: 'aumenta', impressao: { valorFinal: 2 } },
            { nome: 'Bacon', quantidade: 1, tipoImpactoPreco: 'aumenta', impressao: { valorFinal: 2 } },
          ],
        },
        {
          produtoId: '2',
          nomeProduto: 'Coca Lata',
          quantidade: 1,
          valorFinal: 10,
        },
      ],
    },
  }
}

function CupomPreviewIframe({
  srcDoc,
  title,
  widthPx,
}: {
  srcDoc: string
  title: string
  widthPx: number
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const syncHeight = useCallback(() => {
    const iframe = iframeRef.current
    const doc = iframe?.contentDocument
    if (!doc) return

    doc.documentElement.style.overflow = 'hidden'
    doc.body.style.overflow = 'hidden'
    doc.body.style.margin = '0'

    const height = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight)
    iframe.style.height = `${height}px`
  }, [])

  useEffect(() => {
    syncHeight()
  }, [srcDoc, syncHeight])

  return (
    <iframe
      ref={iframeRef}
      title={title}
      srcDoc={srcDoc}
      scrolling="no"
      onLoad={syncHeight}
      className="mx-auto block overflow-hidden rounded border border-gray-100 bg-white"
      style={{ width: `${widthPx}px`, maxWidth: '100%' }}
    />
  )
}

export function DeliveryCupomTemplateEditor({
  value,
  onChange,
  disabled,
  resetSectionsWhen,
  resolveImpressoraTeste,
}: DeliveryCupomTemplateEditorProps) {
  const compacto = useQuadroCompacto()
  const [modeloSelecionado, setModeloSelecionado] = useState<DeliveryCupomModelo>('expedicao')
  const [imprimindoTeste, setImprimindoTeste] = useState(false)
  const fontesModelo: DeliveryCupomModeloFonteConfig = {
    ...DEFAULT_DELIVERY_CUPOM_TEMPLATE.fontesPorModelo[modeloSelecionado],
    ...value.fontesPorModelo?.[modeloSelecionado],
  }

  const updateFonteModelo = (patch: Partial<DeliveryCupomModeloFonteConfig>) => {
    onChange({
      ...value,
      fontesPorModelo: {
        ...DEFAULT_DELIVERY_CUPOM_TEMPLATE.fontesPorModelo,
        ...value.fontesPorModelo,
        [modeloSelecionado]: {
          ...fontesModelo,
          ...patch,
        },
      },
    })
  }

  const previewHtml = useMemo(() => {
    const producao = sampleCupom('producao')
    const expedicao = sampleCupom('expedicao')
    return {
      producao: renderDeliveryCupomHtml({
        ...producao,
        nomeEmpresa: 'Espeto do Joaquim',
        template: value,
      }),
      expedicao: renderDeliveryCupomHtml({
        ...expedicao,
        nomeEmpresa: 'Espeto do Joaquim',
        template: value,
      }),
    }
  }, [value])
  const modeloPreview = MODELOS_CUPOM.find(modelo => modelo.value === modeloSelecionado)
  const previewSelecionado = previewHtml[modeloSelecionado]
  const previewWidthPx = larguraCupomDeliveryPx(value.larguraMm)

  const imprimirTeste = async () => {
    const printerName = resolveImpressoraTeste?.(modeloSelecionado)?.trim() ?? ''
    if (!printerName) {
      showToast.warning(
        modeloSelecionado === 'producao'
          ? 'Vincule uma impressora da cozinha neste PC para imprimir o teste.'
          : 'Vincule a impressora de expedição neste PC para imprimir o teste.'
      )
      return
    }
    setImprimindoTeste(true)
    try {
      const sample = sampleCupom(modeloSelecionado === 'producao' ? 'producao' : 'expedicao')
      const templateDestino = cupomTemplateParaImpressoraDestino(value, printerName)
      const document =
        modeloSelecionado === 'producao'
          ? mapTicketToProducaoHibridoDocument(sample.root, sample.ticket, {
              simboloPedido: templateDestino.simboloPedido,
              papelMm: templateDestino.larguraMm,
              desenharPilula: desenharPilulaProducaoPng,
              desenharMolduraIdentidade: desenharMolduraIdentidadePng,
              desenharSeparador: desenharSeparadorTracejadoPng,
              desenharCodigoBarras: desenharCodigoBarras128Png,
              desenharSimboloPedidoLinha: desenharSimboloPedidoLinhaPng,
            })
          : templateDestino.modoPapel === 'grafico'
            ? await mapTicketToGraphicPrintDocument(sample.root, sample.ticket, {
                nomeEmpresa: 'Espeto do Joaquim',
                template: templateDestino,
                desenharMolduraIdentidade: desenharMolduraIdentidadePng,
              })
            : mapTicketToPrintDocument(sample.root, sample.ticket, {
                nomeEmpresa: 'Espeto do Joaquim',
                template: templateDestino,
                desenharPilula: desenharPilulaProducaoPng,
                desenharMolduraIdentidade: desenharMolduraIdentidadePng,
              })
      const result = await printDeliveryCupom({
        jobId: `teste-cupom-${modeloSelecionado}-${Date.now()}`,
        printerName,
        copies: 1,
        document,
      })
      if (result.ok) {
        const destino = isSunmiInnerPrinterRef(printerName)
          ? 'a impressora do aparelho'
          : printerName
        showToast.success(`Teste de ${modeloPreview?.label ?? 'cupom'} enviado para ${destino}.`)
        return
      }
      showToast.error(result.mensagem ?? 'Não foi possível imprimir o teste.')
    } catch (error) {
      showToast.error(error instanceof Error && error.message.trim() ? error.message : 'Falha ao montar o cupom de teste.')
    } finally {
      setImprimindoTeste(false)
    }
  }

  return (
    <DeliveryConfigCollapsibleSection
      icon={<MdReceiptLong className="h-5 w-5" aria-hidden />}
      title="Modelo visual do cupom"
      defaultExpanded={!compacto}
      resetExpandedWhen={resetSectionsWhen}
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
        <div className="space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-primary-text">Como imprimir no papel</label>
              <DeliveryModoPapelInfoTooltip />
            </div>
            <DeliveryModoPapelToggle
              value={value.modoPapel ?? 'grafico'}
              disabled={disabled}
              onChange={next => onChange(update(value, 'modoPapel', next))}
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-primary-text">Código do pedido no papel</label>
              <DeliverySimboloPedidoInfoTooltip />
            </div>
            <DeliverySimboloPedidoToggle
              value={value.simboloPedido ?? 'nenhum'}
              disabled={disabled}
              onChange={next => onChange(update(value, 'simboloPedido', next))}
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-primary-text">Modelo do cupom</label>
              <CupomCampoInfo
                texto="Produção é o cupom da cozinha, com o que precisa para preparar. Expedição é o que vai na entrega, com cliente, endereço e pagamento."
                ariaLabel="Modelo do cupom"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {MODELOS_CUPOM.map(modelo => {
                const selected = modeloSelecionado === modelo.value
                return (
                  <button
                    key={modelo.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => setModeloSelecionado(modelo.value)}
                    className={`rounded-lg border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      selected
                        ? 'border-secondary bg-secondary text-white'
                        : 'border-gray-200 bg-white text-primary-text hover:border-secondary/50'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{modelo.label}</span>
                    <span className={`mt-0.5 block text-xs ${selected ? 'text-white/85' : 'text-secondary-text'}`}>
                      {modelo.hint}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-primary-text">Largura</label>
              <select
                value={value.larguraMm}
                disabled={disabled}
                onChange={e => onChange(update(value, 'larguraMm', Number(e.target.value) === 58 ? 58 : 80))}
                className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-secondary disabled:opacity-60"
              >
                <option value={80}>80mm</option>
                <option value={58}>58mm</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-primary-text">Margem lateral (mm)</label>
              <input
                type="number"
                min={0}
                max={DELIVERY_CUPOM_MARGEM_LATERAL_MAX_MM}
                step={1}
                value={value.margemLateralMm}
                disabled={disabled}
                onChange={e =>
                  onChange(
                    update(
                      value,
                      'margemLateralMm',
                      Math.min(
                        DELIVERY_CUPOM_MARGEM_LATERAL_MAX_MM,
                        Math.max(0, Math.floor(Number(e.target.value) || 0))
                      )
                    )
                  )
                }
                className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-secondary disabled:opacity-60"
              />
              <p className="text-[11px] text-secondary-text">
                Aumente se o valor à direita estiver saindo cortado.
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <label className="text-sm font-semibold text-primary-text">Densidade</label>
                <CupomCampoInfo
                  texto="Define o espaço entre as linhas. Compacto economiza papel. Normal é o equilíbrio do dia a dia. Espaçoso deixa a leitura mais folgada."
                  ariaLabel="Densidade do cupom"
                />
              </div>
              <select
                value={value.densidade}
                disabled={disabled}
                onChange={e =>
                  onChange(update(value, 'densidade', e.target.value as DeliveryCupomTemplateConfig['densidade']))
                }
                className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-secondary disabled:opacity-60"
              >
                <option value="compacto">Compacto</option>
                <option value="normal">Normal</option>
                <option value="espacoso">Espaçoso</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-primary-text">Fonte base</label>
              <input
                type="number"
                min={10}
                max={18}
                value={value.tamanhoFonteBase}
                disabled={disabled}
                onChange={e =>
                  onChange(update(value, 'tamanhoFonteBase', Math.min(18, Math.max(10, Number(e.target.value) || 13))))
                }
                className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-secondary disabled:opacity-60"
              />
            </div>
          </div>

          <div className="rounded-lg border border-gray-100 bg-gray-50/80 p-3">
            <div className="mb-3 flex items-center gap-2">
              <h4 className="text-sm font-semibold text-primary-text">Fonte por bloco</h4>
              <CupomCampoInfo
                texto={`Ajuste o tamanho e o negrito de cada parte do cupom de ${modeloPreview?.label ?? 'modelo'}. Padrão volta para o tamanho de fábrica daquele bloco.`}
                ariaLabel="Fonte por bloco"
              />
            </div>
            <div className="grid grid-cols-1 gap-y-2">
              {FONTES_BLOCO.filter(bloco => bloco.modelos.includes(modeloSelecionado)).map(bloco => (
                <FonteBlocoInput
                  key={`${modeloSelecionado}-${bloco.key}`}
                  label={bloco.labelPorModelo?.[modeloSelecionado] ?? bloco.label}
                  value={fontesModelo[bloco.key]}
                  padrao={DEFAULT_DELIVERY_CUPOM_TEMPLATE.fontesPorModelo[modeloSelecionado][bloco.key]}
                  negrito={fontesModelo[bloco.negritoKey]}
                  disabled={disabled}
                  onChange={v => updateFonteModelo({ [bloco.key]: v })}
                  onNegritoChange={v => updateFonteModelo({ [bloco.negritoKey]: v })}
                />
              ))}
            </div>
          </div>

          <div className="grid gap-2 md:grid-cols-2">
            {TOGGLES_CUPOM.filter(item => item.modelos.includes(modeloSelecionado)).map(item => (
              <PreviewToggle
                key={item.key}
                label={item.label}
                checked={value[item.key]}
                disabled={disabled}
                onChange={v => onChange(update(value, item.key, v))}
              />
            ))}
          </div>

          <div className="grid items-end gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-primary-text">Texto extra no cabeçalho</label>
              <textarea
                rows={3}
                value={value.cabecalhoExtra}
                disabled={disabled}
                onChange={e => onChange(update(value, 'cabecalhoExtra', e.target.value.slice(0, 500)))}
                placeholder="Ex.: Obrigado pela preferência"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-secondary disabled:opacity-60"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-primary-text">Texto extra no rodapé</label>
              <textarea
                rows={3}
                value={value.rodapeExtra}
                disabled={disabled}
                onChange={e => onChange(update(value, 'rodapeExtra', e.target.value.slice(0, 500)))}
                placeholder="Ex.: Volte sempre"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-secondary disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-secondary-text">
                Preview {modeloPreview?.label ?? ''}
              </div>
              <p className="mt-0.5 text-[11px] text-secondary-text">
                Mostrando o modelo selecionado acima.
              </p>
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(DEFAULT_DELIVERY_CUPOM_TEMPLATE)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-secondary px-2.5 text-xs font-semibold text-secondary transition-colors hover:bg-secondary/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <MdRestartAlt className="h-3.5 w-3.5" />
              Restaurar padrão
            </button>
          </div>
          <div className="overflow-hidden rounded-lg bg-white p-2 shadow-inner">
            <CupomPreviewIframe
              key={modeloSelecionado}
              title={`Preview do cupom delivery ${modeloPreview?.label ?? modeloSelecionado}`}
              srcDoc={previewSelecionado}
              widthPx={previewWidthPx}
            />
          </div>
          <button
            type="button"
            disabled={disabled || imprimindoTeste}
            onClick={() => void imprimirTeste()}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-secondary bg-secondary px-3 text-sm font-semibold text-white transition-colors hover:bg-secondary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <MdPrint className="h-4 w-4" />
            {imprimindoTeste ? 'Imprimindo…' : 'Imprimir teste'}
          </button>
        </div>
      </div>
    </DeliveryConfigCollapsibleSection>
  )
}

