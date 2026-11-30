'use client'

import Image from 'next/image'
import { ClipboardList, MapPin, MessageCircle } from 'lucide-react'
import type { EnderecoClienteDeliveryPublicoDTO } from '@/src/application/dto/delivery-publico/DeliveryPublicoDTO'
import type { GeoJsonPoint } from '@/src/shared/types/geoJsonPoint'
import type { DeliveryTipoEntrega } from '../../../shared/stores/deliveryPreferenciaEntregaStore'
import { formatarResumoEnderecoPublico } from '@/src/application/mappers/ClienteDeliveryPublicoMapper'
import {
  calcularDistanciaAproximadaDaLoja,
  pontoClienteParaDistancia,
} from '../../../shared/utils/formatarDistanciaAproximadaDaLoja'
import { usePwaInstallPrompt } from '../../../shared/hooks/usePwaInstallPrompt'
import {
  DeliveryPwaInstallAndroidGuide,
  DeliveryPwaInstallBanner,
  DeliveryPwaInstallIosGuide,
} from '../../../shared/components/DeliveryPwaInstallBanner'
import {
  DeliveryCheckoutShellFooter,
  DeliveryCheckoutShellHeader,
} from './DeliveryCheckoutShell'
import { DeliveryDistanciaLojaHint } from './DeliveryDistanciaLojaHint'
import { DeliveryPedidoProgressoVertical } from './DeliveryPedidoProgressoVertical'
import type {
  StatusAcompanhamentoPedido,
  TransicaoAcompanhamentoPedido,
} from '@/src/domain/services/pedido/etapasAcompanhamentoPedido'

type DeliveryCheckoutSucessoModalProps = {
  slug: string
  nomeCliente: string
  tipoEntrega: DeliveryTipoEntrega
  modoTempo: 'imediato' | 'agendado'
  /** Janela do agendamento já formatada (ex.: "Hoje, 18:30 – 19:00"). */
  slotLabel?: string | null
  enderecoCliente: EnderecoClienteDeliveryPublicoDTO | null
  enderecoEmpresaTexto: string | null
  localizacaoEmpresa?: GeoJsonPoint | null
  nomeEmpresa?: string | null
  codigoVenda: string | null
  statusDelivery: StatusAcompanhamentoPedido
  transicoesStatus?: readonly TransicaoAcompanhamentoPedido[]
  /** Aviso de atualizações no WhatsApp. Só com o canal conectado no gestor. */
  canalWhatsAppAtivo?: boolean
  onVerPedido: () => void
  onVoltarAoCardapio: () => void
}

function primeiroNome(nome: string): string {
  const part = nome.trim().split(/\s+/)[0]
  return part || ''
}

