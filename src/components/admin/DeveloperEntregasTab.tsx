/**
 * "Registros de entrega" — histórico de entregas de webhook/CRM lido da coleção REAL
 * crm_logs (sem coleção nova). Lista os últimos registros com status e data.
 */
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { CheckCircle2, Inbox, RefreshCw, XCircle } from 'lucide-react'
import type { DeliveryLog } from './DeveloperPortalSection'

export function DeveloperEntregasTab({ logs }: { logs: DeliveryLog[] | null }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h4 className="text-sm font-black text-foreground">Registros de entrega recentes</h4>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        Fonte real: coleção <code className="font-mono">crm_logs</code> — entregas de webhook e
        sincronizações de integração.
      </p>
      {logs === null ? (
        <div className="mt-4">
          <SkeletonCardRows rows={4} />
        </div>
      ) : logs.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border bg-muted/30 p-6 text-center">
          <Inbox className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-bold text-foreground">Nenhum registro ainda</p>
          <p className="text-[11px] text-muted-foreground">
            As entregas aparecem aqui na primeira sincronização de um webhook ou integração.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {logs.map((l) => {
            const ok = l.status === 'ok' || l.status === 'success' || l.status === 'delivered'
            return (
              <li
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-3 py-2.5"
              >
                <span className="flex min-w-0 items-center gap-2">
                  {ok ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-foreground">
                      {l.integration_name}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {l.resumo || 'Entrega processada'}
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[10px] font-bold',
                      ok
                        ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300'
                        : 'border-destructive/40 text-destructive',
                    )}
                  >
                    <RefreshCw className="mr-1 h-3 w-3" aria-hidden="true" />
                    {l.status}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {l.created ? new Date(l.created).toLocaleString('pt-BR') : '—'}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default DeveloperEntregasTab
