import { useState, useEffect, useCallback } from 'react'
import {
  BadgeCheck,
  AlertTriangle,
  RefreshCw,
  CreditCard,
  MessageSquare,
  Target,
  TrendingUp,
  HardDrive,
  Plug,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import {
  diagnoseAllIntegrations,
  type IntegrationDiagItem,
  type IntegrationDiagResult,
} from '@/services/integrationsDiagnostics'

/**
 * Aba "Integrações" no /gestao: um cartão por integração (Asaas, Suri, CRM,
 * Plataformas de Anúncios, Google Drive) com status REAL lido das configurações
 * gravadas no banco (integrationsDiagnostics.ts) — estado honesto, sem fingir
 * verde quando falta configurar.
 */

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  'credit-card': CreditCard,
  'message-square': MessageSquare,
  target: Target,
  'trending-up': TrendingUp,
  'hard-drive': HardDrive,
  'alert-circle': AlertTriangle,
}

export function IntegracoesDashboardTab() {
  const [result, setResult] = useState<IntegrationDiagResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const runDiagnostic = useCallback(async (showToast: boolean) => {
    setLoading(true)
    try {
      const res = await diagnoseAllIntegrations()
      setResult(res)
      if (showToast) {
        toast.success(
          `Diagnóstico concluído: ${res.okCount} ok, ${res.warnCount + res.errorCount} pendente(s).`,
        )
      }
    } catch {
      if (showToast) toast.error('Não foi possível executar o diagnóstico.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void runDiagnostic(false)
  }, [runDiagnostic])

  const pendingAll = (result?.items || []).flatMap((i) =>
    i.pendingActions.map((a) => ({ integration: i.name, action: a })),
  )

  return (
    <div className="space-y-6">
      {/* Cabeçalho com botão Diagnosticar tudo */}
      <Card className="rounded-3xl border-violet-100 dark:border-violet-900/50 shadow-xs">
        <CardContent className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-purple-600 text-white shadow-md">
              <Plug className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black text-foreground">
                Integrações do Portal — Diagnóstico
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Status real de cada integração, lido das configurações gravadas no banco. Valores de
                exemplo (placeholder) nunca aparecem como ok.
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={() => void runDiagnostic(true)}
            disabled={loading}
            className="min-h-[44px] rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 text-white font-black text-xs gap-2 shadow-md hover:opacity-95 px-5 shrink-0"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Diagnosticar tudo
          </Button>
        </CardContent>
      </Card>

      {/* Estado de carregamento */}
      {loading && !result && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <Card key={i} className="rounded-3xl border-muted shadow-xs animate-pulse">
              <CardContent className="p-5 space-y-3">
                <div className="h-5 w-2/3 rounded-full bg-muted" />
                <div className="h-3 w-full rounded-full bg-muted" />
                <div className="h-3 w-4/5 rounded-full bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Lista de integrações */}
      {result && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {result.items.map((item) => (
              <IntegrationCard
                key={item.id + item.name}
                item={item}
                expanded={expandedId === item.id}
                onToggle={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
              />
            ))}
          </div>

          {/* Resumo do que falta configurar */}
          <Card className="rounded-3xl border-amber-200/70 dark:border-amber-900/40 shadow-xs">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <h4 className="text-sm font-black text-foreground">
                  O que falta configurar ({pendingAll.length})
                </h4>
              </div>
              {pendingAll.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Tudo configurado — nenhuma pendência encontrada no diagnóstico.
                </p>
              ) : (
                <ul className="space-y-2">
                  {pendingAll.map((p, idx) => (
                    <li
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-xs"
                    >
                      <Badge
                        variant="outline"
                        className="shrink-0 text-[10px] font-black border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
                      >
                        {p.integration}
                      </Badge>
                      <span className="text-muted-foreground">{p.action}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

function IntegrationCard({
  item,
  expanded,
  onToggle,
}: {
  item: IntegrationDiagItem
  expanded: boolean
  onToggle: () => void
}) {
  const Icon = ICON_MAP[item.icon] || Plug
  const isOk = item.status === 'ok'
  const isWarn = item.status === 'warn'

  return (
    <Card
      className={`rounded-3xl shadow-xs transition-colors ${
        isOk
          ? 'border-emerald-200/80 dark:border-emerald-900/50'
          : isWarn
            ? 'border-amber-200/80 dark:border-amber-900/50'
            : 'border-red-200/80 dark:border-red-900/50'
      }`}
    >
      <CardContent className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                isOk
                  ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                  : isWarn
                    ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                    : 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400'
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-black text-foreground truncate">{item.name}</h4>
              <p className="text-xs text-muted-foreground mt-0.5">{item.headline}</p>
            </div>
          </div>
          {isOk ? (
            <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-500" />
          ) : (
            <AlertTriangle
              className={`h-5 w-5 shrink-0 ${isWarn ? 'text-amber-500' : 'text-red-500'}`}
            />
          )}
        </div>

        {/* Detalhes (primeiros) + expansão */}
        <ul className="space-y-1">
          {(expanded ? item.details : item.details.slice(0, 2)).map((d, idx) => (
            <li key={idx} className="text-xs text-muted-foreground flex gap-1.5">
              <span className="text-violet-400 shrink-0">•</span>
              <span className="break-words">{d}</span>
            </li>
          ))}
        </ul>

        {(item.details.length > 2 || item.pendingActions.length > 0) && (
          <button
            type="button"
            onClick={onToggle}
            className="min-h-[44px] w-full sm:w-auto sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-1 text-[11px] font-black text-violet-600 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 transition"
          >
            {expanded ? 'Ver menos' : `Ver detalhes (${item.pendingActions.length} pendência(s))`}
          </button>
        )}

        {expanded && item.pendingActions.length > 0 && (
          <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 p-3 space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
              Pendências
            </span>
            {item.pendingActions.map((a, idx) => (
              <p key={idx} className="text-xs text-amber-800 dark:text-amber-300 flex gap-1.5">
                <span className="shrink-0">→</span>
                <span>{a}</span>
              </p>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
