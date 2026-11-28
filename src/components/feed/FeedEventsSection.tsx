import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, MapPin } from 'lucide-react'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Button } from '@/components/ui/button'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { listFeedEvents, type FeedEventItem } from '@/services/feedSections'

const ptBRDate = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

const ptBRWeekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' })

export function formatEventDateBR(value?: string): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return ptBRDate.format(d)
}

function eventDateOf(ev: FeedEventItem): string | undefined {
  return ev.date || ev.start_date || ev.end_date || undefined
}

/**
 * Seção "Eventos" do Feed: lê a coleção real `events` com data formatada em
 * pt-BR e link para a página de detalhe (/comunidade/eventos).
 */
export function FeedEventsSection() {
  const [events, setEvents] = useState<FeedEventItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    listFeedEvents().then((list) => {
      if (!cancelled) {
        setEvents(list)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <section aria-labelledby="feed-events-heading" className="rounded-3xl border bg-card/60 p-4">
        <EventsHeading />
        <div className="mt-4">
          <SkeletonCardRows rows={3} />
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="feed-events-heading" className="rounded-3xl border bg-card/60 p-4">
      <EventsHeading />

      <div className="mt-4">
        {events.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-8 w-8 text-violet-500" />}
            title="Nenhum evento agendado"
            description="Quando a equipe publicar eventos na comunidade, eles aparecem aqui com data e link de inscrição."
            action={
              <Button
                asChild
                variant="outline"
                className="min-h-[44px] rounded-full text-xs font-bold"
              >
                <Link to="/comunidade/eventos">Ver página de Eventos</Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {events.slice(0, 6).map((ev) => {
              const dateStr = eventDateOf(ev)
              const d = dateStr ? new Date(dateStr) : null
              const valid = d && !Number.isNaN(d.getTime())
              return (
                <li key={ev.id}>
                  <Link
                    to="/comunidade/eventos"
                    className="group flex h-full flex-col rounded-2xl border p-3.5 transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-300">
                        <CalendarDays className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 text-xs font-bold text-violet-600 dark:text-violet-300">
                        {valid
                          ? `${ptBRWeekday.format(d!)}, ${ptBRDate.format(d!)}`
                          : 'Data a confirmar'}
                      </span>
                    </div>
                    <h3 className="mt-2.5 line-clamp-2 text-sm font-black leading-snug">
                      {ev.title || 'Evento sem título'}
                    </h3>
                    {ev.location && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{ev.location}</span>
                      </p>
                    )}
                    <span className="mt-auto pt-2.5 text-[11px] font-bold text-muted-foreground group-hover:text-violet-600 dark:group-hover:text-violet-300">
                      Ver detalhes do evento →
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

function EventsHeading() {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-300">
        <CalendarDays className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <h2 id="feed-events-heading" className="text-base font-black tracking-tight sm:text-lg">
          Eventos da Comunidade
        </h2>
        <p className="truncate text-xs text-muted-foreground">
          Encontros, aulas ao vivo e atividades da comunidade
        </p>
      </div>
    </div>
  )
}

export default FeedEventsSection
