import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, MapPin, Sparkles } from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'

export type PlannerEventRecord = RecordModel & {
  title: string
  description?: string
  event_date: string
  type?: string
  location?: string
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

const pad = (n: number) => String(n).padStart(2, '0')

const dayKey = (isoDate: string) => Number(isoDate.slice(8, 10))

const formatTime = (isoDate: string) => {
  const hh = isoDate.slice(11, 13)
  const mm = isoDate.slice(14, 16)
  if (!hh) return ''
  return `${hh}:${mm}`
}

export function PlannerEventsCalendar() {
  const today = useMemo(() => new Date(), [])
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth()) // 0-based
  const [events, setEvents] = useState<PlannerEventRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDay, setSelectedDay] = useState<number | null>(today.getDate())

  useEffect(() => {
    let isMounted = true
    const load = async () => {
      setLoading(true)
      try {
        const monthStart = `${viewYear}-${pad(viewMonth + 1)}-01 00:00:00`
        const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate()
        const monthEnd = `${viewYear}-${pad(viewMonth + 1)}-${pad(lastDay)} 23:59:59`
        const records = await pb.collection('community_events').getFullList({
          filter: `event_date >= "${monthStart}" && event_date <= "${monthEnd}"`,
          sort: 'event_date',
        })
        if (isMounted) setEvents(records as unknown as PlannerEventRecord[])
      } catch {
        if (isMounted) setEvents([])
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    void load()
    return () => {
      isMounted = false
    }
  }, [viewYear, viewMonth])

  const eventsByDay = useMemo(() => {
    const map: Record<number, PlannerEventRecord[]> = {}
    for (const ev of events) {
      const day = dayKey(ev.event_date)
      if (!map[day]) map[day] = []
      map[day].push(ev)
    }
    return map
  }, [events])

  const cells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const list: (number | null)[] = []
    for (let i = 0; i < firstWeekday; i++) list.push(null)
    for (let d = 1; d <= daysInMonth; d++) list.push(d)
    return list
  }, [viewYear, viewMonth])

  const isToday = (day: number) =>
    day === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear()

  const goPrevMonth = () => {
    const m = viewMonth === 0 ? 11 : viewMonth - 1
    const y = viewMonth === 0 ? viewYear - 1 : viewYear
    setViewMonth(m)
    setViewYear(y)
    setSelectedDay(null)
  }

  const goNextMonth = () => {
    const m = viewMonth === 11 ? 0 : viewMonth + 1
    const y = viewMonth === 11 ? viewYear + 1 : viewYear
    setViewMonth(m)
    setViewYear(y)
    setSelectedDay(null)
  }

  const selectedEvents = selectedDay ? eventsByDay[selectedDay] || [] : []
  const nowIso = new Date().toISOString()
  const isPastEvent = (ev: PlannerEventRecord) => ev.event_date < nowIso

  return (
    <Surface className="p-5 sm:p-6 border border-violet-100 dark:border-white/10 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
            <CalendarDays className="h-3 w-3" />
            Planner 360 · Agenda
          </span>
          <h3 className="text-lg font-black text-foreground">Calendário de Eventos</h3>
          <p className="text-xs text-muted-foreground">
            Lives, workshops e encontros da comunidade no mês.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={goPrevMonth}
            aria-label="Mês anterior"
            className="rounded-full h-8 w-8 p-0 border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[9.5rem] text-center text-sm font-black text-foreground">
            {MONTHS[viewMonth]} de {viewYear}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={goNextMonth}
            aria-label="Próximo mês"
            className="rounded-full h-8 w-8 p-0 border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 flex items-center justify-center gap-2 py-10 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-xs font-bold">Carregando eventos do mês…</span>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="pb-1 text-center text-[10px] font-black uppercase tracking-wider text-muted-foreground"
              >
                {wd}
              </div>
            ))}
            {cells.map((day, idx) => {
              if (day === null) return <div key={`blank-${idx}`} aria-hidden="true" />
              const dayEvents = eventsByDay[day] || []
              const hasEvents = dayEvents.length > 0
              const hasUpcoming = dayEvents.some((ev) => !isPastEvent(ev))
              const selected = selectedDay === day
              return (
                <button
                  key={`day-${day}`}
                  type="button"
                  onClick={() => setSelectedDay(selected ? null : day)}
                  aria-label={
                    hasEvents
                      ? `Dia ${day}: ${dayEvents.length} evento(s)`
                      : `Dia ${day} sem eventos`
                  }
                  aria-pressed={selected}
                  className={cn(
                    'relative flex h-11 flex-col items-center justify-center rounded-xl text-xs font-bold transition border',
                    selected
                      ? 'border-transparent bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-sm'
                      : isToday(day)
                        ? 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-500/10 dark:text-violet-300'
                        : 'border-transparent text-foreground hover:bg-violet-50 dark:hover:bg-white/5',
                  )}
                >
                  <span>{day}</span>
                  {hasEvents && (
                    <span
                      className={cn(
                        'mt-0.5 h-1.5 w-1.5 rounded-full',
                        selected
                          ? 'bg-white'
                          : hasUpcoming
                            ? 'bg-gradient-to-r from-violet-600 to-pink-500'
                            : 'bg-muted-foreground/50',
                      )}
                    />
                  )}
                </button>
              )
            })}
          </div>

          <div className="mt-4 border-t border-violet-100 pt-4 dark:border-white/10">
            {selectedDay === null ? (
              <p className="text-xs font-bold text-muted-foreground">
                Selecione um dia destacado para ver os eventos.
              </p>
            ) : selectedEvents.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-6 w-6" />}
                title={`Nenhum evento em ${pad(selectedDay)}/${pad(viewMonth + 1)}`}
                description="Não há eventos agendados para este dia. Navegue pelos meses ou escolha outro dia destacado."
                className="py-4"
              />
            ) : (
              <ul className="space-y-2.5">
                {selectedEvents.map((ev) => {
                  const past = isPastEvent(ev)
                  return (
                    <li
                      key={ev.id}
                      className={cn(
                        'flex items-start gap-3 rounded-2xl border p-3 transition',
                        past
                          ? 'border-violet-100 bg-muted/40 opacity-70 dark:border-white/5'
                          : 'border-violet-100 bg-gradient-to-r from-violet-500/5 to-pink-500/5 dark:border-white/10',
                      )}
                    >
                      <div
                        className={cn(
                          'grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[11px] font-black',
                          past
                            ? 'bg-muted text-muted-foreground'
                            : 'bg-gradient-to-br from-violet-600 to-pink-500 text-white',
                        )}
                      >
                        {formatTime(ev.event_date) || '—'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4
                            className={cn(
                              'text-sm font-black leading-tight',
                              past ? 'text-muted-foreground' : 'text-foreground',
                            )}
                          >
                            {ev.title}
                          </h4>
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-black',
                              past
                                ? 'bg-muted text-muted-foreground'
                                : 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
                            )}
                          >
                            {past ? 'Encerrado' : 'Em breve'}
                          </span>
                        </div>
                        {ev.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {ev.description}
                          </p>
                        )}
                        {ev.location && (
                          <p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {ev.location}
                          </p>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </Surface>
  )
}

export default PlannerEventsCalendar
