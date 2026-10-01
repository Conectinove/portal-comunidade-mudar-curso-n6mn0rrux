import { useEffect, useMemo, useState } from 'react'
import { CalendarCheck, CalendarDays, ChevronDown, Clock3, LoaderCircle, Users } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { listEvents, listImportantDates, toggleAttendance } from '@/services/community'
import type { EventRecord, ImportantDateRecord } from '@/types/community'

function eventDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(value))
}

export default function Eventos() {
  const { user } = useAuth()
  const [events, setEvents] = useState<EventRecord[]>([])
  const [dates, setDates] = useState<ImportantDateRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [pastOpen, setPastOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [guestAction, setGuestAction] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([listEvents(), listImportantDates()])
      .then(([eventRows, dateRows]) => {
        setEvents(eventRows)
        setDates(dateRows)
      })
      .catch(() => toast.error('Não foi possível carregar os eventos.'))
      .finally(() => setLoading(false))
  }, [])

  const now = new Date()
  const { upcoming, past } = useMemo(
    () => ({
      upcoming: events.filter((event) => new Date(event.date) >= now),
      past: events.filter((event) => new Date(event.date) < now).reverse(),
    }),
    [events],
  )

  const attend = async (event: EventRecord) => {
    if (!user) {
      setGuestAction(`inscrever-se no evento "${event.title}" e garantir sua presença`)
      return
    }

    setBusy(event.id)
    const wasAttending = event.attendees?.includes(user.id)
    const previous = event.attendees || []
    const next = wasAttending ? previous.filter((id) => id !== user!.id) : [...previous, user!.id]
    setEvents((items) =>
      items.map((item) => (item.id === event.id ? { ...item, attendees: next } : item)),
    )
    try {
      const result = await toggleAttendance(event.id)
      setEvents((items) =>
        items.map((item) =>
          item.id === event.id ? { ...item, attendees: result.attendees } : item,
        ),
      )
      toast.success(
        result.attending ? 'Participação confirmada! Nos vemos lá. 🎉' : 'Participação cancelada.',
      )
    } catch {
      setEvents((items) =>
        items.map((item) => (item.id === event.id ? { ...item, attendees: previous } : item)),
      )
      toast.error('Não foi possível atualizar sua participação.')
    } finally {
      setBusy(null)
    }
  }

  const renderCard = (event: EventRecord) => {
    const attending = user ? event.attendees?.includes(user.id) : false
    return (
      <Surface as="article" key={event.id} className="event-card card-lift">
        <div className={cn('event-cover', event.type.toLowerCase())}>
          <span className="event-type">{event.type}</span>
          <div className="event-date">
            <Clock3 className="h-4 w-4" />
            {eventDate(event.date)}
          </div>
        </div>
        <div className="event-card-body">
          <h3>{event.title}</h3>
          <p>{event.description}</p>
          <div className="event-meta">
            <span>
              <Users className="mr-1 inline h-3.5 w-3.5" />
              {event.attendees?.length || 0} participantes
            </span>
            <Button
              disabled={busy === event.id}
              variant={attending ? 'secondary' : 'default'}
              className={cn('rounded-full text-xs font-extrabold', !attending && 'gradient-button')}
              onClick={() => void attend(event)}
            >
              {busy === event.id && <LoaderCircle className="mr-1 h-3.5 w-3.5 animate-spin" />}
              {attending ? 'Participando ✓' : 'Participar'}
            </Button>
          </div>
        </div>
      </Surface>
    )
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho de Perfil ou Modo Visitante */}
      <StudentProfileHeader redirectPath="/comunidade/eventos" />

      {/* Modal de convite para visitantes não autenticados */}
      <GuestAuthDialog
        open={Boolean(guestAction)}
        onOpenChange={(open) => !open && setGuestAction(null)}
        feature="evento"
        actionLabel={guestAction ? `Gostaria de participar?` : undefined}
        customDescription={
          guestAction
            ? `Para ${guestAction}, acumular pontos e receber links ao vivo, você precisa de uma conta gratuita na MudarCurso.`
            : undefined
        }
        redirectPath="/comunidade/eventos"
      />

      <PageHeader
        eyebrow="ENCONTROS E APRENDIZADO"
        title="Eventos"
        description="Participe de lives, workshops e momentos especiais criados para apoiar sua próxima escolha."
        action={
          <span className="soft-badge">
            <CalendarCheck className="mr-1 h-4 w-4" />
            {upcoming.length} próximos
          </span>
        }
      />
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : (
        <div className="page-grid-sidebar">
          <div className="space-y-5">
            <div className="cards-grid">{upcoming.map(renderCard)}</div>
            {past.length > 0 && (
              <Surface className="overflow-hidden">
                <button
                  className="flex w-full items-center justify-between p-5 font-black"
                  onClick={() => setPastOpen((value) => !value)}
                >
                  Eventos passados{' '}
                  <ChevronDown className={cn('h-4 w-4 transition', pastOpen && 'rotate-180')} />
                </button>
                {pastOpen && (
                  <div className="grid gap-4 border-t border-violet-100 p-5 md:grid-cols-2 dark:border-violet-900">
                    {past.map(renderCard)}
                  </div>
                )}
              </Surface>
            )}
          </div>
          <Surface className="sticky top-24 p-5">
            <div className="flex items-center gap-3">
              <span className="right-icon">
                <CalendarDays />
              </span>
              <div>
                <h2 className="font-black">Próximas Datas</h2>
                <p className="text-xs text-muted-foreground">Não perca nada</p>
              </div>
            </div>
            <div className="mt-5 space-y-4">
              {dates.map((date) => {
                const parsed = new Date(date.date)
                return (
                  <div className="flex items-center gap-3" key={date.id}>
                    <span className="date-block">
                      <strong>{String(parsed.getUTCDate()).padStart(2, '0')}</strong>
                      <small>
                        {parsed
                          .toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' })
                          .replace('.', '')
                          .toUpperCase()}
                      </small>
                    </span>
                    <strong className="text-xs font-extrabold">{date.title}</strong>
                  </div>
                )
              })}
            </div>
          </Surface>
        </div>
      )}
    </div>
  )
}
