import React from 'react'
import { CheckCircle2, AlertTriangle, XCircle, Mail, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { EmailAttemptLog } from '@/services/adminEmailNotificationSettingsService'

interface AdminEmailNotificationLogsCardProps {
  logs: EmailAttemptLog[]
}

export function AdminEmailNotificationLogsCard({ logs }: AdminEmailNotificationLogsCardProps) {
  const successLogsCount = logs.filter((l) => l.status === 'success').length
  const errorLogsCount = logs.filter((l) => l.status === 'error').length
  const skippedLogsCount = logs.filter((l) => l.status === 'skipped').length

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
                Histórico verídico consultado da coleção notification_logs (canal: email)
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="gap-1 font-bold text-xs bg-muted/40">
              Total: {logs.length}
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
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground font-semibold">
                  <th className="pb-3 pr-4">Data/Hora</th>
                  <th className="pb-3 px-4">Destinatário</th>
                  <th className="pb-3 px-4">Tipo de Evento</th>
                  <th className="pb-3 px-4">Status</th>
                  <th className="pb-3 pl-4">Detalhes / Mensagem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {logs.map((log) => {
                  const isSuccess = log.status === 'success'
                  const isSkipped = log.status === 'skipped'
                  const isError = log.status === 'error'

                  return (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 pr-4 text-muted-foreground whitespace-nowrap">
                        {formatDate(log.created)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-foreground">
                        {log.recipient}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-muted text-foreground/80">
                          {log.eventLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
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
                      <td className="py-3 pl-4 text-muted-foreground max-w-md">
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
