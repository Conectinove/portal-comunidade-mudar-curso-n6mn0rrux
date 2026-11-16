import { useState, useEffect } from 'react'
import { Sparkles, Clock, BarChart3, BookOpenCheck, FileDown, Import, Users } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  fetchMagicAuthorUsageStats,
  magicAuthorEventLabel,
  type MagicAuthorUsageStats,
} from '@/services/magicAuthorUsage'

/**
 * Aba "MagicAuthor" no /gestao: telemetria de uso REAL do MagicAuthor
 * (coleção magic_author_usage_logs via magicAuthorUsage.ts) — total por
 * evento, últimos 7/30 dias, detalhes mais frequentes e uso por usuário.
 * Estado vazio instrutivo.
 */

const EVENT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  modulo_gerado_turbo: Sparkles,
  aula_completada_ia: BookOpenCheck,
  quiz_gerado: BarChart3,
  pdf_exportado: FileDown,
}

export function MagicAuthorMetricsTab() {
  const [stats, setStats] = useState<MagicAuthorUsageStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError(false)
      try {
        const s = await fetchMagicAuthorUsageStats()
        if (!cancelled) setStats(s)
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="rounded-3xl shadow-xs animate-pulse">
              <CardContent className="p-5 space-y-3">
                <div className="h-3 w-1/2 rounded-full bg-muted" />
                <div className="h-7 w-1/3 rounded-full bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card className="rounded-3xl shadow-xs animate-pulse">
          <CardContent className="p-5 space-y-3">
            <div className="h-4 w-1/3 rounded-full bg-muted" />
            <div className="h-3 w-full rounded-full bg-muted" />
            <div className="h-3 w-4/5 rounded-full bg-muted" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <Card className="rounded-3xl border-red-200/70 dark:border-red-900/50 shadow-xs">
        <CardContent className="p-6 text-sm text-muted-foreground">
          Não foi possível carregar as métricas do MagicAuthor agora. Tente recarregar a página.
        </CardContent>
      </Card>
    )
  }

  if (stats.total === 0) {
    return (
      <Card className="rounded-3xl border-violet-100 dark:border-violet-900/50 shadow-xs">
        <CardContent className="p-10 flex flex-col items-center text-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300">
            <Sparkles className="h-7 w-7" />
          </div>
          <h3 className="text-base font-black text-foreground">
            Nenhum uso do MagicAuthor registrado ainda
          </h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Nenhuma ação do MagicAuthor registrada ainda — gere módulos, complete aulas com IA, gere
            quizzes, exporte PDFs ou importe conteúdo. Cada ação aparece aqui com contagens por
            período e por tipo de evento.
          </p>
        </CardContent>
      </Card>
    )
  }

  const summaryCards = [
    { label: 'Total de eventos', value: stats.total, icon: BarChart3 },
    { label: 'Últimos 7 dias', value: stats.last7, icon: Clock },
    { label: 'Últimos 30 dias', value: stats.last30, icon: Clock },
    { label: 'Usuários ativos', value: stats.byUser.length, icon: Users },
  ]

  return (
    <div className="space-y-6">
      {/* Cards-resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c) => (
          <Card
            key={c.label}
            className="rounded-3xl border-violet-100 dark:border-violet-900/50 shadow-xs"
          >
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-muted-foreground">
                <c.icon className="h-4 w-4 text-violet-500" />
                <span className="text-[11px] font-black uppercase tracking-wider">{c.label}</span>
              </div>
              <p className="text-2xl font-black text-foreground mt-2">{c.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Contagem por tipo de evento */}
        <Card className="rounded-3xl shadow-xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-500" />
              <h4 className="text-sm font-black text-foreground">Ações no MagicAuthor</h4>
            </div>
            {stats.byEvent.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum evento registrado ainda.</p>
            ) : (
              <ul className="space-y-2">
                {stats.byEvent.map((e) => {
                  const Icon = EVENT_ICONS[e.event] || Sparkles
                  const last7 = stats.last7ByEvent.get(e.event) || 0
                  return (
                    <li key={e.event} className="flex items-center gap-2.5 min-h-[44px] py-1">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-semibold text-foreground flex-1">
                        {magicAuthorEventLabel(e.event)}
                        <span className="block text-[10px] font-normal text-muted-foreground">
                          {last7} nos últimos 7 dias
                        </span>
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-black border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
                      >
                        {e.count}x
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Uso por usuário */}
        <Card className="rounded-3xl shadow-xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-500" />
              <h4 className="text-sm font-black text-foreground">Uso por usuário</h4>
            </div>
            {stats.byUser.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum usuário registrado ainda.</p>
            ) : (
              <ul className="space-y-2">
                {stats.byUser.slice(0, 10).map((u) => (
                  <li
                    key={u.userId}
                    className="flex items-center gap-2.5 min-h-[44px] rounded-xl px-2 hover:bg-muted/40 transition"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-violet-600 to-purple-600 text-[11px] font-black text-white">
                      A
                    </span>
                    <span className="text-xs font-semibold text-foreground flex-1 truncate">
                      {u.userName}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-black border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
                    >
                      {u.count} ação{u.count === 1 ? '' : 'ões'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Atividade recente */}
      <Card className="rounded-3xl shadow-xs">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Import className="h-4 w-4 text-violet-500" />
            <h4 className="text-sm font-black text-foreground">Atividade recente</h4>
          </div>
          {stats.recent.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nada registrado ainda.</p>
          ) : (
            <ul className="space-y-1.5">
              {stats.recent.slice(0, 15).map((r) => (
                <li
                  key={r.id}
                  className="flex items-center gap-2.5 rounded-xl px-2 py-2 min-h-[44px] hover:bg-muted/40 transition"
                >
                  <span className="text-xs font-semibold text-foreground flex-1 truncate">
                    {magicAuthorEventLabel(r.event)}
                    {r.detail ? <span className="text-muted-foreground"> — {r.detail}</span> : null}
                  </span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {r.created?.slice(0, 16).replace('T', ' ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default MagicAuthorMetricsTab
