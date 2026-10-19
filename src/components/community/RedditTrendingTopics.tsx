import { useState, useMemo } from 'react'
import { TrendingUp, ArrowUpRight, Flame, ChevronRight } from 'lucide-react'
import type { PostRecord } from '@/types/community'
import { cn } from '@/lib/utils'

export interface RedditTrendingTopicsProps {
  posts: PostRecord[]
  onSelectPost?: (post: PostRecord) => void
  maxItems?: number
  className?: string
}

export function RedditTrendingTopics({
  posts,
  onSelectPost,
  maxItems = 5,
  className,
}: RedditTrendingTopicsProps) {
  const [collapsed, setCollapsed] = useState(false)

  // Computar posts "Em alta" a partir dos dados reais do banco:
  // Critério: posts publicados com mais upvotes/engajamento recente
  const trendingList = useMemo(() => {
    if (!posts || posts.length === 0) return []

    const copy = [...posts]
    // Ordena por ponderação: upvotes (peso 2) + comentários (peso 1)
    copy.sort((a, b) => {
      const scoreA = (a.likes_count || 0) * 2 + (a.comments_count || 0)
      const scoreB = (b.likes_count || 0) * 2 + (b.comments_count || 0)
      if (scoreB !== scoreA) return scoreB - scoreA
      return new Date(b.created).getTime() - new Date(a.created).getTime()
    })

    return copy.slice(0, maxItems)
  }, [posts, maxItems])

  if (trendingList.length === 0) return null

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-violet-100/90 bg-card shadow-2xs dark:border-[#2e285d] dark:bg-[#1E1B4B]',
        className,
      )}
    >
      {/* Cabeçalho da Seção "Em alta" no padrão Reddit */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-violet-100/60 dark:border-white/5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white shadow-2xs">
            <TrendingUp className="h-3.5 w-3.5" />
          </span>
          <div className="flex items-center gap-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-foreground">Em alta</h3>
            <span className="rounded-full bg-violet-100 px-1.5 py-0.2 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              Com base nos seus interesses
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="text-[11px] font-bold text-muted-foreground hover:text-foreground transition"
        >
          {collapsed ? 'Mostrar' : 'Ocultar'}
        </button>
      </div>

      {/* Lista de Itens Em Alta no visual do print do Reddit */}
      {!collapsed && (
        <div className="divide-y divide-violet-100/50 dark:divide-white/5">
          {trendingList.map((item, index) => {
            const displayTitle =
              item.title?.trim() ||
              (item.content.length > 70 ? item.content.slice(0, 67) + '...' : item.content)

            const authorName =
              item.expand?.author?.name ||
              item.expand?.author?.email?.split('@')[0] ||
              'Membro da Comunidade'

            const categoryOrContext =
              item.certificate_track ||
              (item.post_type === 'certificate'
                ? 'Certificação Concluída'
                : 'Com base nos seus interesses')

            const upvotes = item.likes_count || 0

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (onSelectPost) {
                    onSelectPost(item)
                  } else {
                    const el = document.getElementById(`post-${item.id}`)
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                      el.classList.add('ring-2', 'ring-[#7C3AED]')
                      setTimeout(() => el.classList.remove('ring-2', 'ring-[#7C3AED]'), 2000)
                    }
                  }
                }}
                className="group flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-violet-50/70 dark:hover:bg-white/5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Ícone de tendência (seta diagonal ↗ do print) */}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[#7C3AED] group-hover:bg-[#7C3AED] group-hover:text-white transition-all dark:bg-white/5 dark:text-violet-300 dark:group-hover:bg-[#7C3AED]">
                    <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-foreground group-hover:text-[#7C3AED] dark:group-hover:text-violet-300 transition-colors">
                      {displayTitle}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      <span className="font-semibold">{categoryOrContext}</span>
                      <span className="mx-1 text-muted-foreground/40">•</span>
                      <span>por {authorName}</span>
                    </p>
                  </div>
                </div>

                {/* Engajamento / Upvotes */}
                <div className="flex shrink-0 items-center gap-2">
                  <div className="flex items-center gap-1 rounded-full bg-violet-100/70 px-2 py-0.5 text-[10px] font-black text-[#7C3AED] dark:bg-white/10 dark:text-violet-200">
                    <Flame className="h-3 w-3 text-[#F472B6]" />
                    <span>
                      {upvotes} {upvotes === 1 ? 'upvote' : 'upvotes'}
                    </span>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition" />
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
