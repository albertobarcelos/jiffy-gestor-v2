import type { ComponentType } from 'react'
import type { IconType } from 'react-icons'
import {
  MdCreditCard,
  MdDeliveryDining,
  MdEventAvailable,
  MdLocationOn,
  MdPalette,
  MdPrint,
  MdSchedule,
  MdStorefront,
} from 'react-icons/md'
import {
  deliveryHubEtapaPath,
  isDeliveryEtapaId,
  type DeliveryEtapaId,
} from '@/src/shared/constants/configuracoesRoutes'
import {
  AgendaDeliveryEtapa,
  AgendamentoDeliveryEtapa,
  CoberturaDeliveryTab,
  DesignDeliveryEtapa,
  EmpresaDeliveryEtapa,
  EntregadoresDeliveryEtapa,
  ImpressorasDeliveryEtapa,
  MeiosDeliveryEtapa,
} from '@/src/presentation/components/features/delivery/hub/DeliveryEtapaPaineis'

export {
  DELIVERY_HUB_PATH,
  isDeliveryEtapaId,
  type DeliveryEtapaId,
} from '@/src/shared/constants/configuracoesRoutes'

export const DELIVERY_HUB_TAB_ID = 'delivery-hub'

export interface DeliveryEtapaConfig {
  id: DeliveryEtapaId
  step: number
  title: string
  label: string
  descricao: string
  path: string
  component: ComponentType
  icon: IconType
  cta: string
  obrigatoria: boolean
}

export const DELIVERY_HUB_ETAPAS: DeliveryEtapaConfig[] = [
  {
    id: 'delivery-design',
    step: 1,
    title: 'Personalizar loja',
    label: 'Design',
    descricao: 'Nome, cardápio, identidade visual e WhatsApp.',
    path: deliveryHubEtapaPath('delivery-design'),
    component: DesignDeliveryEtapa,
    icon: MdPalette,
    cta: 'Design',
    obrigatoria: true,
  },
  {
    id: 'delivery-geolocalizacao',
    step: 2,
    title: 'Empresa e endereço',
    label: 'Empresa',
    descricao: 'Endereço da loja usado no pin e na entrega e fuso horário.',
    path: deliveryHubEtapaPath('delivery-geolocalizacao'),
    component: EmpresaDeliveryEtapa,
    icon: MdStorefront,
    cta: 'Editar',
    obrigatoria: true,
  },
  {
    id: 'delivery-agenda',
    step: 3,
    title: 'Agenda e funcionamento',
    label: 'Agenda',
    descricao: 'Horários em que a loja aceita pedidos.',
    path: deliveryHubEtapaPath('delivery-agenda'),
    component: AgendaDeliveryEtapa,
    icon: MdSchedule,
    cta: 'Abrir',
    obrigatoria: true,
  },
  {
    id: 'delivery-agendamento',
    step: 4,
    title: 'Agendamento de pedidos',
    label: 'Agendamento',
    descricao: 'Permita que o cliente agende o pedido para horário futuro.',
    path: deliveryHubEtapaPath('delivery-agendamento'),
    component: AgendamentoDeliveryEtapa,
    icon: MdEventAvailable,
    cta: 'Editar',
    obrigatoria: false,
  },
  {
    id: 'delivery-cobertura',
    step: 5,
    title: 'Áreas de entrega e Geo da Empresa',
    label: 'Cobertura',
    descricao:
      'Raio em km e áreas com taxa própria no mapa e geolocalização da Empresa.',
    path: deliveryHubEtapaPath('delivery-cobertura'),
    component: CoberturaDeliveryTab,
    icon: MdLocationOn,
    cta: 'Editar',
    obrigatoria: true,
  },
  {
    id: 'delivery-entregadores',
    step: 6,
    title: 'Entregadores',
    label: 'Entregadores',
    descricao: 'Quem sai com os pedidos no quadro.',
    path: deliveryHubEtapaPath('delivery-entregadores'),
    component: EntregadoresDeliveryEtapa,
    icon: MdDeliveryDining,
    cta: 'Ver e editar',
    obrigatoria: false,
  },
  {
    id: 'delivery-meios',
    step: 7,
    title: 'Meios de pagamento',
    label: 'Pagamento',
    descricao: 'Formas usadas no pedido gestor.',
    path: deliveryHubEtapaPath('delivery-meios'),
    component: MeiosDeliveryEtapa,
    icon: MdCreditCard,
    cta: 'Ver e editar',
    obrigatoria: false,
  },
  {
    id: 'delivery-impressoras',
    step: 8,
    title: 'Impressão',
    label: 'Impressão',
    descricao: 'Vínculo das impressoras lógicas neste PC.',
    path: deliveryHubEtapaPath('delivery-impressoras'),
    component: ImpressorasDeliveryEtapa,
    icon: MdPrint,
    cta: 'Ver e editar',
    obrigatoria: false,
  },
]

export function isDeliveryTabId(value: string | null | undefined): boolean {
  if (!value) return false
  return value === DELIVERY_HUB_TAB_ID || isDeliveryEtapaId(value)
}

export function getDeliveryEtapaById(id: string): DeliveryEtapaConfig | undefined {
  return DELIVERY_HUB_ETAPAS.find(e => e.id === id)
}
