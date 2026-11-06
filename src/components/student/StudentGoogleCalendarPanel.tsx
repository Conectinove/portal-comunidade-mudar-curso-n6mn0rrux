import { useEffect, useState, useCallback } from 'react'
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  CalendarCheck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { useToast } from '@/hooks/use-toast'
import {
  checkGoogleCalendarConnected,
  listUpcomingCalendarEvents,
  createCalendarEvent,
  CalendarEventItem,
} from '@/services/editorCalendarService'

export function StudentGoogleCalendarPanel() {
  const { toast } = useToast()
  const [isConnected, setIsConnected] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [refreshing, setRefreshing] = useState<boolean>(false)
  const [events, setEvents] = useState<CalendarEventItem[]>([])

  // Modal para criar novo lembrete de estudo
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false)
  const [studyTitle, setStudyTitle] = useState<string>('Sessão de Estudos — MudarCurso')
  const [studyDate, setStudyDate] = useState<string>('')
  const [studyTime, setStudyTime] = useState<string>('19:00')
  const [studyDurationMinutes, setStudyDurationMinutes] = useState<number>(60)
  const [studyDescription, setStudyDescription] = useState<string>(
    'Revisão de aulas e prática de simulados no portal do aluno MudarCurso.',
  )
  const [creating, setCreating] = useState<boolean>(false)

  // Checar conexão e carregar eventos
  const checkAndLoad = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    try {
      const connected = await checkGoogleCalendarConnected().catch(() => false)
      setIsConnected(connected)

      if (connected) {
        const res = (await listUpcomingCalendarEvents(6).catch(() => [])) as any
        const list = Array.isArray(res) ? res : res?.events || []
        setEvents(list)
      } else {
        setEvents([])
      }
    } catch (err) {
      console.warn('Erro ao verificar Google Calendar do aluno:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void checkAndLoad()
  }, [checkAndLoad])

  // Abrir modal com valores padrão
  function handleOpenCreateModal() {
    // Data de amanhã por padrão
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    setStudyDate(tomorrow.toISOString().slice(0, 10))
    setStudyTitle('Sessão de Estudos — MudarCurso')
    setStudyTime('19:00')
    setStudyDurationMinutes(60)
    setStudyDescription('Revisão de aulas e prática de simulados no portal do aluno.')
    setCreateModalOpen(true)
  }

  // Criar evento no Google Agenda
  async function handleCreateStudyEvent() {
    if (!studyTitle.trim() || !studyDate || !studyTime) {
      toast({
        title: 'Campos incompletos',
        description: 'Informe o título, a data e o horário da sessão de estudos.',
        variant: 'destructive',
      })
      return
    }

    setCreating(true)
    try {
      const startDateTime = new Date(`${studyDate}T${studyTime}:00`)
      const endDateTime = new Date(startDateTime.getTime() + studyDurationMinutes * 60 * 1000)

      const res = await createCalendarEvent({
        title: studyTitle.trim(),
        descriptionExtra: studyDescription.trim(),
        startDateTime: startDateTime.toISOString(),
        durationMinutes: studyDurationMinutes,
      })
      const success = res.success

      if (success) {
        toast({
          title: 'Lembrete agendado na sua agenda! 📅',
          description: `Sessão agendada para ${startDateTime.toLocaleDateString('pt-BR')} às ${studyTime}.`,
        })
        setCreateModalOpen(false)
        await checkAndLoad(true)
      } else {
        toast({
          title: 'Não foi possível agendar',
          description: 'Verifique se sua conta do Google Agenda está conectada.',
          variant: 'destructive',
        })
      }
    } catch (err: any) {
      console.error('Erro ao agendar lembrete:', err)
      toast({
        title: 'Erro ao criar evento',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setCreating(false)
    }
  }

  return (
    <section
      aria-label="Google Agenda do Aluno"
      className="rounded-3xl border border-violet-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-5"
    >
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-violet-100 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              <CalendarIcon className="h-4 w-4" />
            </span>
            <h3 className="font-display font-black text-lg text-zinc-900 dark:text-white">
              Minha Agenda de Estudos (Google Agenda)
            </h3>
            {isConnected ? (
              <Badge className="bg-emerald-600 text-white font-bold text-[11px] inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Conectado
              </Badge>
            ) : (
              <Badge variant="outline" className="text-zinc-500 font-semibold text-[11px]">
                Não conectado
              </Badge>
            )}
          </div>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Sincronize sua rotina, veja seus próximos compromissos e agende lembretes de estudo
            direto no seu Google Calendar.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isConnected && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => checkAndLoad(true)}
              disabled={refreshing}
              className="h-8 text-xs font-bold rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50"
              aria-label="Atualizar compromissos"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1 ${refreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          )}

          <ConnectorButton toolkit="googlecalendar" name="Google Agenda" />

          {isConnected && (
            <Button
              onClick={handleOpenCreateModal}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 rounded-xl shadow-xs shadow-violet-500/20"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Lembrete de Estudo
            </Button>
          )}
        </div>
      </div>

      {/* Conteúdo Principal */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-2xl bg-violet-50" />
          <Skeleton className="h-16 w-full rounded-2xl bg-violet-50" />
        </div>
      ) : !isConnected ? (
        // Estado Não Conectado
        <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/40 p-6 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
          <div className="mx-auto h-11 w-11 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mb-3">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white">
            Conecte seu Google Calendar
          </h4>
          <p className="text-xs text-zinc-500 max-w-md mx-auto mt-1 mb-4 leading-relaxed">
            Organize sua semana sem sair do portal. Ao conectar sua conta do Google, você verá seus
            próximos compromissos e poderá agendar blocos de estudo com apenas um clique.
          </p>
          <div className="flex justify-center">
            <ConnectorButton toolkit="googlecalendar" name="Google Agenda" />
          </div>
        </div>
      ) : events.length === 0 ? (
        // Conectado mas sem eventos próximos
        <div className="rounded-2xl border border-violet-100 bg-violet-50/30 p-5 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
          <Clock className="mx-auto h-7 w-7 text-violet-400 mb-2" />
          <h4 className="font-extrabold text-xs sm:text-sm text-zinc-900 dark:text-white">
            Nenhum compromisso próximo no Google Calendar
          </h4>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto mt-1 mb-3">
            Sua agenda está livre para focar nos estudos! Deseja reservar um horário para estudar
            hoje?
          </p>
          <Button
            size="sm"
            onClick={handleOpenCreateModal}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Agendar Sessão de Estudos
          </Button>
        </div>
      ) : (
        // Lista de Próximos Compromissos
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500 px-1">
            <span>Próximos compromissos na sua agenda</span>
            <span>{events.length} evento(s)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {events.map((evt) => {
              const startDate = new Date(evt.start)
              const formattedDate = !isNaN(startDate.getTime())
                ? startDate.toLocaleDateString('pt-BR', {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                  })
                : evt.start
              const formattedTime = !isNaN(startDate.getTime())
                ? startDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
                : ''

              return (
                <div
                  key={evt.id}
                  className="rounded-2xl border border-violet-100 bg-white p-3.5 hover:border-violet-300 transition-all shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between space-y-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-white line-clamp-1">
                        {evt.summary}
                      </h4>
                      {evt.htmlLink && (
                        <a
                          href={evt.htmlLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-zinc-400 hover:text-violet-600 p-0.5 shrink-0"
                          title="Abrir no Google Calendar"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>

                    {evt.description && (
                      <p className="text-[11px] text-zinc-500 line-clamp-2">{evt.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-violet-50 dark:border-zinc-800 text-[11px] font-semibold text-violet-700 dark:text-violet-400">
                    <Clock className="h-3 w-3 shrink-0" />
                    <span>
                      {formattedDate} {formattedTime ? `às ${formattedTime}` : ''}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modal de Criar Lembrete de Estudo no Google Calendar */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-display font-black text-lg text-zinc-900 dark:text-white flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-violet-600" />
              Agendar Lembrete de Estudo
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              O evento será adicionado à sua conta do Google Agenda com notificação no horário
              escolhido.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Título do Lembrete *
              </Label>
              <Input
                value={studyTitle}
                onChange={(e) => setStudyTitle(e.target.value)}
                placeholder="Ex: Revisão de Redação — MudarCurso"
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Data *</Label>
                <Input
                  type="date"
                  value={studyDate}
                  onChange={(e) => setStudyDate(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Horário de Início *
                </Label>
                <Input
                  type="time"
                  value={studyTime}
                  onChange={(e) => setStudyTime(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Duração da Sessão (minutos)
              </Label>
              <Input
                type="number"
                min={15}
                step={15}
                value={studyDurationMinutes}
                onChange={(e) => setStudyDurationMinutes(Number(e.target.value) || 60)}
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Descrição ou Tópicos de Estudo
              </Label>
              <Input
                value={studyDescription}
                onChange={(e) => setStudyDescription(e.target.value)}
                placeholder="Ex: Concluir módulo 2 e praticar digitação"
                className="h-9 text-xs rounded-xl"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateModalOpen(false)}
              className="text-xs font-bold rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleCreateStudyEvent}
              disabled={creating}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl shadow-xs"
            >
              {creating ? 'Agendando...' : 'Criar no Google Agenda'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
