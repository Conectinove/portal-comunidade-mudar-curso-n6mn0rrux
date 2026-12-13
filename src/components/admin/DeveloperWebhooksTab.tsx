/**
 * Aba "Webhooks" do Portal do Desenvolvedor — lista as integrações REAIS de crm_integrations
 * (webhooks de CRM, pixel Meta Ads via integrations_settings, MCP proxy) com status, contadores
 * de sucesso/erro e endpoint. Sem coleções novas: leitura direta dos registros existentes.
 */
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from '@/lib/designTokens'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { CheckCircle2, Globe, RefreshCw, Webhook, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import type { CrmIntegration } from './DeveloperPortalSection'

function describeEvents(events: string): string {
  if (!events) return 'Nenhum evento inscrito'
  try {
    const arr = JSON.parse(events)
    if (Array.isArray(arr) && arr.length > 0) return `${arr.length} evento(s) inscrito(s)`
  } catch {
    /* formato livre */
  }
  return 'Eventos configurados'
}

export function DeveloperWebhooksTab({ integrations }: { integrations: CrmIntegration[] | null }) {
  if (integrations === null) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5">
        <SkeletonCardRows rows={3} />
      </div>
    )
  }

  if (integrations.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <Webhook className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <p className="mt-3 text-sm font-black text-foreground">Nenhum webhook configurado</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Os webhooks de CRM aparecem aqui quando criados no painel de CRM.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Fonte real: coleção <code className="font-mono">crm_integrations</code> — os eventos
        disparam pelo backend quando lead, venda, matrícula ou certificado mudam de estado.
      </p>
      {integrations.map((it) => {
        const lastOk = it.last_sync_status === 'ok' || it.last_sync_status === 'success'
        return (
          <div key={it.id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={cn(
                    'grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                    it.active
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {it.active ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">{it.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {describeEvents(it.events_enabled)} · {it.provider}
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  'text-[10px] font-bold',
                  it.active
                    ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300'
                    : 'text-muted-foreground',
                )}
              >
                {it.active ? 'Ativo' : 'Inativo'}
              </Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span className="flex min-w-0 items-center gap-1.5">
                <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
                <code className="truncate font-mono">{it.endpoint_url || '—'}</code>
              </span>
              <span className="flex items-center gap-1">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {it.success_count}
                </span>
                ok
              </span>
              <span className="flex items-center gap-1">
                <span className="font-bold text-destructive">{it.error_count}</span>
                erros
              </span>
              {it.last_sync_at && (
                <span className="flex items-center gap-1">
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  última sync {new Date(it.last_sync_at).toLocaleString('pt-BR')}
                </span>
              )}
              {!lastOk && it.last_sync_status && <span>último status: {it.last_sync_status}</span>}
            </div>
          </div>
        )
      })}
      <Button
        variant="outline"
        onClick={() => toast.info('Use o painel de CRM (/gestao > CRM) para editar os webhooks.')}
        className={FOCUS_RING}
      >
        <Webhook className="mr-2 h-4 w-4" aria-hidden="true" />
        Gerenciar webhooks no CRM
      </Button>
    </div>
  )
}

export default DeveloperWebhooksTab
