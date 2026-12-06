import {
  dotsEntreModificadoresProducao,
  montarModeloProducao80mm,
  PRODUCAO_80MM,
  textoEscPosProducao,
  type ModeloProducao80mm,
} from '@/src/application/delivery/layoutProducao80mm'
import {
  origemModeloProducaoDeTicket,
  type OrigemModeloProducaoDeTicketOptions,
} from '@/src/application/delivery/origemModeloProducao'
import { qrPedidoModuleSizeForWidth } from '@/src/application/delivery/cupomPrintLayout'
import { headerIdentidadeComContorno } from '@/src/application/delivery/cupomPrintHeaderBlocks'
import type { DesenharCodigoBarrasPedido } from '@/src/application/ports/IDesenharCodigoBarrasPedido'
import type { DesenharSimboloPedidoLinha } from '@/src/application/ports/IDesenharSimboloPedidoLinha'
import type {
  DesenharMolduraIdentidade,
  DesenharPilulaProducao,
} from '@/src/application/ports/IDesenharPilulaProducao'
import type { DeliveryCupomSimboloPedido } from '@/src/shared/types/deliveryCupomTemplate'
import type {
  PrintAlign,
  PrintContentBlock,
  PrintDocument,
  PrintSize,
} from '@/src/application/ports/printDocument'
import type { VendaGestorTicket, VendaGestorTicketsResponse } from '@/src/shared/types/vendaGestorTickets'

export type DesenharSeparadorProducao = () => string | null

export type MapTicketToProducaoHibridoOptions = OrigemModeloProducaoDeTicketOptions & {
  desenharPilula?: DesenharPilulaProducao
  desenharMolduraIdentidade?: DesenharMolduraIdentidade
  desenharSeparador?: DesenharSeparadorProducao
  desenharCodigoBarras?: DesenharCodigoBarrasPedido
  desenharSimboloPedidoLinha?: DesenharSimboloPedidoLinha
  simboloPedido?: DeliveryCupomSimboloPedido
  /** InnerPrinter Sunmi: 58 mm / 32 colunas. Default 80 mm. */
  papelMm?: 58 | 80
}

const SIZE_COMPLEMENTO: PrintSize = 'double-b'

function pushTexto(
  content: PrintContentBlock[],
  text: string,
  opts: { align?: PrintAlign; bold?: boolean; size?: PrintSize }
): void {
  if (!text) return
  content.push({
    type: 'text',
    text,
    align: opts.align,
    bold: opts.bold,
    size: opts.size,
  })
}

function pushSeparador(
  content: PrintContentBlock[],
  desenharSeparador?: DesenharSeparadorProducao
): void {
  const png = desenharSeparador?.()
  if (png) {
    content.push({ type: 'image', data: png, align: 'center' })
    return
  }
  content.push({ type: 'divider' })
}

function pushPilula(
  content: PrintContentBlock[],
  texto: string,
  variante: 'senha' | 'identidade' | 'codigo',
  desenharPilula?: DesenharPilulaProducao
): void {
  const png = desenharPilula?.(texto, variante)
  if (png) {
    content.push({ type: 'image', data: png, align: 'center' })
    return
  }
  pushTexto(content, texto, { align: 'center', bold: true, size: 'double' })
}

function pushSimboloPedido(
  content: PrintContentBlock[],
  payload: string,
  simboloPedido: DeliveryCupomSimboloPedido,
  desenharCodigoBarras?: DesenharCodigoBarrasPedido,
  papelMm: 58 | 80 = 80
): void {
  if (simboloPedido === 'nenhum') return
  if (simboloPedido === 'codigo_barras') {
    const png = desenharCodigoBarras?.(payload)
    if (png) {
      content.push({ type: 'image', data: png, align: 'center' })
      return
    }
    pushTexto(content, payload, { align: 'center', bold: true, size: 'normal' })
    return
  }
  content.push({
    type: 'qrcode',
    data: payload,
    moduleSize: qrPedidoModuleSizeForWidth(papelMm),
  })
}

function pushRodapeESimbolo(
  content: PrintContentBlock[],
  modelo: ModeloProducao80mm,
  simboloPedido: DeliveryCupomSimboloPedido,
  desenharCodigoBarras?: DesenharCodigoBarrasPedido,
  desenharSimboloPedidoLinha?: DesenharSimboloPedidoLinha,
  papelMm: 58 | 80 = 80
): void {
  const payload = modelo.codigoBarras
  const linhasTexto = [modelo.resumo, ...modelo.rodape].filter(Boolean)
  if (payload && simboloPedido !== 'nenhum' && desenharSimboloPedidoLinha) {
    const png = desenharSimboloPedidoLinha({
      payload,
      tipo: simboloPedido === 'codigo_barras' ? 'codigo_barras' : 'qrcode',
      linhas: [...linhasTexto, payload],
    })
    if (png) {
      content.push({ type: 'image', data: png, align: 'left' })
      return
    }
  }
  pushTexto(content, textoEscPosProducao(modelo.resumo), {
    align: 'center',
    bold: true,
    size: 'small',
  })
  for (const linha of modelo.rodape) {
    pushTexto(content, linha, { align: 'center', bold: true, size: 'small' })
  }
  if (payload) {
    pushSimboloPedido(content, payload, simboloPedido, desenharCodigoBarras, papelMm)
  }
}

