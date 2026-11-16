import { useState, useEffect } from 'react'
import { Search, Star, Clock, BarChart3, FolderSearch, Users } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  fetchBrainUsageStats,
  fetchBrainSavedSearchStats,
  brainSourceLabel,
  type BrainUsageStats,
  type BrainSavedSearchStats,
} from '@/services/magicAuthorBrainUsage'

/**
 * Aba "Métricas de Busca" no /gestao: uso REAL da busca do Segundo Cérebro
 * (coleção brain_usage_logs via magicAuthorBrainUsage.ts) + buscas salvas por
 * usuário (brain_saved_searches). Estado vazio instrutivo.
 */

export function BuscaMetricsTab() {
  const [usage, setUsage] = useState<BrainUsageStats | null>(null)
  const [saved, setSaved] = useState<BrainSavedSearchStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError(false)
      try {
        const [u, s] = await Promise.all([fetchBrainUsageStats(), fetchBrainSavedSearchStats()])
        if (cancelled) return
        setUsage(u)
        setSaved(s)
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

  if (error || !usage) {
    return (
      <Card className="rounded-3xl border-red-200/70 dark:border-red-900/50 shadow-xs">
        <CardContent className="p-6 text-sm text-muted-foreground">
          Não foi possível carregar as métricas de busca agora. Tente recarregar a página.
        </CardContent>
      </Card>
    )
  }

  const isEmpty = usage.total === 0 && (saved?.total ?? 0) === 0

  if (isEmpty) {
    return (
      <Card className="rounded-3xl border-violet-100 dark:border-violet-900/50 shadow-xs">
        <CardContent className="p-10 flex flex-col items-center text-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300">
            <FolderSearch className="h-7 w-7" />
          </div>
          <h3 className="text-base font-black text-foreground">Nenhuma busca registrada ainda</h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Nenhuma busca registrada ainda — use a busca do Segundo Cérebro. Cada termo pesquisado
            aparece aqui com contagens por período, fontes mais usadas e buscas salvas.
          </p>
        </CardContent>
      </Card>
    )
  }

  const summaryCards = [
    { label: 'Total de buscas', value: usage.total, icon: BarChart3 },
    { label: 'Últimos 7 dias', value: usage.last7, icon: Clock },
    { label: 'Últimos 30 dias', value: usage.last30, icon: Clock },
    { label: 'Buscas salvas', value: saved?.total ?? 0, icon: Star },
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
        {/* Top 10 termos */}
        <Card className="rounded-3xl shadow-xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-violet-500" />
              <h4 className="text-sm font-black text-foreground">Top 10 termos buscados</h4>
            </div>
            {usage.topTerms.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum termo registrado ainda.</p>
            ) : (
              <ol className="space-y-2">
                {usage.topTerms.map((t, idx) => (
                  <li key={t.term} className="flex items-center gap-2.5 min-h-[44px] py-1">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 dark:bg-violet-950/60 text-[11px] font-black text-violet-600 dark:text-violet-300">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-foreground flex-1 break-words">
                      {t.term}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-black border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
                    >
                      {t.count}x
                    </Badge>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        {/* Fontes mais usadas */}
        <Card className="rounded-3xl shadow-xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FolderSearch className="h-4 w-4 text-violet-500" />
              <h4 className="text-sm font-black text-foreground">Fontes mais usadas</h4>
            </div>
            {usage.topSources.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhuma fonte registrada ainda.</p>
            ) : (
              <ul className="space-y-2">
                {usage.topSources.map((s) => (
                  <li key={s.source} className="flex items-center gap-2.5 min-h-[44px] py-1">
                    <span className="text-xs font-semibold text-foreground flex-1">
                      {brainSourceLabel(s.source)}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-black border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
                    >
                      {s.count}x
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Buscas salvas por usuário */}
      <Card className="rounded-3xl shadow-xs">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-500" />
            <h4 className="text-sm font-black text-foreground">Buscas salvas por usuário</h4>
          </div>
          {!saved || saved.byUser.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nenhuma busca salva ainda — use a estrela na busca do Segundo Cérebro para favoritar.
            </p>
          ) : (
            <ul className="space-y-2">
              {saved.byUser.map((u) => (
                <li
                  key={u.userId}
                  className="flex items-center gap-2.5 min-h-[44px] rounded-xl px-2 hover:bg-muted/40 transition"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-violet-600 to-purple-600 text-[11px] font-black text-white">
                    {(u.userName || '?').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-xs font-semibold text-foreground flex-1 truncate">
                    {u.userName}
                  </span>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-black border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
                  >
                    {u.count} busca{u.count > 1 ? 's' : ''}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
