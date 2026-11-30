/** Formata um horário ISO como `HH:mm` (fuso local do navegador). */
function formatarHoraIso(iso: string): string | null {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return null
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(data)
}

/** Formata a janela de um slot agendado (ex.: "18:30 – 19:00"). */
export function formatarJanelaSlotDelivery(
  slotInicio: string | null | undefined,
  slotFim: string | null | undefined
): string | null {
  if (!slotInicio) return null
  const inicio = formatarHoraIso(slotInicio)
  if (!inicio) return null
  const fim = slotFim ? formatarHoraIso(slotFim) : null
  return fim ? `${inicio} – ${fim}` : inicio
}

/** Formata data + janela do slot (ex.: "Hoje, 18:30 – 19:00" ou "25/12, 18:30 – 19:00"). */
export function formatarDataEJanelaSlotDelivery(
  slotInicio: string | null | undefined,
  slotFim: string | null | undefined
): string | null {
  const janela = formatarJanelaSlotDelivery(slotInicio, slotFim)
  if (!janela || !slotInicio) return janela

  const data = new Date(slotInicio)
  if (Number.isNaN(data.getTime())) return janela

  const hoje = new Date()
  const amanha = new Date(hoje)
  amanha.setDate(hoje.getDate() + 1)

  const mesmoDia = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

  if (mesmoDia(data, hoje)) return `Hoje, ${janela}`
  if (mesmoDia(data, amanha)) return `Amanhã, ${janela}`

  const dataFormatada = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(
    data
  )
  return `${dataFormatada}, ${janela}`
}
