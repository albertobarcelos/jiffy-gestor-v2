import { AtualizarNomeClienteDeliveryPublicoUseCase } from '@/src/application/use-cases/delivery-publico/AtualizarNomeClienteDeliveryPublicoUseCase'
import { BuscarClienteDeliveryPublicoUseCase } from '@/src/application/use-cases/delivery-publico/BuscarClienteDeliveryPublicoUseCase'
import { BuscarDisponibilidadeDeliveryPublicoUseCase } from '@/src/application/use-cases/delivery-publico/BuscarDisponibilidadeDeliveryPublicoUseCase'
import { CotarPedidoPublicoUseCase } from '@/src/application/use-cases/delivery-publico/CotarPedidoPublicoUseCase'
import { ConsultarPedidoDeliveryPublicoUseCase } from '@/src/application/use-cases/delivery-publico/ConsultarPedidoDeliveryPublicoUseCase'
import { EnviarPedidoPublicoUseCase } from '@/src/application/use-cases/delivery-publico/EnviarPedidoPublicoUseCase'
import { GarantirClienteDeliveryPublicoUseCase } from '@/src/application/use-cases/delivery-publico/GarantirClienteDeliveryPublicoUseCase'
import { GarantirEnderecoEntregaPublicoUseCase } from '@/src/application/use-cases/delivery-publico/GarantirEnderecoEntregaPublicoUseCase'
import { ListarMeiosPagamentoPublicoUseCase } from '@/src/application/use-cases/delivery-publico/ListarMeiosPagamentoPublicoUseCase'
import { ObterCatalogoPublicoUseCase } from '@/src/application/use-cases/delivery-publico/ObterCatalogoPublicoUseCase'
import { RemoverEnderecoClienteDeliveryPublicoUseCase } from '@/src/application/use-cases/delivery-publico/RemoverEnderecoClienteDeliveryPublicoUseCase'
import {
  publicDeliveryCatalogoAdapter,
  publicDeliveryClienteAdapter,
  publicDeliveryCotacaoAdapter,
  publicDeliveryDisponibilidadeAdapter,
  publicDeliveryMeiosPagamentoAdapter,
  publicDeliveryPedidoAdapter,
} from '@/src/infrastructure/api/adapters/PublicDeliveryApiAdapter'

/** Composition root do delivery público — use cases com ports HTTP. */

export const garantirEnderecoEntregaPublicoUseCase =
  new GarantirEnderecoEntregaPublicoUseCase(publicDeliveryClienteAdapter)

export const garantirClienteDeliveryPublicoUseCase =
  new GarantirClienteDeliveryPublicoUseCase(publicDeliveryClienteAdapter)

export const cotarPedidoPublicoUseCase = new CotarPedidoPublicoUseCase(
  publicDeliveryCotacaoAdapter,
  garantirEnderecoEntregaPublicoUseCase,
  garantirClienteDeliveryPublicoUseCase
)

export const consultarPedidoDeliveryPublicoUseCase =
  new ConsultarPedidoDeliveryPublicoUseCase(publicDeliveryPedidoAdapter)

export const enviarPedidoPublicoUseCase = new EnviarPedidoPublicoUseCase(
  publicDeliveryPedidoAdapter,
  garantirEnderecoEntregaPublicoUseCase,
  garantirClienteDeliveryPublicoUseCase
)

export const buscarClienteDeliveryPublicoUseCase =
  new BuscarClienteDeliveryPublicoUseCase(publicDeliveryClienteAdapter)

export const atualizarNomeClienteDeliveryPublicoUseCase =
  new AtualizarNomeClienteDeliveryPublicoUseCase(publicDeliveryClienteAdapter)

export const removerEnderecoClienteDeliveryPublicoUseCase =
  new RemoverEnderecoClienteDeliveryPublicoUseCase(publicDeliveryClienteAdapter)

export const obterCatalogoPublicoUseCase = new ObterCatalogoPublicoUseCase(
  publicDeliveryCatalogoAdapter
)

export const listarMeiosPagamentoPublicoUseCase =
  new ListarMeiosPagamentoPublicoUseCase(publicDeliveryMeiosPagamentoAdapter)

export const buscarDisponibilidadeDeliveryPublicoUseCase =
  new BuscarDisponibilidadeDeliveryPublicoUseCase(publicDeliveryDisponibilidadeAdapter)
