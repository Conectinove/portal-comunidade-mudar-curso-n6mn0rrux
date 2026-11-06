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
  Download,
  Globe,
} from 'lucide-react'
import { downloadIcsFile, type CalendarExportEvent } from '@/utils/icsExporter'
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
import { listConnectors, type ConnectorStatus } from '@/lib/skipConnectors'
import { useToast } from '@/hooks/use-toast'
import {
  listGoogleCalendarEvents,
  createGoogleCalendarEvent,
  listOutlookCalendarEvents,
  createOutlookCalendarEvent,
  type CalendarEventItem,
} from '@/services/studentUnifiedCalendarService'

function useLocalConnector(toolkit: string) {
  const [status, setStatus] = useState<ConnectorStatus>('not_connected')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await listConnectors()
      const found = list.find((c) => c.toolkit === toolkit)
      setStatus(found ? found.status : 'not_connected')
    } catch (err: any) {
      setError(err?.message || 'Erro ao verificar conexão')
      setStatus('not_connected')
    } finally {
      setLoading(false)
    }
  }, [toolkit])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return {
    status,
    isConnected: status === 'connected',
    loading,
    error,
    refresh,
  }
}

export function StudentGoogleCalendarPanel() {
  const { toast } = useToast()
  const googleConn = useLocalConnector('googlecalendar')
  const outlookConn = useLocalConnector('outlook')

  // Provedor ativo
  const [activeProvider, setActiveProvider] = useState<'google' | 'outlook' | 'ics'>('google')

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

  const isConnected =
    activeProvider === 'ics'
      ? true
      : activeProvider === 'google'
        ? googleConn.isConnected
        : outlookConn.isConnected

  // Exportação .ics de uma sessão individual
  const handleExportSingleIcs = (evt: CalendarEventItem) => {
    try {
      const icsEvent: CalendarExportEvent = {
        id: evt.id || `session-${Date.now()}`,
        title: evt.title || 'Sessão de Estudo MudarCurso',
        description: evt.description || 'Sessão de estudos agendada pelo portal MudarCurso.',
        startDate: evt.start,
        endDate: evt.end,
        categories: ['Estudos', 'MudarCurso'],
      }
      downloadIcsFile(`sessao-estudo-${evt.id || 'agendamento'}.ics`, [icsEvent], 'MudarCurso')
      toast({
        title: 'Arquivo .ics exportado! 📅',
        description: 'Abra no Apple Calendar, Google, Outlook ou calendário do seu celular.',
      })
    } catch {
      toast({
        title: 'Erro ao gerar .ics',
        description: 'Não foi possível gerar o arquivo de calendário.',
        variant: 'destructive',
      })
    }
  }

  // Exportação .ics de todos os eventos listados
  const handleExportAllIcs = () => {
    if (events.length === 0) {
      // Gera um evento padrão para a próxima sessão
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      tomorrow.setHours(19, 0, 0, 0)
      const endTomorrow = new Date(tomorrow.getTime() + 60 * 60 * 1000)

      const fallbackEvt: CalendarExportEvent = {
        id: `sessao-${Date.now()}`,
        title: 'Sessão de Estudo — Comunidade MudarCurso',
        description: 'Bloco de foco em aulas práticas, exercícios e metas.',
        startDate: tomorrow,
        endDate: endTomorrow,
        categories: ['Estudos', 'MudarCurso'],
      }
      downloadIcsFile('estudos-mudarcurso.ics', [fallbackEvt], 'MudarCurso - Estudos')
      toast({
        title: 'Calendário .ics gerado com sucesso! 📅',
        description: 'Criamos um arquivo com sua próxima sessão de estudo para você importar.',
      })
      return
    }

    const icsEvents: CalendarExportEvent[] = events.map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description || 'Sessão de estudo no portal Comunidade MudarCurso.',
      startDate: e.start,
      endDate: e.end,
      categories: ['Estudos', 'MudarCurso'],
    }))

    downloadIcsFile('minhas-sessoes-estudo.ics', icsEvents, 'MudarCurso - Sessões de Estudo')
    toast({
      title: 'Arquivo .ics baixado com sucesso! 📅',
      description: `${events.length} sessões exportadas no padrão universal RFC 5545.`,
    })
  }

  // Carrega eventos do provedor ativo
  const loadEvents = useCallback(async () => {
    if (activeProvider === 'ics') {
      // Provedor universal .ics — não depende de API externa
      return
    }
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

        {/* Botão de Agendamento e Exportação */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={handleExportAllIcs}
            className="rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-violet-300 font-bold text-xs"
            title="Exportar sessões de estudo em formato universal .ics"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Exportar .ics
          </Button>

          <Button
            size="sm"
            onClick={() => {
              setScheduleProvider(activeProvider === 'outlook' ? 'outlook' : 'google')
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

      {/* Seletor de Provedor & Status de Conexão (Google, Outlook e Qualquer Outro Calendário .ics) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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

        {/* Card Qualquer Outro Calendário (.ICS Universal) */}
        <div
          onClick={() => setActiveProvider('ics')}
          className={`cursor-pointer rounded-2xl border p-4 transition-all ${
            activeProvider === 'ics'
              ? 'border-violet-500 bg-violet-50/50 shadow-xs dark:border-violet-700 dark:bg-violet-950/20 ring-1 ring-violet-500'
              : 'border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/40'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-violet-600" />
                <strong className="text-sm font-black text-zinc-900 dark:text-white">
                  Qualquer Calendário (.ics)
                </strong>
                <Badge className="bg-violet-600 text-white text-[10px] font-bold">Universal</Badge>
              </div>
              <p className="text-xs text-zinc-500 font-medium">
                Apple Calendar, Thunderbird, Samsung, Yahoo ou celular.
              </p>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportAllIcs}
                className="h-8 text-xs font-bold rounded-xl border-violet-300 text-violet-700 hover:bg-violet-100 dark:border-violet-700 dark:text-violet-300"
              >
                <Download className="h-3.5 w-3.5 mr-1" />
                Baixar .ics
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Visualização de acordo com o Provedor Selecionado */}
      {activeProvider === 'ics' ? (
        /* Bloco "Qualquer outro calendário" com instruções e exportação universal */
        <div className="rounded-2xl border border-violet-200/90 bg-violet-50/30 p-6 dark:border-zinc-800 dark:bg-zinc-900/40 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-100 dark:border-zinc-800">
            <div className="space-y-1">
              <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
                <Globe className="h-4 w-4 text-violet-600" />
                Como importar sua agenda em qualquer aplicativo (.ics universal)
              </h4>
              <p className="text-xs text-zinc-500">
                O arquivo .ics (RFC 5545) é o padrão universal aceito por todos os sistemas
                operacionais e aplicativos de calendário.
              </p>
            </div>

            <Button
              size="sm"
              onClick={handleExportAllIcs}
              className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs shrink-0"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Baixar Calendário .ics
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-white border border-violet-100 dark:bg-zinc-900 dark:border-zinc-800 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 text-violet-700 font-bold text-xs">
                  1
                </span>
                <strong className="text-xs font-bold text-zinc-900 dark:text-white">
                  Apple Calendar (Mac/iPhone)
                </strong>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Clique no arquivo baixado e escolha &ldquo;Adicionar ao Calendário&rdquo;. Os
                eventos sincronizam automaticamente via iCloud com todos os seus dispositivos.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-violet-100 dark:bg-zinc-900 dark:border-zinc-800 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100 text-blue-700 font-bold text-xs">
                  2
                </span>
                <strong className="text-xs font-bold text-zinc-900 dark:text-white">
                  Google Calendar Web
                </strong>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Acesse Configurações &gt; Importar e Exportar &gt; Selecione o arquivo .ics e
                escolha em qual agenda deseja adicionar os blocos de estudo.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-violet-100 dark:bg-zinc-900 dark:border-zinc-800 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 font-bold text-xs">
                  3
                </span>
                <strong className="text-xs font-bold text-zinc-900 dark:text-white">
                  Celular / Android / Samsung
                </strong>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Abra o arquivo diretamente no WhatsApp, Telegram ou Gerenciador de Arquivos; seu app
                padrão de calendário abrirá a tela de confirmação de importação.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Lista de Próximos Compromissos do Provedor Selecionado (Google ou Outlook) */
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
              <div className="flex items-center gap-2">
                {events.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportAllIcs}
                    className="h-8 px-2 text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50"
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    Exportar Estes Eventos (.ics)
                  </Button>
                )}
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
              </div>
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
                  agenda. Seus dados continuam 100% seguros na sua conta. Ou use a aba
                  &ldquo;Qualquer Calendário (.ics)&rdquo; para exportar sem conectar conta externa.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <ConnectorButton
                  toolkit={activeProvider === 'google' ? 'googlecalendar' : 'outlook'}
                  name={activeProvider === 'google' ? 'Google Agenda' : 'Microsoft Outlook'}
                  className="text-xs font-bold rounded-xl"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveProvider('ics')}
                  className="rounded-xl text-xs font-bold"
                >
                  <Globe className="h-3.5 w-3.5 mr-1" />
                  Usar formato .ics
                </Button>
              </div>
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
                Estudo&rdquo; ou baixe um arquivo .ics universal.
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
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleExportSingleIcs(evt)}
                        className="h-7 w-7 p-0 text-zinc-400 hover:text-violet-600 rounded-lg"
                        title="Exportar esta sessão em .ics"
                        aria-label="Exportar esta sessão em .ics"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      {evt.htmlLink && (
                        <a
                          href={evt.htmlLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-zinc-400 hover:text-violet-600 p-1"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {evt.description && (
                    <p className="text-[11px] text-zinc-500 line-clamp-2">{evt.description}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
