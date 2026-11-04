import { useState, useMemo } from 'react'
import { TrendingUp, Flame, Hash, X, Sparkles, MessageSquare, ThumbsUp } from 'lucide-react'
import type { PostRecord } from '@/types/community'
import { cn } from '@/lib/utils'

export interface TopicStat {
  name: string
  postCount: number
  totalLikes: number
  totalComments: number
  engagement: number
  samplePost: PostRecord
}

export interface RedditTrendingTopicsProps {
  posts: PostRecord[]
  activeTopic?: string
  onSelectTopic?: (topic: string) => void
  onClearTopic?: () => void
  onSelectPost?: (post: PostRecord) => void
  maxItems?: number
  className?: string
}

export function RedditTrendingTopics({
  posts,
  activeTopic,
  onSelectTopic,
  onClearTopic,
  onSelectPost,
  maxItems = 8,
  className,
}: RedditTrendingTopicsProps) {
  const [collapsed, setCollapsed] = useState(false)

  // Extrair temas reais dos posts:
  // Agrupa por certificate_track ou hashtags ou palavras-chave de destaque
  // Regra: temas com menos de 2 posts não aparecem na barra.
  const trendingTopics = useMemo(() => {
    if (!posts || posts.length === 0) return []

    const map = new Map<string, { posts: PostRecord[]; likes: number; comments: number }>()

    posts.forEach((p) => {
      // Candidatos de tema: trilha de certificação, categoria ou tags no conteúdo/título
      const candidates: string[] = []

      if (p.certificate_track?.trim()) {
        candidates.push(p.certificate_track.trim())
      }

      // Procura hashtags no título ou conteúdo: #Marketing, #Concursos, etc
      const text = `${p.title || ''} ${p.content || ''}`
      const hashMatches = text.match(/#([\wÀ-ÿ_-]{3,25})/g)
      if (hashMatches) {
        hashMatches.forEach((h) => candidates.push(h.replace('#', '')))
      }

      // Se não tem trilha nem hashtag, analisa o tipo ou termos de curso
      if (candidates.length === 0 && p.post_type === 'certificate') {
        candidates.push('Certificados')
      } else if (candidates.length === 0 && (p.post_type as string) === 'project') {
        candidates.push('Projetos Práticos')
      } else if (candidates.length === 0 && p.title && p.title.length > 3) {
        // Pega primeira palavra relevante do título se for temática
        const firstWord = p.title.split(/[\s:,-]+/)[0]?.trim()
        if (firstWord && firstWord.length >= 4) {
          candidates.push(firstWord)
        }
      }

      // Normaliza e deduplica por post
      const uniquePerPost = Array.from(new Set(candidates.map((c) => c.trim()))).filter(
        (c) => c.length >= 3,
      )

      uniquePerPost.forEach((topic) => {
        const key = topic.toLowerCase()
        const existing = map.get(key) || { posts: [], likes: 0, comments: 0 }
        existing.posts.push(p)
        existing.likes += p.likes_count || 0
        existing.comments += p.comments_count || 0
        map.set(key, existing)
      })
    })

    const results: TopicStat[] = []

    map.forEach((data, key) => {
      // Regra (d): temas com menos de 2 posts não aparecem na barra
      if (data.posts.length >= 2) {
        const displayName =
          data.posts[0].certificate_track?.trim() || key.charAt(0).toUpperCase() + key.slice(1)

        results.push({
          name: displayName,
          postCount: data.posts.length,
          totalLikes: data.likes,
          totalComments: data.comments,
          engagement: data.likes + data.comments,
          samplePost: data.posts[0],
        })
      }
    })

    // Ordena por engajamento e quantidade de posts
    results.sort((a, b) => {
      if (b.engagement !== a.engagement) return b.engagement - a.engagement
      return b.postCount - a.postCount
    })

    return results.slice(0, maxItems)
  }, [posts, maxItems])

  if (trendingTopics.length === 0 && !activeTopic) return null

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-violet-100/90 bg-card shadow-2xs dark:border-[#2e285d] dark:bg-[#1E1B4B]',
        className,
      )}
    >
      {/* Cabeçalho da Seção "Em alta" */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-violet-100/60 dark:border-white/5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white shadow-2xs">
            <TrendingUp className="h-3.5 w-3.5" />
          </span>
          <div className="flex items-center gap-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
              Temas Populares
            </h3>
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              Mín. 2 posts reais
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTopic && (
            <div className="flex items-center gap-1 bg-violet-600 text-white px-2 py-0.5 rounded-full text-[11px] font-bold shadow-xs">
              <Hash className="h-3 w-3" />
              <span>{activeTopic}</span>
              <button
                type="button"
                onClick={onClearTopic}
                className="hover:bg-violet-700 rounded-full p-0.5 ml-0.5"
                title="Limpar filtro de tema"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="text-[11px] font-bold text-muted-foreground hover:text-foreground transition"
          >
            {collapsed ? 'Mostrar' : 'Ocultar'}
          </button>
        </div>
      </div>

      {/* Lista de Temas Populares com contagem real de posts e engajamento */}
      {!collapsed && (
        <div className="p-3">
          <div className="flex flex-wrap items-center gap-2">
            {trendingTopics.map((topic) => {
              const isActive = activeTopic?.toLowerCase() === topic.name.toLowerCase()
              return (
                <button
                  key={topic.name}
                  type="button"
                  onClick={() => {
                    if (isActive && onClearTopic) {
                      onClearTopic()
                    } else if (onSelectTopic) {
                      onSelectTopic(topic.name)
                    } else if (onSelectPost) {
                      onSelectPost(topic.samplePost)
                    }
                  }}
                  className={cn(
                    'group relative flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition-all border',
                    isActive
                      ? 'border-violet-600 bg-violet-600 text-white shadow-sm ring-2 ring-violet-400/40'
                      : 'border-violet-100 bg-violet-50/50 hover:bg-violet-100/70 text-foreground dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px]',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-violet-200/60 text-violet-800 dark:bg-violet-900/60 dark:text-violet-300',
                    )}
                  >
                    <Hash className="h-3 w-3" />
                  </span>

                  <div className="flex flex-col min-w-0">
                    <span className="truncate font-black">{topic.name}</span>
                    <span
                      className={cn(
                        'text-[10px] flex items-center gap-1.5 font-medium',
                        isActive ? 'text-violet-100' : 'text-muted-foreground',
                      )}
                    >
                      <span>
                        {topic.postCount} {topic.postCount === 1 ? 'post' : 'posts'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-0.5">
                        <Flame
                          className={cn(
                            'h-2.5 w-2.5',
                            isActive ? 'text-amber-200' : 'text-amber-500',
                          )}
                        />
                        {topic.engagement} eng.
                      </span>
                    </span>
                  </div>

                  {isActive ? (
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        onClearTopic?.()
                      }}
                      className="ml-1 rounded-full p-0.5 hover:bg-white/20 text-white"
                      title="Remover filtro"
                    >
                      <X className="h-3 w-3" />
                    </span>
                  ) : (
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-violet-600 dark:text-violet-400 font-extrabold ml-1">
                      Filtrar
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
