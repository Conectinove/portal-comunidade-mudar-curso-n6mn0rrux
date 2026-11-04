import React, { useState } from 'react'
import {
  Activity,
  Bookmark,
  Check,
  Eye,
  Filter,
  Heart,
  MessageSquare,
  RotateCcw,
  Sparkles,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type FeedMetricKey = 'posts' | 'views' | 'likes' | 'comments' | 'saved' | 'engagement'

export interface MetricConfigItem {
  key: FeedMetricKey
  label: string
  shortLabel: string
  icon: React.ComponentType<{ className?: string }>
  color: string
}

export const ALL_FEED_METRICS: MetricConfigItem[] = [
  {
    key: 'posts',
    label: 'Novos Posts',
    shortLabel: 'Posts',
    icon: Activity,
    color: 'text-violet-600 dark:text-violet-400',
  },
  {
    key: 'views',
    label: 'Visualizações',
    shortLabel: 'Views',
    icon: Eye,
    color: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    key: 'likes',
    label: 'Curtidas / Reações',
    shortLabel: 'Curtidas',
    icon: Heart,
    color: 'text-rose-600 dark:text-rose-400',
  },
  {
    key: 'comments',
    label: 'Comentários',
    shortLabel: 'Comentários',
    icon: MessageSquare,
    color: 'text-sky-600 dark:text-sky-400',
  },
  {
    key: 'saved',
    label: 'Posts Salvos',
    shortLabel: 'Salvos',
    icon: Bookmark,
    color: 'text-amber-600 dark:text-amber-400',
  },
  {
    key: 'engagement',
    label: 'Taxa de Engajamento',
    shortLabel: 'Engajamento',
    icon: Sparkles,
    color: 'text-fuchsia-600 dark:text-fuchsia-400',
  },
]

export const DEFAULT_VISIBLE_METRICS: FeedMetricKey[] = [
  'posts',
  'views',
  'likes',
  'comments',
  'saved',
  'engagement',
]

interface FeedMetricFilterSelectorProps {
  visibleMetrics: FeedMetricKey[]
  onChange: (metrics: FeedMetricKey[]) => void
  onReset: () => void
}

export function FeedMetricFilterSelector({
  visibleMetrics,
  onChange,
  onReset,
}: FeedMetricFilterSelectorProps) {
  const [open, setOpen] = useState(false)

  const toggleMetric = (key: FeedMetricKey) => {
    if (visibleMetrics.includes(key)) {
      // Manter ao menos 1 visível
      if (visibleMetrics.length <= 1) return
      onChange(visibleMetrics.filter((m) => m !== key))
    } else {
      onChange([...visibleMetrics, key])
    }
  }

  const isAllSelected = visibleMetrics.length === ALL_FEED_METRICS.length

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-100/50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/50"
        >
          <Filter className="h-3.5 w-3.5 mr-1.5" />
          Métricas
          <Badge
            variant="secondary"
            className="ml-1.5 h-4 px-1.5 text-[10px] font-black bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300"
          >
            {visibleMetrics.length}/{ALL_FEED_METRICS.length}
          </Badge>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 p-2 rounded-2xl shadow-lg border-violet-100 dark:border-violet-900/50"
      >
        <div className="flex items-center justify-between px-2 py-1">
          <DropdownMenuLabel className="p-0 text-xs font-black uppercase tracking-wider text-muted-foreground">
            Métricas Visíveis
          </DropdownMenuLabel>
          <button
            type="button"
            onClick={onReset}
            disabled={isAllSelected}
            className="text-[10px] font-bold text-violet-600 hover:underline disabled:opacity-40 flex items-center gap-1"
          >
            <RotateCcw className="h-2.5 w-2.5" /> Restaurar
          </button>
        </div>
        <DropdownMenuSeparator className="my-1" />

        <div className="space-y-1">
          {ALL_FEED_METRICS.map((item) => {
            const isChecked = visibleMetrics.includes(item.key)
            const Icon = item.icon
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleMetric(item.key)}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-semibold transition ${
                  isChecked
                    ? 'bg-violet-50 text-violet-900 dark:bg-violet-950/40 dark:text-violet-200'
                    : 'text-muted-foreground hover:bg-muted/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`h-3.5 w-3.5 ${item.color}`} />
                  <span>{item.label}</span>
                </div>
                <div
                  className={`h-4 w-4 rounded flex items-center justify-center border transition ${
                    isChecked
                      ? 'bg-violet-600 border-violet-600 text-white'
                      : 'border-muted-foreground/30'
                  }`}
                >
                  {isChecked && <Check className="h-3 w-3" />}
                </div>
              </button>
            )
          })}
        </div>

        <DropdownMenuSeparator className="my-1.5" />
        <div className="px-2 py-1 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Cards e gráficos sincronizados</span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setOpen(false)}
            className="h-6 px-2 text-[11px] font-bold"
          >
            Fechar
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
export default FeedMetricFilterSelector
