import type { IPreferenciasTerminalGateway } from '@/src/application/ports/IPreferenciasTerminalGateway'

/** GET `/preferencias/preferencias-terminal/{id}`. */
export class ObterPreferenciasTerminalUseCase {
  constructor(private readonly gateway: IPreferenciasTerminalGateway) {}

  execute(token: string, terminalId: string): Promise<unknown> {
    const id = terminalId.trim()
    if (!id) {
      return Promise.reject(new Error('ID do terminal é obrigatório'))
    }
    return this.gateway.obter(token, id)
  }
}
