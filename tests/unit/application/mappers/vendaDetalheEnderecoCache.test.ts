import { describe, expect, it, vi } from 'vitest'
import { resolverEnderecoEntregaDetalhePedido } from '@/src/application/mappers/VendaDetalheMapper'

describe('resolverEnderecoEntregaDetalhePedido cache-first', () => {
  it('não busca cliente delivery quando snapshot já tem endereço e documento', async () => {
    const fetchClienteDelivery = vi.fn()
    const resultado = await resolverEnderecoEntregaDetalhePedido({
      vendaData: {
        tipoEntrega: 'entrega',
        documentoCpfCnpj: '12345678909',
        contextoEntrega: {
          destinatarioTelefone: '11999999999',
          destinatarioCpf: '12345678909',
          endereco: {
            rua: 'Rua das Flores',
            numero: '10',
            bairro: 'Centro',
            cidade: 'São Paulo',
            estado: 'SP',
            cep: '01001000',
          },
        },
        clienteDelivery: { telefone: '11999999999' },
      },
      detalhesEntrega: {
        clienteNome: 'Maria',
        clienteCpfCnpj: '12345678909',
        clienteCelular: '11999999999',
        enderecoEntrega: {
          rua: 'Rua das Flores',
          numero: '10',
          bairro: 'Centro',
          cidade: 'São Paulo',
          estado: 'SP',
          cep: '01001000',
        },
      },
      fetchClienteDelivery,
    })

    expect(fetchClienteDelivery).not.toHaveBeenCalled()
    expect(resultado.enderecoEntrega?.rua).toBe('Rua das Flores')
    expect(resultado.documentoClienteDelivery).toBe('12345678909')
  })

  it('busca cliente delivery só quando falta endereço e documento', async () => {
    const fetchClienteDelivery = vi.fn().mockResolvedValue({
      telefone: '11988887777',
      cpf: '39053344705',
      enderecos: [
        {
          rua: 'Av. Paulista',
          numero: '1000',
          bairro: 'Bela Vista',
          cidade: 'São Paulo',
          estado: 'SP',
          cep: '01310100',
        },
      ],
    })

    await resolverEnderecoEntregaDetalhePedido({
      vendaData: {
        tipoEntrega: 'entrega',
        clienteDelivery: { telefone: '11988887777' },
      },
      detalhesEntrega: {
        clienteNome: 'João',
        clienteCelular: '11988887777',
      },
      fetchClienteDelivery,
    })

    expect(fetchClienteDelivery).toHaveBeenCalledTimes(1)
    expect(fetchClienteDelivery).toHaveBeenCalledWith('11988887777')
  })
})
