// src/components/typing/editor/GoogleCalendarPanelModal.tsx
// Painel e modal de integração com Google Agenda (conta individual do usuário).
// Utiliza enable_app_connectors ('googlecalendar') + ConnectorButton / skipConnectors.
// Permite listar próximos compromissos e agendar revisão do documento com título, data/hora e link.

import React, { useState, useEffect, useCallback } from 'react'
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileText,
  CalendarCheck,
  Send,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import {
  listUpcomingCalendarEvents,
  scheduleDocumentReviewEvent,
  checkGoogleCalendarConnected,
  type CalendarEventItem,
} from '@/services/editorCalendarService'

export interface GoogleCalendarPanelModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentTitle: string
  activeSpace: string
}

export function GoogleCalendarPanelModal({
  open,
  onOpenChange,
  currentTitle,
  activeSpace,
}: GoogleCalendarPanelModalProps) {
  const [isConnected, setIsConnected] = useState(false)
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [events, setEvents] = useState<CalendarEventItem[]>([])
  const [loadingEvents, setLoadingEvents] = useState(false)

  // Formulário de agendamento de revisão
  const [scheduleDate, setScheduleDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  })
  const [scheduleTime, setScheduleTime] = useState('10:00')
  const [durationMinutes, setDurationMinutes] = useState(45)
  const [customTitle, setCustomTitle] = useState('')
  const [scheduling, setScheduling] = useState(false)

  const isAuth = pb.authStore.isValid

  const refreshStatus = useCallback(async () => {
    setLoadingStatus(true)
    try {
      if (isAuth) {
        const connected = await checkGoogleCalendarConnected()
        setIsConnected(connected)
      } else {
        setIsConnected(false)
      }
    } catch {
      setIsConnected(false)
    } finally {
      setLoadingStatus(false)
    }
  }, [isAuth])

  const loadEvents = useCallback(async () => {
    if (!isConnected) return
    setLoadingEvents(true)
    try {
      const result = await listUpcomingCalendarEvents(10)
      if (result.error) {
        toast.error(result.error)
      }
      setEvents(result.events || [])
    } catch (err: any) {
      console.warn('[GoogleCalendar] Erro ao carregar eventos:', err)
      toast.error('Não foi possível carregar seus compromissos da Google Agenda.')
    } finally {
      setLoadingEvents(false)
    }
  }, [isConnected])

  useEffect(() => {
    if (open) {
      setCustomTitle(`Revisão: ${currentTitle || 'Documento Typing Lab'}`)
      void refreshStatus()
    }
  }, [open, currentTitle, refreshStatus])

  useEffect(() => {
    if (open && isConnected) {
      void loadEvents()
    }
  }, [open, isConnected, loadEvents])

  const handleScheduleReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isConnected) {
      toast.error('Conecte sua Google Agenda primeiro.')
      return
    }

    if (!scheduleDate || !scheduleTime) {
      toast.warning('Escolha a data e o horário para agendar a revisão.')
      return
    }

    setScheduling(true)
    try {
      const startDateTimeIso = `${scheduleDate}T${scheduleTime}:00`
      const eventTitle = customTitle.trim() || `Revisão: ${currentTitle || 'Documento Typing Lab'}`
      const docLink = window.location.href

      const res = await scheduleDocumentReviewEvent({
        title: eventTitle,
        startDateTime: startDateTimeIso,
        durationMinutes: durationMinutes || 45,
        documentLink: docLink,
      })

      if (!res.success) {
        throw new Error(res.error || 'Falha ao criar evento')
      }

      toast.success('Revisão agendada na sua Google Agenda! 📅', {
        description: `Evento "${eventTitle}" marcado para ${new Date(
          startDateTimeIso,
        ).toLocaleDateString('pt-BR')} às ${scheduleTime}.`,
      })

      if (res.crmStatus?.warning) {
        toast.info(res.crmStatus.warning, {
          duration: 5000,
        })
      } else if (res.crmStatus?.success) {
        toast.success('Agendamento sincronizado com o CRM! 🚀')
      }

      // Recarrega os eventos da lista
      await loadEvents()
    } catch (err: any) {
      console.error('[GoogleCalendar] Erro ao agendar:', err)
      toast.error(err?.message || 'Falha ao agendar revisão na Google Agenda.')
    } finally {
      setScheduling(false)
    }
  }

  const formatEventDate = (isoStr?: string) => {
    if (!isoStr) return ''
    try {
      const d = new Date(isoStr)
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return isoStr
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <DialogHeader className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-lg border border-blue-500/20">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Google Agenda
                  {isConnected && (
                    <Badge
                      variant="outline"
                      className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300"
                    >
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Conectado
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                  Conecte sua conta do Google Agenda para ver seus próximos compromissos e agendar
                  revisões deste documento com data, hora e link direto.
                </DialogDescription>
              </div>
            </div>

            {/* Injeção de botão do conector */}
            <div>
              <ConnectorButton toolkit="googlecalendar" name="Google Agenda" />
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {!isAuth ? (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <strong className="block text-sm font-semibold mb-0.5">Faça login no portal</strong>
                Para conectar sua Google Agenda em modo de conta própria, você precisa estar
                autenticado no sistema.
              </div>
            </div>
          ) : !isConnected ? (
            <div className="text-center py-10 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/20">
              <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center mb-3">
                <CalendarIcon className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Sua Google Agenda não está conectada
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                Clique no botão <strong>"Conectar Google Agenda"</strong> acima para autorizar o
                acesso à sua própria conta Google e sincronizar seus compromissos.
              </p>
              <div className="inline-flex items-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 px-3 py-1.5 rounded-full border border-blue-200 dark:border-blue-800">
                <CalendarCheck className="w-3.5 h-3.5" />
                Permite agendar lembretes e revisões de documentos com 1 clique
              </div>
            </div>
          ) : (
            <>
              {/* Formulário: Agendar revisão deste documento */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <CalendarCheck className="w-4 h-4 text-blue-600" />
                    Agendar revisão deste documento
                  </span>
                  <Badge variant="secondary" className="text-[11px] font-normal uppercase">
                    Espaço: {activeSpace}
                  </Badge>
                </div>

                <form onSubmit={handleScheduleReview} className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Título do compromisso
                    </label>
                    <Input
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="Título do evento..."
                      className="h-8 text-xs"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Data
                      </label>
                      <Input
                        type="date"
                        value={scheduleDate}
                        onChange={(e) => setScheduleDate(e.target.value)}
                        className="h-8 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Horário
                      </label>
                      <Input
                        type="time"
                        value={scheduleTime}
                        onChange={(e) => setScheduleTime(e.target.value)}
                        className="h-8 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Duração (min)
                      </label>
                      <Input
                        type="number"
                        min="15"
                        max="240"
                        step="15"
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 45)}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between">
                    <p className="text-[11px] text-slate-400">
                      O evento incluirá o título do documento e o link direto na descrição.
                    </p>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={scheduling}
                      className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 shrink-0"
                    >
                      {scheduling ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Agendando…
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          Agendar evento
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>

              {/* Seção: Próximos compromissos na Google Agenda */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-blue-500" />
                    Próximos compromissos
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    onClick={() => void loadEvents()}
                    disabled={loadingEvents}
                  >
                    <RefreshCw className={`w-3 h-3 mr-1 ${loadingEvents ? 'animate-spin' : ''}`} />
                    Atualizar
                  </Button>
                </div>

                {loadingEvents ? (
                  <div className="py-8 text-center text-xs text-slate-400 border border-slate-100 dark:border-slate-800 rounded-lg">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
                    Consultando sua Google Agenda...
                  </div>
                ) : events.length === 0 ? (
                  <div className="py-8 px-4 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg space-y-1">
                    <CalendarIcon className="w-6 h-6 mx-auto mb-1 text-slate-300 dark:text-slate-600" />
                    <p className="font-medium text-slate-600 dark:text-slate-300">
                      Nenhum compromisso próximo encontrado
                    </p>
                    <p className="text-[11px]">
                      Use o formulário acima para agendar uma revisão do documento.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg max-h-56 overflow-y-auto">
                    {events.map((ev, idx) => (
                      <div
                        key={ev.id || idx}
                        className="p-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {ev.summary || 'Compromisso sem título'}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                            <span>
                              {formatEventDate(ev.start)}
                              {ev.end &&
                                ` até ${new Date(ev.end).toLocaleTimeString('pt-BR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}`}
                            </span>
                            {ev.location && (
                              <>
                                <span>•</span>
                                <span className="truncate max-w-[140px]">{ev.location}</span>
                              </>
                            )}
                          </div>
                        </div>

                        {ev.htmlLink && (
                          <a
                            href={ev.htmlLink}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 rounded text-slate-400 hover:text-blue-600 shrink-0"
                            title="Abrir no Google Agenda"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