export function DeliveryCheckoutSucessoModal({
  slug,
  nomeCliente,
  tipoEntrega,
  modoTempo,
  slotLabel = null,
  enderecoCliente,
  enderecoEmpresaTexto,
  localizacaoEmpresa = null,
  nomeEmpresa = null,
  codigoVenda,
  statusDelivery,
  transicoesStatus = [],
  canalWhatsAppAtivo = false,
  onVerPedido,
  onVoltarAoCardapio,
}: DeliveryCheckoutSucessoModalProps) {
  const isEntrega = tipoEntrega === 'entrega'
  const nomeCurto = primeiroNome(nomeCliente)
  const titulo = nomeCurto ? `Obrigado, ${nomeCurto}!` : 'Pedido enviado!'
  const pwa = usePwaInstallPrompt({ slug, contexto: 'sucesso' })

  const orientacao = isEntrega
    ? 'Seu pedido será confirmado e iniciaremos o preparo, siga abaixo.'
    : 'Seu pedido será preparado. Quando estiver pronto, retire no endereço da loja.'

  const enderecoResumo = isEntrega
    ? enderecoCliente
      ? formatarResumoEnderecoPublico(enderecoCliente)
      : null
    : enderecoEmpresaTexto

  const distanciaLoja =
    isEntrega && enderecoCliente
      ? calcularDistanciaAproximadaDaLoja(
          localizacaoEmpresa,
          pontoClienteParaDistancia(enderecoCliente)
        )
      : null

  return (
    <>
      <DeliveryCheckoutShellHeader
        title="Pedido confirmado"
        showBack={false}
        headerTone="dark"
      />

      <div className="flex min-h-full flex-col">
        <div className="flex flex-1 flex-col items-center px-1 pb-3 pt-0 text-center">
          <div className="relative -mt-2 mb-1 h-28 w-28" aria-hidden>
            <Image
              src="/images/jiffy-acenando.png"
              alt=""
              fill
              sizes="112px"
              className="object-contain"
              priority
              unoptimized
            />
          </div>

          <h3 className="delivery-font-title text-xl font-semibold delivery-text-primary">
            {titulo}
          </h3>
          <p className="mt-1 max-w-sm text-sm leading-snug delivery-text-secondary">
            {orientacao}
          </p>

          {codigoVenda || modoTempo === 'agendado' ? (
            <div
              className={`mt-2 grid w-full gap-2 ${
                codigoVenda && modoTempo === 'agendado' ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {codigoVenda ? (
                <div
                  className="rounded-xl border px-3 py-2 text-left"
                  style={{ borderColor: 'var(--delivery-border)' }}
                >
                  <p className="text-xs delivery-text-secondary">Código do pedido</p>
                  <p className="mt-0.5 text-base font-semibold tabular-nums delivery-text-primary sm:text-lg">
                    {codigoVenda}
                  </p>
                </div>
              ) : null}

              {modoTempo === 'agendado' ? (
                <div
                  className="rounded-xl border px-3 py-2 text-left"
                  style={{ borderColor: 'var(--delivery-border)' }}
                  role="status"
                >
                  <p className="text-xs delivery-text-secondary">
                    {isEntrega ? 'Entrega agendada' : 'Retirada agendada'}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold leading-snug delivery-text-primary sm:text-base">
                    {slotLabel ?? 'Horário combinado'}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="-mt-2 w-full">
            <DeliveryPedidoProgressoVertical
              tipoEntrega={tipoEntrega}
              statusDelivery={statusDelivery}
              transicoesStatus={transicoesStatus}
            />
          </div>

          {enderecoResumo ? (
            <div
              className="mt-2 w-full rounded-xl border px-3 py-2 text-left"
              style={{ borderColor: 'var(--delivery-border)' }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: 'var(--delivery-surface-muted)' }}
                >
                  <MapPin
                    className="h-5 w-5"
                    style={{ color: 'var(--delivery-text-muted)' }}
                    aria-hidden
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs delivery-text-secondary">
                    {isEntrega ? 'Endereço de entrega' : 'Local de retirada'}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold delivery-text-primary">
                    {enderecoResumo}
                  </p>
                  <DeliveryDistanciaLojaHint texto={distanciaLoja} />
                </div>
              </div>
            </div>
          ) : null}

          {canalWhatsAppAtivo ? (
            <div
              className="mt-2 w-full rounded-xl border px-3 py-2 text-left"
              style={{
                borderColor: 'var(--delivery-border)',
                backgroundColor: 'var(--delivery-surface-muted)',
              }}
            >
              <div className="flex items-start gap-3">
                <MessageCircle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  style={{ color: 'var(--delivery-primary)' }}
                  aria-hidden
                />
                <p className="text-sm leading-snug delivery-text-secondary">
                  Você poderá receber atualizações do andamento do pedido pelo WhatsApp no celular
                  informado no checkout.
                </p>
              </div>
            </div>
          ) : null}

          {pwa.visivel ? (
            <DeliveryPwaInstallBanner
              nomeLoja={nomeEmpresa}
              variante="embutido"
              onInstalar={() => void pwa.instalar()}
              onAgoraNao={pwa.agoraNao}
              onNaoMostrarDeNovo={pwa.naoMostrarDeNovo}
            />
          ) : null}
        </div>
      </div>

      <DeliveryPwaInstallIosGuide open={pwa.guiaIosAberto} onClose={pwa.fecharGuiaIos} />
      <DeliveryPwaInstallAndroidGuide
        open={pwa.guiaAndroidAberto}
        onClose={pwa.fecharGuiaAndroid}
      />

      <DeliveryCheckoutShellFooter>
        <div className="flex w-full flex-col">
          <button
            type="button"
            onClick={onVerPedido}
            className="flex min-h-[3.5rem] w-full items-center justify-center gap-2 text-base font-semibold"
            style={{
              borderBottom: '1px solid var(--delivery-border)',
              color: 'var(--delivery-text-primary)',
              backgroundColor: 'var(--delivery-surface)',
            }}
          >
            <ClipboardList className="h-5 w-5" aria-hidden />
            Ver pedido
          </button>
          <button
            type="button"
            onClick={onVoltarAoCardapio}
            className="flex min-h-[3.5rem] w-full items-center justify-center border-0 bg-black text-base font-semibold text-white"
            style={{
              paddingBottom: 'max(0px, env(safe-area-inset-bottom))',
            }}
          >
            Voltar ao cardápio
          </button>
        </div>
      </DeliveryCheckoutShellFooter>
    </>
  )
}
