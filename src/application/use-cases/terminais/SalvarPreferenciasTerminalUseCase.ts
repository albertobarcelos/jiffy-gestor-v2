import type { CamposUpsertPreferenciasTerminal } from '@/src/application/dto/terminais/PreferenciasFinalizacaoTerminalDTO'
import type { IPreferenciasTerminalGateway } from '@/src/application/ports/IPreferenciasTerminalGateway'

/** PUT `/preferencias/preferencias-terminal` com `terminaisId` + `fields` vigentes. */
export class SalvarPreferenciasTerminalUseCase {
  constructor(private readonly gateway: IPreferenciasTerminalGateway) {}

  execute(
    token: string,
    input: { terminalId: string; fields: CamposUpsertPreferenciasTerminal }
  ): Promise<void> {
    const terminalId = input.terminalId.trim()
    if (!terminalId) {
      return Promise.reject(new Error('ID do terminal é obrigatório'))
    }
    return this.gateway.salvar(token, terminalId, input.fields)
  }
}
