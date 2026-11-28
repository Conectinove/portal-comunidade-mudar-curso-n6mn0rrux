import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Layers, Search, SlidersHorizontal, X } from 'lucide-react'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SERIES_CATEGORIES } from '@/services/thematicSeries'
import type { ThematicSeriesRecord } from '@/types/thematicSeries'
import {
  applySeriesFilters,
  countActiveSeriesFilters,
  DEFAULT_SERIES_FILTERS,
  type SeriesFilters,
} from '@/services/feedSections'
import { getSeriesImageUrl, SERIES_GRADIENTS } from '@/services/thematicSeries'

/**
 * Aba "Séries Geradas" com busca avançada: texto (título/descrição),
 * categoria e status — reativos enquanto digita, combináveis, com chips
 * de filtro limpo, contagem de resultados e estado vazio honesto.
 */
export function SeriesAdvancedList({ seriesList }: { seriesList: ThematicSeriesRecord[] }) {
  const [filters, setFilters] = useState<SeriesFilters>(DEFAULT_SERIES_FILTERS)
  const [debouncedQuery, setDebouncedQuery] = useState('')

  // Reatividade com debounce curto no campo de texto
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(filters.query), 180)
    return () => clearTimeout(t)
  }, [filters.query])

  const effective: SeriesFilters = { ...filters, query: debouncedQuery }
  const filtered = useMemo(() => applySeriesFilters(seriesList, effective), [seriesList, effective])
  const activeCount = countActiveSeriesFilters(effective)
  const hasActive = activeCount > 0

  const categoryOptions = [
    { id: 'todas', label: 'Todas as categorias' },
    ...SERIES_CATEGORIES.filter((c) => c.id !== 'todos'),
  ]

  const clearAll = () => setFilters(DEFAULT_SERIES_FILTERS)

  return (
    <div className="space-y-3">
      {/* Busca avançada */}
      <div className="rounded-2xl border bg-muted/20 p-3 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-black text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Busca avançada
          {activeCount > 0 && (
            <span className="rounded-full bg-violet-600 px-1.5 text-[10px] font-black text-white">
              {activeCount}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="space-y-1 sm:col-span-1">
            <Label htmlFor="series-search" className="text-[11px] font-bold">
              Buscar
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="series-search"
                type="search"
                value={filters.query}
                onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                placeholder="Título ou descrição…"
                className="min-h-[44px] pl-9 text-xs"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="series-category" className="text-[11px] font-bold">
              Categoria
            </Label>
            <Select
              value={filters.category}
              onValueChange={(v) => setFilters((f) => ({ ...f, category: v }))}
            >
              <SelectTrigger id="series-category" className="min-h-[44px] w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="series-status" className="text-[11px] font-bold">
              Status
            </Label>
            <Select
              value={filters.status}
              onValueChange={(v) =>
                setFilters((f) => ({ ...f, status: v as SeriesFilters['status'] }))
              }
            >
              <SelectTrigger id="series-status" className="min-h-[44px] w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todos os status</SelectItem>
                <SelectItem value="publicada">Publicadas</SelectItem>
                <SelectItem value="rascunho">Rascunhos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Chips de filtro ativo */}
        {hasActive && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {effective.query.trim() && (
              <FilterChip
                label={`Busca: "${effective.query.trim()}"`}
                onClear={() => setFilters((f) => ({ ...f, query: '' }))}
              />
            )}
            {effective.category !== 'todas' && (
              <FilterChip
                label={`Categoria: ${
                  categoryOptions.find((c) => c.id === effective.category)?.label ??
                  effective.category
                }`}
                onClear={() => setFilters((f) => ({ ...f, category: 'todas' }))}
              />
            )}
            {effective.status !== 'todas' && (
              <FilterChip
                label={
                  effective.status === 'publicada' ? 'Status: publicadas' : 'Status: rascunhos'
                }
                onClear={() => setFilters((f) => ({ ...f, status: 'todas' }))}
              />
            )}
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 text-[11px] font-black text-violet-600 underline-offset-2 hover:underline dark:text-violet-300 sm:min-h-0 sm:py-1"
            >
              <X className="h-3 w-3" />
              Limpar tudo
            </button>
          </div>
        )}
        <p className="text-[11px] text-muted-foreground" aria-live="polite">
          {filtered.length} de {seriesList.length} {seriesList.length === 1 ? 'série' : 'séries'}
          {hasActive ? ' correspondem aos filtros' : ''}
        </p>
      </div>

      {/* Resultados */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-8 w-8 text-violet-500" />}
          title={hasActive ? 'Nenhuma série corresponde aos filtros' : 'Nenhuma série gerada ainda'}
          description={
            hasActive
              ? 'Tente ampliar a busca ou limpar algum filtro para ver mais séries.'
              : 'As séries temáticas geradas pela equipe aparecem aqui assim que forem publicadas na /central.'
          }
          action={
            hasActive ? (
              <Button
                type="button"
                variant="outline"
                onClick={clearAll}
                className="min-h-[44px] rounded-full text-xs font-bold"
              >
                Limpar filtros
              </Button>
            ) : (
              <Button
                asChild
                variant="outline"
                className="min-h-[44px] rounded-full text-xs font-bold"
              >
                <Link to="/comunidade/series">Ver página de Séries</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.slice(0, 12).map((series) => {
            const gradient = SERIES_GRADIENTS[series.gradient ?? 2] ?? SERIES_GRADIENTS[2]
            const imageUrl = getSeriesImageUrl(series)
            const articlesCount = Array.isArray(series.articles) ? series.articles.length : 0
            return (
              <Link
                key={series.id}
                to="/comunidade/series"
                className="group block overflow-hidden rounded-2xl border transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <div
                  className="flex aspect-[16/9] w-full flex-col justify-between p-4 text-white"
                  style={
                    imageUrl
                      ? {
                          backgroundImage: `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.55)), url(${imageUrl})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : { backgroundImage: gradient.style }
                  }
                >
                  {series.badge && (
                    <span className="w-fit max-w-full truncate rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide backdrop-blur-xs">
                      {series.badge}
                    </span>
                  )}
                  <h3 className="line-clamp-2 text-sm font-black leading-snug sm:text-base">
                    {series.title}
                  </h3>
                </div>
                <div className="space-y-1.5 p-3.5">
                  <p className="line-clamp-2 text-xs text-muted-foreground">{series.subtitle}</p>
                  <p className="text-[11px] font-bold text-violet-600 dark:text-violet-300">
                    {articlesCount} {articlesCount === 1 ? 'artigo' : 'artigos'} na coleção
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-100 px-2.5 py-1 text-[11px] font-bold text-violet-800 dark:border-violet-800 dark:bg-violet-950/70 dark:text-violet-300">
      {label}
      <button
        type="button"
        onClick={onClear}
        aria-label={`Remover filtro ${label}`}
        className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-violet-200 dark:hover:bg-violet-900"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  )
}

export default SeriesAdvancedList
