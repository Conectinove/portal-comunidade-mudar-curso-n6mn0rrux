import React, { useState, useMemo } from 'react'
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Mail,
  Clock,
  Search,
  Filter,
  X,
  MessageSquare,
  Globe,
  Bell,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { EmailAttemptLog } from '@/services/adminEmailNotificationSettingsService'

interface AdminEmailNotificationLogsCardProps {
  logs: EmailAttemptLog[]
}

export function AdminEmailNotificationLogsCard({ logs }: AdminEmailNotificationLogsCardProps) {
  // Filtros client-side combinados
  const [searchRecipient, setSearchRecipient] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todos' | 'success' | 'error' | 'skipped'>(
    'todos',
  )
  const [eventFilter, setEventFilter] = useState<string>('todos')
  const [channelFilter, setChannelFilter] = useState<string>('todos')

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString)
      return d.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    } catch {
      return isoString
    }
  }

  // Extrair categorias de evento únicas do conjunto atual
  const availableEvents = useMemo(() => {
    const map = new Map<string, string>()
    logs.forEach((l) => {
      if (l.eventType) {
        map.set(l.eventType, l.eventLabel || l.eventType)
      }
    })
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }))
  }, [logs])

  // Aplicar filtros combinados client-side
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // 1. Busca por destinatário
      if (searchRecipient.trim()) {
        const query = searchRecipient.trim().toLowerCase()
        const rec = (log.recipient || '').toLowerCase()
        const title = (log.title || '').toLowerCase()
        if (!rec.includes(query) && !title.includes(query)) return false
      }

      // 2. Filtro de status
      if (statusFilter !== 'todos' && log.status !== statusFilter) {
        return false
      }

      // 3. Filtro de evento
      if (eventFilter !== 'todos') {
        const matchesEvent =
          log.eventType === eventFilter ||
          (eventFilter === 'goal_created' &&
            (log.eventType === 'student_goal_created' || log.eventType === 'goal_created')) ||
          (eventFilter === 'goal_near_deadline' &&
            (log.eventType === 'student_goal_near_deadline' ||
              log.eventType === 'goal_near_deadline')) ||
          (eventFilter === 'goal_achieved' &&
            (log.eventType === 'student_goal_achieved' || log.eventType === 'goal_achieved')) ||
          (eventFilter === 'portal_general' &&
            ['geral', 'general', 'portal_general', 'comunicado'].includes(log.eventType))

        if (!matchesEvent) return false
      }

      // 4. Filtro de canal
      if (channelFilter !== 'todos') {
        const logChannel = log.channel || 'email'
        if (logChannel !== channelFilter) return false
      }

      return true
    })
  }, [logs, searchRecipient, statusFilter, eventFilter, channelFilter])

  const hasActiveFilters =
    searchRecipient.trim() !== '' ||
    statusFilter !== 'todos' ||
    eventFilter !== 'todos' ||
    channelFilter !== 'todos'

  const resetFilters = () => {
    setSearchRecipient('')
    setStatusFilter('todos')
    setEventFilter('todos')
    setChannelFilter('todos')
  }

  const successLogsCount = filteredLogs.filter((l) => l.status === 'success').length
  const errorLogsCount = filteredLogs.filter((l) => l.status === 'error').length
  const skippedLogsCount = filteredLogs.filter((l) => l.status === 'skipped').length

  const renderChannelBadge = (channel?: string) => {
    switch (channel) {
      case 'whatsapp':
        return (
          <Badge
            variant="outline"
            className="text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1 px-1.5 py-0"
          >
            <MessageSquare className="h-2.5 w-2.5" />
            WhatsApp
          </Badge>
        )
      case 'push':
        return (
          <Badge
            variant="outline"
            className="text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20 gap-1 px-1.5 py-0"
          >
            <Globe className="h-2.5 w-2.5" />
            Navegador
          </Badge>
        )
      case 'portal':
        return (
          <Badge
            variant="outline"
            className="text-[10px] font-bold bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20 gap-1 px-1.5 py-0"
          >
            <Bell className="h-2.5 w-2.5" />
            Portal
          </Badge>
        )
      case 'email':
      default:
        return (
          <Badge
            variant="outline"
            className="text-[10px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20 gap-1 px-1.5 py-0"
          >
            <Mail className="h-2.5 w-2.5" />
            E-mail
          </Badge>
        )
    }
  }

  return (
    <Card className="rounded-3xl border-border/80 shadow-xs">
      <CardHeader className="p-5 sm:p-6 pb-4 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black">
                Log Real das Últimas Tentativas de Envio
              </CardTitle>
              <CardDescription className="text-xs">
                Histórico verídico consultado da coleção notification_logs (multicanal: e-mail,
                WhatsApp e navegador)
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="gap-1 font-bold text-xs bg-muted/40">
              Exibindo: {filteredLogs.length} de {logs.length}
            </Badge>
            <Badge
              variant="outline"
              className="gap-1 font-bold text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
            >
              <CheckCircle2 className="h-3 w-3" /> {successLogsCount}
            </Badge>
            {errorLogsCount > 0 && (
              <Badge
                variant="outline"
                className="gap-1 font-bold text-xs bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
              >
                <XCircle className="h-3 w-3" /> {errorLogsCount}
              </Badge>
            )}
            {skippedLogsCount > 0 && (
              <Badge
                variant="outline"
                className="gap-1 font-bold text-xs bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
              >
                <AlertTriangle className="h-3 w-3" /> {skippedLogsCount}
              </Badge>
            )}
          </div>
        </div>

        {/* BARRA DE FILTROS COMBINADOS */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Busca por destinatário */}
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchRecipient}
              onChange={(e) => setSearchRecipient(e.target.value)}
              placeholder="Buscar destinatário ou título..."
              className="h-9 pl-8 text-xs rounded-xl"
            />
            {searchRecipient && (
              <button
                type="button"
                onClick={() => setSearchRecipient('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Filtro por Evento */}
          <Select value={eventFilter} onValueChange={setEventFilter}>
            <SelectTrigger className="h-9 text-xs rounded-xl">
              <SelectValue placeholder="Tipo de Evento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Eventos</SelectItem>
              <SelectItem value="goal_created">Criação de Meta</SelectItem>
              <SelectItem value="goal_near_deadline">Lembrete de Prazo</SelectItem>
              <SelectItem value="goal_achieved">Conclusão de Meta</SelectItem>
              <SelectItem value="lesson_completed">Conclusão de Aula</SelectItem>
              <SelectItem value="submission_feedback">Feedback de Submissão</SelectItem>
              <SelectItem value="community_event">Comunidade & Fórum</SelectItem>
              <SelectItem value="achievement_unlocked">Conquista / Certificado</SelectItem>
              <SelectItem value="portal_general">Gerais / Portal</SelectItem>
              {availableEvents
                .filter(
                  (ev) =>
                    ![
                      'goal_created',
                      'student_goal_created',
                      'goal_near_deadline',
                      'student_goal_near_deadline',
                      'goal_achieved',
                      'student_goal_achieved',
                      'lesson_completed',
                      'submission_feedback',
                      'community_event',
                      'achievement_unlocked',
                      'portal_general',
                    ].includes(ev.value),
                )
                .map((ev) => (
                  <SelectItem key={ev.value} value={ev.value}>
                    {ev.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>

          {/* Filtro por Status */}
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as 'todos' | 'success' | 'error' | 'skipped')}
          >
            <SelectTrigger className="h-9 text-xs rounded-xl">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Status</SelectItem>
              <SelectItem value="success">Apenas Sucesso</SelectItem>
              <SelectItem value="error">Apenas Erros</SelectItem>
              <SelectItem value="skipped">Apenas Ignorados</SelectItem>
            </SelectContent>
          </Select>

          {/* Filtro por Canal */}
          <div className="flex gap-1.5">
            <Select value={channelFilter} onValueChange={setChannelFilter}>
              <SelectTrigger className="h-9 text-xs rounded-xl flex-1">
                <SelectValue placeholder="Canal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Canais</SelectItem>
                <SelectItem value="email">E-mail</SelectItem>
                <SelectItem value="whatsapp">WhatsApp (Suri)</SelectItem>
                <SelectItem value="push">Navegador (Push)</SelectItem>
                <SelectItem value="portal">Portal (Sino)</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground rounded-xl"
                title="Limpar filtros"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6">
        {logs.length === 0 ? (
          <div className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-border/80 bg-muted/20 space-y-3">
            <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Mail className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-black text-foreground">
              Nenhuma tentativa de envio registrada ainda
            </h4>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Assim que um aluno criar uma meta de estudos, atingir um prazo ou houver um disparo
              pelo portal, os registros reais de envio com sucesso ou erro aparecerão aqui
              automaticamente.
            </p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-border/80 bg-muted/15 space-y-3">
            <div className="flex h-10 w-10 mx-auto items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Filter className="h-5 w-5" />
            </div>
            <h4 className="text-sm font-black text-foreground">
              Nenhuma tentativa corresponde aos filtros selecionados
            </h4>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Tente redefinir o termo de busca por destinatário, alterar o filtro de status, evento
              ou canal para visualizar outros registros.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="rounded-xl text-xs font-bold"
            >
              Limpar Todos os Filtros
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground font-semibold">
                  <th className="pb-3 pr-3">Data/Hora</th>
                  <th className="pb-3 px-3">Canal</th>
                  <th className="pb-3 px-3">Destinatário</th>
                  <th className="pb-3 px-3">Tipo de Evento</th>
                  <th className="pb-3 px-3">Status</th>
                  <th className="pb-3 pl-3">Detalhes / Mensagem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {filteredLogs.map((log) => {
                  const isSuccess = log.status === 'success'
                  const isSkipped = log.status === 'skipped'
                  const isError = log.status === 'error'

                  return (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 pr-3 text-muted-foreground whitespace-nowrap">
                        {formatDate(log.created)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {renderChannelBadge(log.channel)}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-foreground">
                        {log.recipient}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-muted text-foreground/80">
                          {log.eventLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {isSuccess && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="h-3 w-3" />
                            Sucesso
                          </span>
                        )}
                        {isSkipped && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            <AlertTriangle className="h-3 w-3" />
                            Ignorado
                          </span>
                        )}
                        {isError && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                            <XCircle className="h-3 w-3" />
                            Erro
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-muted-foreground max-w-md">
                        {log.errorMessage ? (
                          <span className="text-rose-600 dark:text-rose-400 font-normal">
                            {log.errorMessage}
                          </span>
                        ) : log.title ? (
                          <span className="truncate block font-normal text-foreground/80">
                            {log.title}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/60 italic">
                            Processado com sucesso
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
