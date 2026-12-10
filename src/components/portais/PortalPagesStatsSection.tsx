import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eye, TrendingUp, Clock, RefreshCw, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import {
  type PortalCustomPage,
  getEffectiveStatus,
  listPortalCustomPages,
} from '@/services/portalCustomPagesService'

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return '—'
  }
}

/**
 * Estatísticas de visualizações das páginas personalizadas.
 * Números REAIS: vêm dos contadores views/unique_visitors/last_viewed_at
 * incrementados apenas pelo hook de views do backend. Sem views: estado vazio.
 */
export const PortalPagesStatsSection: React.FC = () => {
  const [pages, setPages] = useState<PortalCustomPage[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (showFeedback = false) => {
    if (showFeedback) setRefreshing(true)
    try {
      setPages(await listPortalCustomPages())
      if (showFeedback) toast({ title: 'Estatísticas atualizadas' })
    } catch {
      if (showFeedback) toast({ title: 'Erro ao carregar estatísticas', variant: 'destructive' })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const totalViews = useMemo(() => pages.reduce((acc, p) => acc + (p.views || 0), 0), [pages])
  const totalUniques = useMemo(
    () => pages.reduce((acc, p) => acc + (p.unique_visitors || 0), 0),
    [pages],
  )
  const mostViewed = useMemo(
    () =>
      pages.reduce<PortalCustomPage | null>(
        (best, p) => ((p.views || 0) > (best?.views || 0) ? p : best),
        null,
      ),
    [pages],
  )
  const hasAnyViews = totalViews > 0

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Eye className="h-4 w-4" aria-hidden="true" /> Estatísticas de visualizações
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Eye className="h-4 w-4" aria-hidden="true" /> Estatísticas de visualizações
        </CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Atualizar estatísticas"
          disabled={refreshing}
          onClick={() => load(true)}
        >
          <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} aria-hidden="true" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Total de views</p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{totalViews}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Visitantes únicos</p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{totalUniques}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Páginas</p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{pages.length}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <p className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
              <TrendingUp className="h-3 w-3" aria-hidden="true" /> Mais vista
            </p>
            <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {mostViewed && (mostViewed.views || 0) > 0 ? mostViewed.name : '—'}
            </p>
            {mostViewed && (mostViewed.views || 0) > 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{mostViewed.views} views</p>
            ) : null}
          </div>
        </div>

        {!hasAnyViews ? (
          <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center dark:border-zinc-700">
            <Eye className="mx-auto h-8 w-8 text-zinc-400" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Nenhuma visualização registrada ainda
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              As views aparecem aqui automaticamente quando alguém visita /minha-pagina/:slug.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Visualizações por página personalizada</caption>
              <thead>
                <tr className="border-b border-zinc-200 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  <th scope="col" className="pb-2 pr-3 font-medium">
                    Página
                  </th>
                  <th scope="col" className="pb-2 pr-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="pb-2 pr-3 font-medium">
                    Views
                  </th>
                  <th scope="col" className="pb-2 pr-3 font-medium">
                    Únicos
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Última view
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...pages]
                  .sort((a, b) => (b.views || 0) - (a.views || 0))
                  .map((p) => {
                    const eff = getEffectiveStatus(p)
                    return (
                      <tr
                        key={p.id}
                        className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/60"
                      >
                        <td className="max-w-[220px] truncate py-2 pr-3 font-medium text-zinc-900 dark:text-zinc-100">
                          {p.name}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge
                            variant="secondary"
                            className={cn(
                              eff === 'published' &&
                                'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
                              eff === 'scheduled' &&
                                'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
                              eff === 'draft' &&
                                'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
                            )}
                          >
                            {eff === 'published'
                              ? 'Publicada'
                              : eff === 'scheduled'
                                ? 'Agendada'
                                : 'Rascunho'}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-zinc-900 dark:text-zinc-100">
                          {p.views || 0}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-zinc-700 dark:text-zinc-300">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                            {p.unique_visitors || 0}
                          </span>
                        </td>
                        <td className="py-2 text-zinc-600 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                            {formatDateTime(p.last_viewed_at)}
                          </span>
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

export default PortalPagesStatsSection
