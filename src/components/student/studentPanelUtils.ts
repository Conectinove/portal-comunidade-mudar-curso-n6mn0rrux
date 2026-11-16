/** Utilitários de data compartilhados pelos painéis semanais do aluno (semana começa na segunda). */

/** Dia da semana (Date.getDay) por nome em português, como aparece em course_classes.schedule_days. */
const WEEKDAY_BY_NAME: Record<string, number> = {
  domingo: 0,
  segunda: 1,
  terça: 2,
  terca: 2,
  quarta: 3,
  quinta: 4,
  sexta: 5,
  sábado: 6,
  sabado: 6,
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day))
  return d
}

export function endOfWeek(date: Date): Date {
  const start = startOfWeek(date)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return end
}

/** Formato de data/hora aceito pelos filtros do PocketBase (UTC). */
export function toPbDate(date: Date): string {
  return date.toISOString().replace('T', ' ')
}

/** Extrai os dias da semana de um texto livre, ex.: "Segunda, Quarta e Sexta". */
export function parseScheduleDays(text: string | undefined | null): number[] {
  const normalized = (text || '').toLowerCase()
  const days = new Set<number>()
  for (const [name, index] of Object.entries(WEEKDAY_BY_NAME)) {
    if (normalized.includes(name)) days.add(index)
  }
  return [...days].sort((a, b) => a - b)
}

export function formatDateBR(date: Date): string {
  return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
}
