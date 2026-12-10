import {
  Award,
  BarChart3,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  MonitorPlay,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import type { PostContentType } from '@/types/community'

/**
 * Chips de filtro por TIPO DE CONTEÚDO do feed.
 * Cada tipo corresponde a campos reais da coleção `posts`
 * (ver PostContentType em src/types/community.ts e searchPosts em services/community.ts).
 */

export const FEED_CONTENT_TYPE_OPTIONS: {
  key: PostContentType
  label: string
  icon: typeof FileText
}[] = [
  { key: 'texto', label: 'Texto', icon: FileText },
  { key: 'imagem', label: 'Imagem', icon: ImageIcon },
  { key: 'video', label: 'Vídeo', icon: MonitorPlay },
  { key: 'enquete', label: 'Enquete', icon: BarChart3 },
  { key: 'conquista', label: 'Conquista', icon: Award },
  { key: 'curso', label: 'Curso', icon: GraduationCap },
]

interface FeedContentTypeFilterProps {
  selected: PostContentType[]
  onToggle: (type: PostContentType) => void
  onClear: () => void
  className?: string
}

export function FeedContentTypeFilter({
  selected,
  onToggle,
  onClear,
  className,
}: FeedContentTypeFilterProps) {
  const hasSelection = selected.length > 0

  return (
    <div
      className={cn('flex flex-wrap items-center gap-1.5', className)}
      role="group"
      aria-label="Filtrar por tipo de conteúdo"
    >
      {FEED_CONTENT_TYPE_OPTIONS.map(({ key, label, icon: Icon }) => {
        const isActive = selected.includes(key)
        return (
          <button
            key={key}
            type="button"
            onClick={() => onToggle(key)}
            aria-pressed={isActive}
            className={cn(
              'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3AED]',
              isActive
                ? 'border-transparent bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white shadow-xs'
                : 'border-border/70 bg-card text-foreground/75 hover:border-[#7C3AED] hover:text-[#7C3AED] dark:border-white/10 dark:hover:border-white/25',
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        )
      })}
      {hasSelection && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-muted-foreground transition hover:text-[#7C3AED]"
        >
          limpar
        </button>
      )}
    </div>
  )
}
