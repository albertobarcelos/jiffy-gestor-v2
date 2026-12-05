import type { CamposUpsertPreferenciasTerminal } from '@/src/application/dto/terminais/PreferenciasFinalizacaoTerminalDTO'

/** BFF `/api/preferencias-terminal` → `PUT/GET preferencias/preferencias-terminal`. */
export interface IPreferenciasTerminalGateway {
  salvar(
    token: string,
    terminalId: string,
    fields: CamposUpsertPreferenciasTerminal
  ): Promise<void>
  obter(token: string, terminalId: string): Promise<unknown>
}
