import { useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateBR, parseScheduleDays, startOfWeek } from './studentPanelUtils'

interface ClassRecord {
  id: string
  name: string
  schedule_days: string
  schedule_start_time: string
  schedule_end_time: string
}

interface EnrollmentWithClass {
  expand?: { class?: ClassRecord }
}

interface SessionEvent {
  key: string
  date: Date
  className: string
  time: string
}

const WEEKS_AHEAD = 4

/** Lista por semana com as datas das turmas em que o aluno está matriculado (dias fixos de course_classes). */
export function StudentClassCalendar() {
  const { user } = useAuth()
  const [weeks, setWeeks] = useState<{ start: Date; events: SessionEvent[] }[] | null>(null)
  const [unscheduled, setUnscheduled] = useState<string[]>([])

  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    ;(async () => {
      try {
        const enrollments = await pb.collection('enrollments').getFullList<EnrollmentWithClass>({
          filter: `student='${user.id}' && payment_status!='cancelada'`,
          expand: 'class',
          fields:
            'class,expand.class.id,expand.class.name,expand.class.schedule_days,expand.class.schedule_start_time,expand.class.schedule_end_time',
          requestKey: null,
        })
        const classes = [
          ...new Map(
            enrollments
              .map((e) => e.expand?.class)
              .filter((c): c is ClassRecord => !!c)
              .map((c) => [c.id, c]),
          ).values(),
        ]

        const noDays: string[] = []
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const firstWeek = startOfWeek(today)
        const events: SessionEvent[] = []

        for (const cls of classes) {
          const days = parseScheduleDays(cls.schedule_days)
          if (days.length === 0) {
            noDays.push(cls.name)
            continue
          }
          const time = [cls.schedule_start_time, cls.schedule_end_time].filter(Boolean).join(' – ')
          for (let offset = 0; offset < WEEKS_AHEAD * 7; offset++) {
            const date = new Date(firstWeek)
            date.setDate(firstWeek.getDate() + offset)
            if (date < today || !days.includes(date.getDay())) continue
            events.push({ key: `${cls.id}-${date.getTime()}`, date, className: cls.name, time })
          }
        }

        events.sort(
          (a, b) =>
            a.date.getTime() - b.date.getTime() || a.className.localeCompare(b.className, 'pt-BR'),
        )
        const grouped: { start: Date; events: SessionEvent[] }[] = []
        for (let w = 0; w < WEEKS_AHEAD; w++) {
          const start = new Date(firstWeek)
          start.setDate(firstWeek.getDate() + w * 7)
          const end = new Date(start)
          end.setDate(start.getDate() + 7)
          grouped.push({ start, events: events.filter((e) => e.date >= start && e.date < end) })
        }

        if (!cancelled) {
          setUnscheduled(noDays)
          setWeeks(grouped)
        }
      } catch (err) {
        console.warn('Erro ao carregar calendário de aulas:', err)
        if (!cancelled) setWeeks([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user?.id])

  const hasEvents = weeks?.some((w) => w.events.length > 0) ?? false

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-primary" /> Calendário de aulas
        </CardTitle>
        <CardDescription>Datas das aulas das suas turmas nas próximas semanas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {weeks === null ? (
          <Skeleton className="h-32 w-full" />
        ) : !hasEvents && unscheduled.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Você não tem turmas com aulas agendadas nas próximas semanas.
          </p>
        ) : (
          weeks.map((week) =>
            week.events.length === 0 ? null : (
              <div key={week.start.getTime()} className="space-y-2">
                <h4 className="text-sm font-medium text-muted-foreground">
                  Semana de {formatDateBR(week.start)}
                </h4>
                <ul className="space-y-1 text-sm">
                  {week.events.map((event) => (
                    <li
                      key={event.key}
                      className="flex flex-wrap justify-between gap-2 rounded-md border px-3 py-2"
                    >
                      <span className="font-medium">
                        {formatDateBR(event.date)} · {event.className}
                      </span>
                      {event.time && <span className="text-muted-foreground">{event.time}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )
        )}
        {unscheduled.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Turmas sem dias fixos cadastrados (sem datas no calendário): {unscheduled.join(', ')}.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
