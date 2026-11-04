import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  X,
  TrendingUp,
  Clock,
  Sparkles,
  Flame,
  ArrowRight,
  Send,
  Loader2,
  FileText,
  User,
  Hash,
  Brain,
  Check,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  listCommunities,
  toggleJoinCommunity,
  getCommunityAvatarUrl,
  searchPosts,
} from '@/services/community'
import type { CommunityRecord, PostRecord } from '@/types/community'
import {
  interpretNaturalLanguageQuery,
  type FeedAiInterpretation,
} from '@/services/feedAiSearchService'

interface RedditSearchDropdownProps {
  currentSubreddit?: string
  placeholder?: string
  value?: string
  onSearchSubmit?: (query: string) => void
  onAskAi?: (prompt: string) => void
  onSelectPost?: (post: PostRecord) => void
  availablePosts?: PostRecord[]
  className?: string
  isAdminMaster?: boolean
  onAiInterpretationChange?: (interpretation: FeedAiInterpretation | null) => void
}

const STORAGE_KEY_RECENT_SEARCHES = 'mc_recent_searches_v2'

export const RedditSearchDropdown: React.FC<RedditSearchDropdownProps> = ({
  currentSubreddit,
  placeholder,
  value,
  onSearchSubmit,
  onAskAi,
  onSelectPost,
  availablePosts = [],
  className = '',
  isAdminMaster = false,
  onAiInterpretationChange,
}) => {
  const navigate = useNavigate()
  const { toast } = useToast()
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState(value || '')
  const [isOpen, setIsOpen] = useState(false)
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [trendingCommunities, setTrendingCommunities] = useState<CommunityRecord[]>([])
  const [joinedMap, setJoinedMap] = useState<Record<string, boolean>>({})
  const [loadingJoin, setLoadingJoin] = useState<string | null>(null)

  // Posts encontrados via busca em tempo real com debounce
  const [postResults, setPostResults] = useState<PostRecord[]>([])
  const [searchingPosts, setSearchingPosts] = useState(false)

  // Navegação por teclado entre sugestões de temas
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState<number>(-1)

  // Estado da Busca com IA Semântica (Exclusivo para admin_master)
  const [aiModeActive, setAiModeActive] = useState(false)
  const [analyzingAi, setAnalyzingAi] = useState(false)
  const [currentAiInterpretation, setCurrentAiInterpretation] =
    useState<FeedAiInterpretation | null>(null)

  // Sincroniza query se prop externa mudar
  useEffect(() => {
    if (value !== undefined && value !== query) {
      setQuery(value)
    }
  }, [value])

  // Derivar sugestões de temas a partir dos títulos e trilhas dos posts reais (mínimo 2 letras, até 6)
  const topicSuggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed || trimmed.length < 2) return []

    const candidates = new Set<string>()

    availablePosts.forEach((p) => {
      if (p.certificate_track?.trim()) {
        const track = p.certificate_track.trim()
        if (track.toLowerCase().includes(trimmed)) {
          candidates.add(track)
        }
      }

      if (p.title?.trim()) {
        const title = p.title.trim()
        if (title.toLowerCase().includes(trimmed)) {
          candidates.add(title)
        }
      }

      // Procura hashtags no texto
      const text = `${p.title || ''} ${p.content || ''}`
      const hashMatches = text.match(/#([\wÀ-ÿ_-]{2,25})/g)
      if (hashMatches) {
        hashMatches.forEach((h) => {
          const clean = h.replace('#', '')
          if (clean.toLowerCase().includes(trimmed)) {
            candidates.add(clean)
          }
        })
      }
    })

    return Array.from(candidates).slice(0, 6)
  }, [query, availablePosts])

  // Reset do índice ao mudar sugestões
  useEffect(() => {
    setSelectedSuggestionIndex(-1)
  }, [topicSuggestions])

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

  // Debounce de 300ms para busca de posts reais
  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed || trimmed.length < 2) {
      setPostResults([])
      setSearchingPosts(false)
      return
    }

    setSearchingPosts(true)
    const timer = setTimeout(() => {
      searchPosts(trimmed, 6)
        .then((items) => {
          setPostResults(items)
        })
        .catch((err) => {
          console.warn('Erro ao buscar posts:', err)
          setPostResults([])
        })
        .finally(() => {
          setSearchingPosts(false)
        })
    }, 300)

    return () => clearTimeout(timer)
  }, [query])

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

  const handleSelectPostItem = (post: PostRecord) => {
    saveSearch(post.title || post.content.slice(0, 40))
    setIsOpen(false)
    if (onSelectPost) {
      onSelectPost(post)
    } else {
      navigate(`/comunidade/feed?post=${post.id}&busca=${encodeURIComponent(post.title || '')}`)
    }
  }

  const handleTriggerAiSearch = async (overrideQuery?: string) => {
    const textToSearch = (overrideQuery ?? query).trim()
    if (!textToSearch) {
      toast.info(
        'Digite uma consulta para interpretar com IA (ex: "posts recentes sobre tráfego com alto engajamento").',
      )
      return
    }

    setAnalyzingAi(true)
    try {
      const interpretation = await interpretNaturalLanguageQuery(textToSearch)
      setCurrentAiInterpretation(interpretation)
      setAiModeActive(true)
      onAiInterpretationChange?.(interpretation)
      toast.success('Busca semântica com IA interpretada com sucesso!')
      setIsOpen(false)
    } catch (err: unknown) {
      console.warn('Falha na interpretação de IA:', err)
      toast.error('Não foi possível interpretar via IA. Mantendo busca convencional.')
      if (onSearchSubmit) onSearchSubmit(textToSearch)
    } finally {
      setAnalyzingAi(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (topicSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedSuggestionIndex((prev) => (prev < topicSuggestions.length - 1 ? prev + 1 : 0))
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedSuggestionIndex((prev) => (prev > 0 ? prev - 1 : topicSuggestions.length - 1))
        return
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault()
      if (isAdminMaster && aiModeActive && query.trim()) {
        handleTriggerAiSearch(query)
      } else if (selectedSuggestionIndex >= 0 && topicSuggestions[selectedSuggestionIndex]) {
        handleSelectSearch(topicSuggestions[selectedSuggestionIndex])
      } else if (query.trim()) {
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

  const cleanSubredditLabel = currentSubreddit
    ? currentSubreddit
        .replace(/^[r@]\//, '')
        .replace(/^r\//, '')
        .replace(/^@/, '')
    : null
  const displayPlaceholder =
    placeholder ||
    (cleanSubredditLabel ? `Buscar em ${cleanSubredditLabel}` : 'Buscar na comunidade...')
  const hasTypedQuery = query.trim().length >= 2

  return (
    <div ref={containerRef} className={`relative flex-1 max-w-2xl ${className}`}>
      {/* Input de busca da comunidade */}
      <div
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${
          isOpen
            ? 'bg-background border-primary/40 shadow-lg ring-2 ring-primary/10'
            : 'bg-muted/50 hover:bg-muted border-border/60 hover:border-border'
        }`}
      >
        <Search className="w-4 h-4 text-muted-foreground shrink-0" />

        {cleanSubredditLabel && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-background/80 border text-xs font-medium text-foreground shrink-0 shadow-2xs">
            <span>{cleanSubredditLabel}</span>
            <button
              type="button"
              onClick={() => {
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
          placeholder={
            aiModeActive
              ? 'Busca semântica por IA ativa: digite em linguagem natural...'
              : displayPlaceholder
          }
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden"
        />

        {searchingPosts && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}

        {/* Botão de Busca IA Avançada — Estritamente restrito a admin_master */}
        {isAdminMaster && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (aiModeActive && !query.trim()) {
                setAiModeActive(false)
                setCurrentAiInterpretation(null)
                onAiInterpretationChange?.(null)
                toast.info('Modo IA desativado')
              } else {
                handleTriggerAiSearch()
              }
            }}
            disabled={analyzingAi}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all shrink-0 shadow-2xs ${
              aiModeActive
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-violet-500/20'
                : 'bg-violet-100 hover:bg-violet-200 text-violet-800 dark:bg-violet-950/60 dark:hover:bg-violet-900 dark:text-violet-300 border border-violet-300 dark:border-violet-700'
            }`}
            title="Busca com IA avançada (exclusivo admin_master)"
          >
            {analyzingAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">IA</span>
          </button>
        )}

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setPostResults([])
              if (onSearchSubmit) onSearchSubmit('')
            }}
            className="p-1 rounded-full text-muted-foreground hover:text-foreground"
            title="Limpar busca"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Bloco de Chips da Interpretação de IA (quando ativo para admin_master) */}
      {isAdminMaster && currentAiInterpretation && (
        <div className="mt-2 p-2.5 bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/60 rounded-xl space-y-1.5 animate-in fade-in-50">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-bold text-violet-800 dark:text-violet-300">
              <Brain className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
              IA entendeu: {currentAiInterpretation.explanation}
            </span>
            <button
              type="button"
              onClick={() => {
                setCurrentAiInterpretation(null)
                setAiModeActive(false)
                onAiInterpretationChange?.(null)
                toast.info('Filtro semântico de IA removido')
              }}
              className="text-[11px] text-muted-foreground hover:text-foreground underline"
            >
              Remover IA
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {currentAiInterpretation.chips.map((chip, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-200/80 dark:bg-violet-900/60 text-violet-900 dark:text-violet-200 text-xs font-semibold"
              >
                <Check className="w-3 h-3 text-violet-700 dark:text-violet-300" />
                <span>{chip}</span>
                <button
                  type="button"
                  onClick={() => {
                    const newChips = currentAiInterpretation.chips.filter((_, i) => i !== idx)
                    const updated = { ...currentAiInterpretation, chips: newChips }
                    setCurrentAiInterpretation(updated)
                    onAiInterpretationChange?.(updated)
                  }}
                  className="hover:text-red-500 ml-0.5"
                  title="Remover este critério"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Dropdown com Sugestões de Temas, Posts, Recentes e Em Alta */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-popover text-popover-foreground border border-border rounded-2xl shadow-2xl overflow-hidden max-h-[80vh] overflow-y-auto animate-in fade-in-50 slide-in-from-top-2 duration-150">
          {/* Botão Perguntar à Assistente IA */}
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

          {/* ================= FRENTE 1(c): SUGESTÕES DE TEMAS AO DIGITAR (2+ letras, até 6) ================= */}
          {hasTypedQuery && topicSuggestions.length > 0 && (
            <div className="py-2 bg-violet-50/50 dark:bg-violet-950/20 border-b border-border/40">
              <div className="px-4 py-1 text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5" />
                <span>Sugestões de temas (use ↑ ↓ e Enter)</span>
              </div>
              <div className="divide-y divide-border/10 mt-1">
                {topicSuggestions.map((suggestion, idx) => {
                  const isHighlighted = idx === selectedSuggestionIndex
                  return (
                    <div
                      key={suggestion}
                      onClick={() => handleSelectSearch(suggestion)}
                      className={`flex items-center justify-between px-4 py-2 cursor-pointer text-xs font-bold transition-colors ${
                        isHighlighted
                          ? 'bg-violet-600 text-white'
                          : 'text-foreground hover:bg-violet-100/70 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Hash
                          className={`w-3.5 h-3.5 ${isHighlighted ? 'text-white' : 'text-violet-600 dark:text-violet-400'}`}
                        />
                        <span className="truncate">{suggestion}</span>
                      </div>
                      <span
                        className={`text-[10px] uppercase font-black ${isHighlighted ? 'text-violet-200' : 'text-muted-foreground'}`}
                      >
                        Filtrar tema
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ================= RESULTADOS DE POSTS DO FEED (quando há busca ativa) ================= */}
          {hasTypedQuery && (
            <div className="py-2 bg-background border-b border-border/40">
              <div className="px-4 py-1.5 flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Publicações correspondentes
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectSearch(query)}
                  className="text-[11px] text-muted-foreground hover:text-primary font-bold"
                >
                  Filtrar feed por &quot;{query}&quot;
                </button>
              </div>

              {searchingPosts && postResults.length === 0 ? (
                <div className="px-4 py-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  <span>Buscando publicações no feed...</span>
                </div>
              ) : postResults.length > 0 ? (
                <div className="divide-y divide-border/20">
                  {postResults.map((post) => {
                    const authorName =
                      post.expand?.author?.name ||
                      post.expand?.author?.username ||
                      'Colega de estudo'
                    return (
                      <div
                        key={post.id}
                        onClick={() => handleSelectPostItem(post)}
                        className="px-4 py-2.5 hover:bg-muted/60 cursor-pointer text-sm transition-colors group flex items-start gap-2.5"
                      >
                        <div className="p-1.5 rounded-lg bg-primary/10 text-primary mt-0.5 shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-foreground text-xs line-clamp-1 group-hover:text-primary transition-colors">
                            {post.title || post.content.slice(0, 70)}
                          </div>
                          <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                            {post.content}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground font-medium">
                            <span className="flex items-center gap-1">
                              <User className="w-2.5 h-2.5" />
                              {authorName}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {new Date(post.created).toLocaleDateString('pt-BR')}
                            </span>
                            {post.likes_count > 0 && (
                              <>
                                <span>•</span>
                                <span>{post.likes_count} curtidas</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="px-4 py-4 text-center text-xs text-muted-foreground">
                  Nenhuma publicação encontrada para &quot;{query}&quot;. Pressione Enter para
                  buscar no feed.
                </div>
              )}
            </div>
          )}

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
              {[
                { title: 'Inteligência Artificial e Produtividade', views: '2,4 mil buscas' },
                { title: 'Redação Concursos: Temas mais cotados 2026', views: '1,8 mil buscas' },
                { title: 'Produtividade com Pacote Office & Excel', views: '1,2 mil buscas' },
                { title: 'Técnicas de Foco e Rotina Pomodoro', views: '950 buscas' },
              ].map((item) => (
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
        </div>
      )}
    </div>
  )
}
export default RedditSearchDropdown