export function modeloToProducaoHibridoContent(
  modelo: ModeloProducao80mm,
  desenharPilula?: DesenharPilulaProducao,
  desenharSeparador?: DesenharSeparadorProducao,
  desenharMolduraIdentidade?: DesenharMolduraIdentidade,
  simboloPedido: DeliveryCupomSimboloPedido = 'nenhum',
  desenharCodigoBarras?: DesenharCodigoBarrasPedido,
  desenharSimboloPedidoLinha?: DesenharSimboloPedidoLinha,
  papelMm: 58 | 80 = 80
): PrintContentBlock[] {
  const content: PrintContentBlock[] = []
  if (modelo.reimpressao) {
    pushTexto(content, '** REIMPRESSAO **', { align: 'center', bold: true, size: 'normal' })
  }
  if (modelo.empresa) {
    pushTexto(content, modelo.empresa, { align: 'center', bold: true, size: 'normal' })
  }
  if (modelo.senha) pushPilula(content, modelo.senha, 'senha', desenharPilula)
  if (modelo.conferencia) {
    pushTexto(content, '*** VIA DE CONFERENCIA ***', { align: 'center', bold: true, size: 'normal' })
  }
  if (modelo.unidade) pushPilula(content, modelo.unidade, 'codigo', desenharPilula)
  if (modelo.identidade.primaria) {
    const primariaComCliente = modelo.identidade.primaria.includes(' | ')
    if (primariaComCliente) {
      pushTexto(content, textoEscPosProducao(modelo.identidade.primaria), {
        align: 'center',
        bold: true,
        size: 'double-b',
      })
    } else {
      content.push(...headerIdentidadeComContorno(modelo.identidade.primaria, desenharMolduraIdentidade))
    }
  }
  if (modelo.identidade.secundaria) {
    content.push({ type: 'feed', lines: PRODUCAO_80MM.linhasAposCodigoIdentidade })
    pushTexto(content, textoEscPosProducao(modelo.identidade.secundaria), {
      align: 'center',
      bold: true,
      size: 'double-b',
    })
    content.push({ type: 'feed', lines: PRODUCAO_80MM.linhasAposNomeCliente })
  } else if (modelo.identidade.primaria.includes(' | ')) {
    content.push({ type: 'feed', lines: PRODUCAO_80MM.linhasAposNomeCliente })
  }
  for (const item of modelo.itens) {
    pushTexto(content, item.produto, { align: 'left', bold: true, size: 'double' })
    item.extras.forEach((extra, i) => {
      content.push({ type: 'text', text: extra, align: 'left', bold: true, size: SIZE_COMPLEMENTO })
      if (i < item.extras.length - 1) {
        content.push({
          type: 'feed',
          dots: dotsEntreModificadoresProducao(extra, item.extras[i + 1] ?? ''),
        })
      }
    })
    pushSeparador(content, desenharSeparador)
  }
  if (modelo.itens.length === 0) pushSeparador(content, desenharSeparador)
  if (modelo.observacaoPedido) {
    pushTexto(content, 'OBSERVACAO DO PEDIDO', { align: 'center', bold: true, size: 'normal' })
    pushTexto(content, modelo.observacaoPedido, {
      align: 'center',
      bold: true,
      size: SIZE_COMPLEMENTO,
    })
    pushSeparador(content, desenharSeparador)
  }
  content.push({ type: 'feed', lines: PRODUCAO_80MM.linhasAposPontilhadoRodape })
  pushRodapeESimbolo(
    content,
    modelo,
    simboloPedido,
    desenharCodigoBarras,
    desenharSimboloPedidoLinha,
    papelMm
  )
  content.push({ type: 'feed', lines: PRODUCAO_80MM.linhasAntesDoCorte })
  content.push({ type: 'cut' })
  return content
}

export function mapTicketToProducaoHibridoDocument(
  root: VendaGestorTicketsResponse,
  ticket: VendaGestorTicket,
  options?: MapTicketToProducaoHibridoOptions
): PrintDocument {
  const modelo = montarModeloProducao80mm(origemModeloProducaoDeTicket(root, ticket, options))
  const papelMm = options?.papelMm === 58 ? 58 : 80
  return {
    type: 'ORDER',
    columns: papelMm === 58 ? 32 : PRODUCAO_80MM.colunasFonteA,
    content: modeloToProducaoHibridoContent(
      modelo,
      options?.desenharPilula,
      options?.desenharSeparador,
      options?.desenharMolduraIdentidade,
      options?.simboloPedido === 'qrcode' || options?.simboloPedido === 'codigo_barras'
        ? options.simboloPedido
        : 'nenhum',
      options?.desenharCodigoBarras,
      options?.desenharSimboloPedidoLinha,
      papelMm
    ),
  }
}
