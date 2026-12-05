import type { CamposUpsertPreferenciasTerminal } from '@/src/application/dto/terminais/PreferenciasFinalizacaoTerminalDTO'
import type { IPreferenciasTerminalGateway } from '@/src/application/ports/IPreferenciasTerminalGateway'
import { requireGestorConfig } from '@/src/infrastructure/api/gestorConfigRequest'
import {
  getPreferenciaTerminal,
  salvarPreferenciasTerminal,
} from '@/src/infrastructure/api/terminaisConfigApi'

export class PreferenciasTerminalBffRepository implements IPreferenciasTerminalGateway {
  async salvar(
    token: string,
    terminalId: string,
    fields: CamposUpsertPreferenciasTerminal
  ): Promise<void> {
    requireGestorConfig(
      await salvarPreferenciasTerminal(token, { terminaisId: terminalId, fields })
    )
  }

  async obter(token: string, terminalId: string): Promise<unknown> {
    return requireGestorConfig(await getPreferenciaTerminal(token, terminalId))
  }
}

export const preferenciasTerminalBffRepository = new PreferenciasTerminalBffRepository()
