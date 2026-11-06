import { useState, useEffect, useCallback } from 'react'
import {
  Calendar as CalendarIcon,
  Clock,
  PlusCircle,
  ExternalLink,
  RefreshCw,
  Sparkles,
  BookOpen,
  CalendarDays,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { useSkipConnector } from '@/lib/skipConnectors'
import { useToast } from '@/hooks/use-toast'
import {
  listGoogleCalendarEvents,
  createGoogleCalendarEvent,
  listOutlookCalendarEvents,
  createOutlookCalendarEvent,
  type CalendarEventItem,
} from '@/services/studentUnifiedCalendarService'

export function StudentGoogleCalendarPanel() {
  const { toast } = useToast()
  const googleConn = useSkipConnector('googlecalendar')
  const outlookConn = useSkipConnector('outlook')

  // Provedor ativo
  const [activeProvider, setActiveProvider] = useState<'google' | 'outlook'>('google')

  const [events, setEvents] = useState<CalendarEventItem[]>([])
  const [loading, setLoading] = useState(false)

  // Modal de Agendamento
  const [modalOpen, setModalOpen] = useState(false)
  const [scheduleProvider, setScheduleProvider] = useState<'google' | 'outlook'>('google')
  const [eventTitle, setEventTitle] = useState('Sessão de Estudo — Comunidade MudarCurso')
  const [eventDate, setEventDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return d.toISOString().slice(0, 10)
  })
  const [eventTime, setEventTime] = useState('19:00')
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [eventDescription, setEventDescription] = useState(
    'Foco em assistir às aulas práticas, resolver exercícios e atualizar metas do portal MudarCurso.',
  )
  const [saving, setSaving] = useState(false)

  const isConnected = activeProvider === 'google' ? googleConn.isConnected : outlookConn.isConnected

  // Carrega eventos do provedor ativo
  const loadEvents = useCallback(async () => {
    if (activeProvider === 'google') {
      if (!googleConn.isConnected) {
        setEvents([])
        return
      }
      setLoading(true)
      try {
        const list = await listGoogleCalendarEvents(8)
        setEvents(list)
      } finally {
        setLoading(false)
      }
    } else {
      if (!outlookConn.isConnected) {
        setEvents([])
        return
      }
      setLoading(true)
      try {
        const list = await listOutlookCalendarEvents(8)
        setEvents(list)
      } finally {
        setLoading(false)
      }
    }
  }, [activeProvider, googleConn.isConnected, outlookConn.isConnected])

  useEffect(() => {
    void loadEvents()
  }, [loadEvents])

  // Submissão do agendamento
  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!eventDate || !eventTime) {
      toast({
        title: 'Data e hora obrigatórias',
        description: 'Selecione a data e o horário para agendar seu estudo.',
        variant: 'destructive',
      })
      return
    }

    const startIso = `${eventDate}T${eventTime}:00-03:00`
    const endDt = new Date(`${eventDate}T${eventTime}:00`)
    endDt.setMinutes(endDt.getMinutes() + durationMinutes)
    const endHour = String(endDt.getHours()).padStart(2, '0')
    const endMin = String(endDt.getMinutes()).padStart(2, '0')
    const endIso = `${eventDate}T${endHour}:${endMin}:00-03:00`

    setSaving(true)
    try {
      if (scheduleProvider === 'google') {
        const res = await createGoogleCalendarEvent({
          title: eventTitle,
          description: eventDescription,
          startDateTime: startIso,
          endDateTime: endIso,
        })

        if (!res.successful) {
          throw new Error(res.error || 'Falha ao agendar no Google Agenda')
        }

        toast({
          title: 'Sessão Agendada no Google Agenda! 📅',
          description: 'A sessão de estudo foi adicionada com sucesso ao seu calendário.',
        })
      } else {
        const res = await createOutlookCalendarEvent({
          title: eventTitle,
          description: eventDescription,
          startDateTime: startIso,
          endDateTime: endIso,
        })

        if (!res.successful) {
          throw new Error(res.error || 'Falha ao agendar no Outlook Calendar')
        }

        toast({
          title: 'Sessão Agendada no Outlook! 📅',
          description: 'A sessão de estudo foi adicionada com sucesso ao seu Outlook Calendar.',
        })
      }

      setModalOpen(false)
      void loadEvents()
    } catch (err: any) {
      toast({
        title: 'Erro ao agendar',
        description: err.message || 'Verifique se a conta de agenda está conectada.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const formatEventDate = (dateStr: string) => {
    if (!dateStr) return 'Horário a definir'
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return dateStr
      return d.toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  return (
    <section
      aria-label="Integração de Agenda do Aluno"
      className="rounded-3xl border border-violet-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-violet-100 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-xs">
              <CalendarIcon className="h-5 w-5" />
            </span>
            <h3 className="font-display font-black text-xl text-zinc-900 dark:text-white">
              Minha Agenda de Estudos
            </h3>
            <Badge className="bg-blue-600 text-white text-xs font-bold">Multiprovedor</Badge>
          </div>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Conecte seu Google Agenda ou Microsoft Outlook para bloquear horários e nunca perder sua
            rotina de estudos.
          </p>
        </div>

        {/* Botão de Agendamento */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              setScheduleProvider(activeProvider)
              setModalOpen(true)
            }}
            disabled={!googleConn.isConnected && !outlookConn.isConnected}
            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs"
          >
            <PlusCircle className="mr-1.5 h-4 w-4" />
            Agendar Estudo
          </Button>
        </div>
      </div>

      {/* Seletor de Provedor & Status de Conexão */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card Google Agenda */}
        <div
          onClick={() => setActiveProvider('google')}
          className={`cursor-pointer rounded-2xl border p-4 transition-all ${
            activeProvider === 'google'
              ? 'border-blue-400 bg-blue-50/40 shadow-xs dark:border-blue-700 dark:bg-blue-950/20'
              : 'border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/40'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-blue-600" />
                <strong className="text-sm font-black text-zinc-900 dark:text-white">
                  Google Agenda
                </strong>
                {googleConn.isConnected && (
                  <Badge className="bg-emerald-600 text-white text-[10px] font-bold">
                    <CheckCircle2 className="h-2.5 w-2.5 mr-1" />
                    Conectado
                  </Badge>
                )}
              </div>
              <p className="text-xs text-zinc-500 font-medium">
                Sincronize com sua conta pessoal do Google Calendar.
              </p>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <ConnectorButton
                toolkit="googlecalendar"
                name="Google Agenda"
                className="text-xs font-bold rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Card Microsoft Outlook */}
        <div
          onClick={() => setActiveProvider('outlook')}
          className={`cursor-pointer rounded-2xl border p-4 transition-all ${
            activeProvider === 'outlook'
              ? 'border-indigo-400 bg-indigo-50/40 shadow-xs dark:border-indigo-700 dark:bg-indigo-950/20'
              : 'border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/40'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-indigo-600" />
                <strong className="text-sm font-black text-zinc-900 dark:text-white">
                  Microsoft Outlook
                </strong>
                {outlookConn.isConnected && (
                  <Badge className="bg-emerald-600 text-white text-[10px] font-bold">
                    <CheckCircle2 className="h-2.5 w-2.5 mr-1" />
                    Conectado
                  </Badge>
                )}
              </div>
              <p className="text-xs text-zinc-500 font-medium">
                Conecte seu calendário corporativo ou pessoal Outlook / Hotmail.
              </p>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <ConnectorButton
                toolkit="outlook"
                name="Microsoft Outlook"
                className="text-xs font-bold rounded-xl"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Próximos Compromissos do Provedor Selecionado */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-violet-600" />
              Próximos Compromissos ({activeProvider === 'google' ? 'Google Agenda' : 'Outlook'})
            </h4>
            <Badge variant="outline" className="text-[10px] font-bold">
              {isConnected ? 'Ativo' : 'Desconectado'}
            </Badge>
          </div>
          {isConnected && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void loadEvents()}
              disabled={loading}
              className="h-8 px-2 text-xs font-bold text-zinc-500 hover:text-zinc-900"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          )}
        </div>

        {!isConnected ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/50 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/30 space-y-3">
            <CalendarIcon className="mx-auto h-8 w-8 text-zinc-400" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                Nenhuma conta de {activeProvider === 'google' ? 'Google Agenda' : 'Outlook'}{' '}
                conectada
              </p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Clique no botão &ldquo;Conectar&rdquo; no card acima para autorizar o acesso à sua
                agenda. Seus dados continuam 100% seguros na sua conta.
              </p>
            </div>
            <ConnectorButton
              toolkit={activeProvider === 'google' ? 'googlecalendar' : 'outlook'}
              name={activeProvider === 'google' ? 'Google Agenda' : 'Microsoft Outlook'}
              className="mt-2 text-xs font-bold rounded-xl"
            />
          </div>
        ) : loading ? (
          <div className="rounded-2xl border border-zinc-100 p-8 text-center text-xs text-zinc-500 animate-pulse">
            Carregando eventos da sua agenda...
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-zinc-100 bg-zinc-50/30 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/30 space-y-2">
            <p className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
              Nenhum evento próximo encontrado na sua agenda.
            </p>
            <p className="text-[11px] text-zinc-500">
              Aproveite para agendar sua próxima sessão de estudo clicando em &ldquo;Agendar
              Estudo&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {events.map((evt) => (
              <div
                key={evt.id}
                className="rounded-2xl border border-violet-100 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <strong className="text-xs font-extrabold text-zinc-900 dark:text-white line-clamp-1">
                      {evt.title}
                    </strong>
                    <span className="text-[11px] text-violet-700 dark:text-violet-400 font-bold flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatEventDate(evt.start)}
                    </span>
                  </div>
                  {evt.htmlLink && (
                    <a
                      href={evt.htmlLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-400 hover:text-violet-600"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {evt.description && (
                  <p className="text-[11px] text-zinc-500 line-clamp-2">{evt.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de Agendamento */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-600" />
              Agendar Bloco de Estudo
            </DialogTitle>
            <DialogDescription>
              Bloqueie este horário na sua agenda pessoal para manter sua ofensiva ativa.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleScheduleSubmit} className="space-y-4 pt-2">
            {/* Escolha do Provedor de Agendamento */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Onde agendar?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleProvider('google')}
                  disabled={!googleConn.isConnected}
                  className={`rounded-xl border p-2.5 text-xs font-bold transition-all text-left ${
                    scheduleProvider === 'google'
                      ? 'border-blue-500 bg-blue-50 text-blue-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 opacity-80'
                  } ${!googleConn.isConnected ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  <p className="font-extrabold">Google Agenda</p>
                  <p className="text-[10px] text-zinc-500">
                    {googleConn.isConnected ? 'Conectado' : 'Desconectado'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setScheduleProvider('outlook')}
                  disabled={!outlookConn.isConnected}
                  className={`rounded-xl border p-2.5 text-xs font-bold transition-all text-left ${
                    scheduleProvider === 'outlook'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 opacity-80'
                  } ${!outlookConn.isConnected ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  <p className="font-extrabold">Outlook</p>
                  <p className="text-[10px] text-zinc-500">
                    {outlookConn.isConnected ? 'Conectado' : 'Desconectado'}
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Título do Bloco de Estudo
              </label>
              <Input
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="Ex: Sessão MudarCurso — Módulo Prático"
                className="rounded-xl text-xs font-semibold"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Data</label>
                <Input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="rounded-xl text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Horário de Início
                </label>
                <Input
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="rounded-xl text-xs"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Duração da Sessão
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[30, 60, 90].map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setDurationMinutes(dur)}
                    className={`rounded-xl border py-2 text-xs font-bold transition-all ${
                      durationMinutes === dur
                        ? 'border-violet-600 bg-violet-50 text-violet-700'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    {dur} minutos
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Anotações e Foco
              </label>
              <Textarea
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
                rows={3}
                placeholder="Descreva o que irá praticar nesta sessão..."
                className="rounded-xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
              >
                <BookOpen className="mr-1.5 h-3.5 w-3.5" />
                {saving ? 'Agendando...' : 'Confirmar no Calendário'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
