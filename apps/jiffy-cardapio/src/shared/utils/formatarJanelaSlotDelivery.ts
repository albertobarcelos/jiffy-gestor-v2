export type FormatJanelaSlotOptions = {
  /** IANA da empresa (ex.: America/Cuiaba). Sem isso, usa o fuso do navegador. */
  timeZone?: string | null
  /** Label de horário já formatado no fuso da loja (ex.: API `slot.label`). */
  janelaLabel?: string | null
}

/** Formata um horário ISO como `HH:mm` no fuso informado (ou do navegador). */
function formatarHoraIso(iso: string, timeZone?: string | null): string | null {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return null
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...(timeZone ? { timeZone } : {}),
  }).format(data)
}

function formatarYmdCivil(date: Date, timeZone?: string | null): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  }).format(date)
}

/** Formata a janela de um slot agendado (ex.: "18:30 – 19:00"). */
export function formatarJanelaSlotDelivery(
  slotInicio: string | null | undefined,
  slotFim: string | null | undefined,
  options?: FormatJanelaSlotOptions
): string | null {
  const label = options?.janelaLabel?.trim()
  if (label) return label

  if (!slotInicio) return null
  const inicio = formatarHoraIso(slotInicio, options?.timeZone)
  if (!inicio) return null
  const fim = slotFim ? formatarHoraIso(slotFim, options?.timeZone) : null
  return fim ? `${inicio} – ${fim}` : inicio
}

/** Formata data + janela do slot (ex.: "Hoje 30/11, 18:30 – 19:00" ou "25/12, 18:30 – 19:00"). */
export function formatarDataEJanelaSlotDelivery(
  slotInicio: string | null | undefined,
  slotFim: string | null | undefined,
  options?: FormatJanelaSlotOptions
): string | null {
  const janela = formatarJanelaSlotDelivery(slotInicio, slotFim, options)
  if (!janela || !slotInicio) return janela

  const data = new Date(slotInicio)
  if (Number.isNaN(data.getTime())) return janela

  const timeZone = options?.timeZone ?? null
  const ymdSlot = formatarYmdCivil(data, timeZone)
  const ymdHoje = formatarYmdCivil(new Date(), timeZone)

  const amanha = new Date()
  amanha.setDate(amanha.getDate() + 1)
  const ymdAmanha = formatarYmdCivil(amanha, timeZone)

  const dataFormatada = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  }).format(data)

  if (ymdSlot === ymdHoje) return `Hoje ${dataFormatada}, ${janela}`
  if (ymdSlot === ymdAmanha) return `Amanhã ${dataFormatada}, ${janela}`
  return `${dataFormatada}, ${janela}`
}
