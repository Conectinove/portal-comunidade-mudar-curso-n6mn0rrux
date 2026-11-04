import React, { useState, useEffect, useRef } from 'react'
import {
  Search,
  X,
  TrendingUp,
  Sparkles,
  ArrowRight,
  Flame,
  Check,
  Send,
  Loader2,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { listCommunities, toggleJoinCommunity } from '@/services/community'
import type { CommunityRecord } from '@/types/community'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'

const STORAGE_KEY_RECENT_SEARCHES = 'mudarcurso_reddit_recent_searches'

interface RedditSearchDropdownProps {
  currentSubreddit?: string
  placeholder?: string
  onSearchSubmit?: (query: string) => void
  onAskAi?: (query: string) => void
  className?: string
}

export const RedditSearchDropdown: React.FC<RedditSearchDropdownProps> = ({
  currentSubreddit = 'r/mudarcurso',
  placeholder,
  onSearchSubmit,
  onAskAi,
  className = '',
}) => {
  const navigate = useNavigate()
  const { toast } = useToast()
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [trendingCommunities, setTrendingCommunities] = useState<CommunityRecord[]>([])
  const [joinedMap, setJoinedMap] = useState<Record<string, boolean>>({})
  const [loadingJoin, setLoadingJoin] = useState<string | null>(null)

  // Carregar buscas recentes do localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_RECENT_SEARCHES)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.slice(0, 8))
        }
      } else {
        // Defaults realistas inspirados na captura
        const defaults = [
          'Inteligência Artificial na Educação',
          'Técnicas de Redação Nota 1000',
          'Atalhos do Excel para Trabalho',
        ]
        setRecentSearches(defaults)
      }
    } catch {
      /* ignore */
    }
  }, [])

  // Carregar comunidades em alta
  useEffect(() => {
    listCommunities().then((list) => {
      setTrendingCommunities(list.slice(0, 5))
    })
  }, [])

  // Fechar ao clicar fora
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const saveSearch = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const next = [
      trimmed,
      ...recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase()),
    ].slice(0, 8)
    setRecentSearches(next)
    try {
      localStorage.setItem(STORAGE_KEY_RECENT_SEARCHES, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  const removeSearch = (e: React.MouseEvent, text: string) => {
    e.stopPropagation()
    const next = recentSearches.filter((s) => s !== text)
    setRecentSearches(next)
    try {
      localStorage.setItem(STORAGE_KEY_RECENT_SEARCHES, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  const handleSelectSearch = (text: string) => {
    setQuery(text)
    saveSearch(text)
    setIsOpen(false)
    if (onSearchSubmit) {
      onSearchSubmit(text)
    } else {
      navigate(`/comunidade/feed?busca=${encodeURIComponent(text)}`)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (query.trim()) {
        handleSelectSearch(query)
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      inputRef.current?.blur()
    }
  }

  const handleAsk = () => {
    const promptText = query.trim() || 'Dicas de estudo e novidades da comunidade'
    setIsOpen(false)
    if (onAskAi) {
      onAskAi(promptText)
    } else {
      navigate(`/comunidade/feed?perguntar=${encodeURIComponent(promptText)}`)
    }
  }

  const handleToggleJoin = async (e: React.MouseEvent, comm: CommunityRecord) => {
    e.stopPropagation()
    if (!pb.authStore.isValid) {
      toast({
        title: 'Faça login',
        description: 'Você precisa estar logado para se unir a uma comunidade.',
        variant: 'destructive',
      })
      return
    }

    const currentlyJoined = Boolean(joinedMap[comm.id])
    setLoadingJoin(comm.id)
    try {
      const res = await toggleJoinCommunity(comm.id, !currentlyJoined)
      setJoinedMap((prev) => ({ ...prev, [comm.id]: res.joined }))
      toast({
        title: res.joined
          ? `Bem-vindo a ${comm.display_name || comm.name}!`
          : 'Você saiu da comunidade',
        description: res.joined
          ? 'Agora você verá publicações e destaques deste grupo.'
          : 'Você não receberá mais notificações deste grupo.',
      })
    } catch (err: any) {
      toast({
        title: 'Não foi possível alterar membro',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setLoadingJoin(null)
    }
  }

  // Tópicos em alta inspirados na captura do Reddit (tendências e notícias de estudo/IA/carreira)
  const trendingTopics = [
    { title: 'ChatGPT e Agentes IA nos Estudos', views: '2,4 mil buscas' },
    { title: 'Redação Concursos: Temas mais cotados 2026', views: '1,8 mil buscas' },
    { title: 'Produtividade com Pacote Office & Excel', views: '1,2 mil buscas' },
    { title: 'Técnicas de Foco e Rotina Pomodoro', views: '950 buscas' },
    { title: 'Transição de Carreira para Tecnologia', views: '820 buscas' },
  ]

  const displayPlaceholder =
    placeholder || (currentSubreddit ? `Buscar em ${currentSubreddit}` : 'Buscar na Comunidade')

  return (
    <div ref={containerRef} className={`relative flex-1 max-w-2xl ${className}`}>
      {/* Input estilo cápsula do Reddit */}
      <div
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${
          isOpen
            ? 'bg-background border-primary/40 shadow-lg ring-2 ring-primary/10'
            : 'bg-muted/50 hover:bg-muted border-border/60 hover:border-border'
        }`}
      >
        <Search className="w-4 h-4 text-muted-foreground shrink-0" />

        {currentSubreddit && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-background/80 border text-xs font-medium text-foreground shrink-0 shadow-2xs">
            <span>{currentSubreddit}</span>
            <button
              type="button"
              onClick={() => {
                // Ao clicar no X do chip, limpa o filtro e busca em todo o portal
                navigate('/comunidade/feed')
              }}
              className="text-muted-foreground hover:text-foreground"
              title="Buscar em todas as comunidades"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        )}

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={displayPlaceholder}
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden"
        />

        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="p-1 rounded-full text-muted-foreground hover:text-foreground"
            title="Limpar busca"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown com Recentes, Em alta e Comunidades em alta */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-popover text-popover-foreground border border-border rounded-2xl shadow-2xl overflow-hidden max-h-[80vh] overflow-y-auto animate-in fade-in-50 slide-in-from-top-2 duration-150">
          {/* Botão Perguntar (Assistente IA do Reddit / MudarCurso) */}
          <div className="p-2 border-b border-border/60 bg-muted/20">
            <button
              type="button"
              onClick={handleAsk}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-muted transition-colors group"
            >
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="text-left">
                  <span className="font-semibold text-foreground">Perguntar à Donna IA</span>
                  <span className="text-muted-foreground ml-1.5 hidden sm:inline">
                    {query.trim()
                      ? `"${query.trim()}"`
                      : 'Tire dúvidas sobre os cursos ou comunidade'}
                  </span>
                </div>
              </div>
              <Send className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          </div>

          {/* Seção: Recentes (se houver) */}
          {recentSearches.length > 0 && (
            <div className="py-2">
              <div className="px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Recentes
              </div>
              <div className="divide-y divide-border/20">
                {recentSearches.map((item) => (
                  <div
                    key={item}
                    onClick={() => handleSelectSearch(item)}
                    className="flex items-center justify-between px-4 py-2 hover:bg-muted/60 cursor-pointer text-sm text-foreground transition-colors group"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <Search className="w-4 h-4 text-muted-foreground group-hover:text-foreground shrink-0" />
                      <span className="truncate">{item}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => removeSearch(e, item)}
                      className="p-1 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-background transition-colors shrink-0"
                      title="Remover das recentes"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seção: Em alta */}
          <div className="py-2 border-t border-border/40">
            <div className="px-4 py-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              <span>Em alta</span>
            </div>
            <div className="divide-y divide-border/20">
              {trendingTopics.map((item) => (
                <div
                  key={item.title}
                  onClick={() => handleSelectSearch(item.title)}
                  className="flex items-center justify-between px-4 py-2 hover:bg-muted/60 cursor-pointer text-sm text-foreground transition-colors group"
                >
                  <div className="flex items-center gap-3 truncate">
                    <TrendingUp className="w-4 h-4 text-primary shrink-0" />
                    <span className="truncate font-medium">{item.title}</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground shrink-0 ml-2">
                    {item.views}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Seção: Comunidades em alta */}
          <div className="py-2 border-t border-border/40 bg-muted/10">
            <div className="px-4 py-1 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Comunidades em alta
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  navigate('/comunidade/explorar')
                }}
                className="text-[11px] text-primary hover:underline font-medium inline-flex items-center gap-0.5"
              >
                Ver todas <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="divide-y divide-border/20 mt-1">
              {trendingCommunities.map((comm) => {
                const isJoined = Boolean(joinedMap[comm.id])
                return (
                  <div
                    key={comm.id}
                    onClick={() => {
                      setIsOpen(false)
                      navigate(`/comunidade/feed?comunidade=${comm.slug}`)
                    }}
                    className="flex items-center justify-between px-4 py-2.5 hover:bg-muted/60 cursor-pointer text-sm transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-xs"
                        style={{ backgroundColor: comm.theme_color || '#8b5cf6' }}
                      >
                        {comm.icon || 'MC'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-foreground truncate">
                            {comm.display_name || `r/${comm.slug}`}
                          </span>
                          {comm.is_official && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-teal-500/15 text-teal-600 dark:text-teal-400 font-medium shrink-0">
                              Oficial
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {comm.description ||
                            `${comm.members_count || 1} membros ativos nesta semana`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={loadingJoin === comm.id}
                      onClick={(e) => handleToggleJoin(e, comm)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                        isJoined
                          ? 'bg-muted text-foreground border border-border hover:bg-destructive/10 hover:text-destructive'
                          : 'bg-primary text-primary-foreground hover:bg-primary/90'
                      }`}
                    >
                      {loadingJoin === comm.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : isJoined ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Membro
                        </span>
                      ) : (
                        'Unir-se'
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
