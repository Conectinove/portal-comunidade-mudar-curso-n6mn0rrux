import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BarChart3,
  Bookmark,
  Flame,
  GraduationCap,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  List,
  LoaderCircle,
  MessageCircleDashed,
  MessageSquareText,
  Pin,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { FeedEventsSection } from '@/components/feed/FeedEventsSection'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AdminPostsManagerModal } from '@/components/community/AdminPostsManagerModal'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { CARD_BASE, SECTION_TITLE } from '@/lib/designTokens'
import { cn } from '@/lib/utils'

import { FeedContentTypeFilter } from '@/components/feed/FeedContentTypeFilter'
import { FeedPresetBar } from '@/components/feed/FeedPresetBar'
import { postMatchesContentTypes } from '@/lib/postContentTypes'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { RedditAdminComposerModal } from '@/components/community/RedditAdminComposerModal'
import { EditPostModal } from '@/components/community/EditPostModal'
import { CreateCommunityModal } from '@/components/community/CreateCommunityModal'
import { RedditCreatePostModal } from '@/components/community/RedditCreatePostModal'
import { EditCommunityModal } from '@/components/community/EditCommunityModal'
import { RedditCommunityHeader } from '@/components/community/RedditCommunityHeader'

import { RedditCommunitySidebar } from '@/components/community/RedditCommunitySidebar'
import { RedditModerationQueueModal } from '@/components/community/RedditModerationQueueModal'
import { RedditNavSidebar } from '@/components/community/RedditNavSidebar'
import { RedditTrendingTopics } from '@/components/community/RedditTrendingTopics'
import { FeedNewsSection } from '@/components/community/FeedNewsSection'
import { FeedCentralSection } from '@/components/feed/FeedCentralSection'
import { FeedPaginasImportadasSection } from '@/components/feed/FeedPaginasImportadasSection'
import { RedditPostCard } from '@/components/community/RedditPostCard'
import { RedditRecentPostsSidebar } from '@/components/community/RedditRecentPostsSidebar'
import { RedditSearchDropdown } from '@/components/community/RedditSearchDropdown'
import {
  translateInterpretationToFilters,
  type FeedAiInterpretation,
} from '@/services/feedAiSearchService'
import { AccountDrawerModal } from '@/components/community/AccountDrawerModal'
import { AvatarBuilderModal } from '@/components/community/AvatarBuilderModal'
import { FeedPortfolioCard } from '@/components/community/FeedPortfolioCard'
import { useAuth } from '@/contexts/AuthContext'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useRealtime } from '@/hooks/use-realtime'
import { getUserPermissions } from '@/lib/roles'
import {
  createPost,
  getAppSetting,
  getCommunityBySlug,
  listCommunities,
  listPendingComments,
  listPendingPosts,
  listPosts,
  listSavedPosts,
  listUserPostStates,
  listWeeklyHighlights,
  savePost,
  searchPosts,
  unsavePost,
} from '@/services/community'
import { RedditAdvancedFilters } from '@/components/community/RedditAdvancedFilters'
import { PortalBanners } from '@/components/community/PortalBanners'
import { SavedPostsView } from '@/components/community/SavedPostsView'
import { getPortfolioByUserId, type PortfolioRecord } from '@/services/portfolio'
import type { CommunityRecord, PostRecord, PostSearchFilters } from '@/types/community'

type SortOption = 'melhores' | 'recentes' | 'mais_votados'
type ViewMode = 'card' | 'compact'

export default function Feed() {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isAdmin = perms.isAdminMaster
  const isAdminMaster = perms.isAdminMaster
  const isPremium = perms.isPremium
  const isVisitante = perms.role === 'visitante' || !user

  const [userPortfolio, setUserPortfolio] = useState<PortfolioRecord | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const currentTab = searchParams.get('tab')
  const isNewsTab = currentTab === 'noticias'
  const isSavedTab = currentTab === 'salvos'
  const isPopularTab = currentTab === 'popular'

  const [posts, setPosts] = useState<PostRecord[]>([])
  const [savedPosts, setSavedPosts] = useState<PostRecord[]>([])
  const [loadingSaved, setLoadingSaved] = useState(false)

  // Filtros de busca avançados (o valor da busca vive em searchFilters.query)
  const [activeAiInterpretation, setActiveAiInterpretation] = useState<FeedAiInterpretation | null>(
    null,
  )
  const [searchFilters, setSearchFilters] = useState<PostSearchFilters>({
    query: '',
    period: 'all',
    sort: 'recent',
    mediaOnly: false,
    typeChip: 'all',
    contentTypes: [],
  })
  const [isSearching, setIsSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<PostRecord[]>([])
  const [highlights, setHighlights] = useState<PostRecord[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  usePageMeta({
    title: isNewsTab
      ? 'Notícias de Carreiras & Emprego — Comunidade MudarCurso'
      : 'Comunidade MudarCurso — Feed',
    description: isNewsTab
      ? 'Acompanhe as principais notícias sobre carreiras, mercado de trabalho, concursos e emprego no Brasil geradas por IA.'
      : 'Acompanhe as publicações, séries temáticas práticas, dicas de carreira e novidades dos membros da Comunidade MudarCurso.',
    canonicalUrl: isNewsTab ? '/comunidade/feed?tab=noticias' : '/comunidade/feed',
    keywords:
      'comunidade mudarcurso, notícias brasil, feed educacional, carreiras, mercado de trabalho, emprego, concursos',
    breadcrumbs: [
      { name: 'Início', path: '/' },
      { name: 'Comunidade', path: '/comunidade' },
      {
        name: isNewsTab ? 'Notícias' : 'Feed',
        path: isNewsTab ? '/comunidade/feed?tab=noticias' : '/comunidade/feed',
      },
    ],
  })

  // Comunidade atual (canal oficial ou selecionada)
  const [currentCommunity, setCurrentCommunity] = useState<CommunityRecord | null>(null)

  // Modais
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [redditCreatePostOpen, setRedditCreatePostOpen] = useState(false)
  const [editCommunityOpen, setEditCommunityOpen] = useState(false)
  const [moderationModalOpen, setModerationModalOpen] = useState(false)
  const [adminPostsOpen, setAdminPostsOpen] = useState(false)
  const [editingPost, setEditingPost] = useState<PostRecord | null>(null)
  const [createCommunityModalOpen, setCreateCommunityModalOpen] = useState(false)
  const [guestAuthOpen, setGuestAuthOpen] = useState(false)
  const [guestActionText, setGuestActionText] = useState('participar do Feed')
  const [guestFeature, setGuestFeature] = useState<
    'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral'
  >('geral')

  // Quick Composer no Feed (Inserção rápida de post para Admin Master)
  const [quickTitle, setQuickTitle] = useState('')
  const [quickContent, setQuickContent] = useState('')
  const [quickPin, setQuickPin] = useState(false)
  const [quickSubmitting, setQuickSubmitting] = useState(false)
  const [quickComposerExpanded, setQuickComposerExpanded] = useState(false)
  const [accountDrawerOpen, setAccountDrawerOpen] = useState(false)
  const [avatarBuilderOpen, setAvatarBuilderOpen] = useState(false)

  // Filtros / Visualização Reddit
  const [sortBy, setSortBy] = useState<SortOption>('melhores')
  // Visual slim padrão (estilo Reddit); o usuário pode alternar para cartões
  const [viewMode, setViewMode] = useState<ViewMode>('compact')
  const [isJoined, setIsJoined] = useState(true)
  const [userPostStates, setUserPostStates] = useState<
    Record<string, { saved: boolean; hidden: boolean; following: boolean }>
  >({})

  const sentinel = useRef<HTMLDivElement>(null)

  // Carregar posts, destaques e comunidade atual
  useEffect(() => {
    Promise.all([listPosts(1, 15), listWeeklyHighlights(), listCommunities()])
      .then(([result, highlightItems, comms]) => {
        setPosts(result.items)
        setPage(1)
        setTotalPages(result.totalPages)
        setHighlights(highlightItems)
        if (comms.length > 0) {
          const official = comms.find((c) => c.is_official || c.slug === 'mudarcurso')
          setCurrentCommunity(official || comms[0])
        }
      })
      .catch(() => toast.error('Não foi possível carregar o feed.'))
      .finally(() => setLoading(false))

    // Se for admin, carrega contador total de pendentes (posts + comentários)
    if (isAdmin) {
      Promise.all([listPendingPosts(), listPendingComments()])
        .then(([postsItems, commentsItems]) =>
          setPendingCount(postsItems.length + commentsItems.length),
        )
        .catch(() => {})
    }

    if (user?.id) {
      getPortfolioByUserId(user.id)
        .then((port) => setUserPortfolio(port))
        .catch(() => {})

      // Carregar simultaneamente os estados locais e a lista de salvos do banco
      setLoadingSaved(true)
      Promise.all([
        listUserPostStates(user.id).catch(() => ({})),
        listSavedPosts(1, 100).catch(() => []),
      ])
        .then(([states, saved]) => {
          // Fundir estados com os posts salvos confirmados pelo banco de dados
          const mergedStates = { ...states }
          saved.forEach((item) => {
            if (item.id) {
              mergedStates[item.id] = {
                ...(mergedStates[item.id] || { hidden: false, following: false }),
                saved: true,
              }
            }
          })
          setUserPostStates(mergedStates)
          setSavedPosts(saved)
        })
        .catch(() => {})
        .finally(() => setLoadingSaved(false))
    }
  }, [isAdmin, user?.id])

  // Recarregar posts salvos quando a aba Salvos for selecionada e atualizar userPostStates
  useEffect(() => {
    if (isSavedTab && user?.id) {
      setLoadingSaved(true)
      listSavedPosts(1, 100)
        .then((saved) => {
          setSavedPosts(saved)
          setUserPostStates((prev) => {
            const next = { ...prev }
            saved.forEach((item) => {
              if (item.id) {
                next[item.id] = {
                  ...(next[item.id] || { hidden: false, following: false }),
                  saved: true,
                }
              }
            })
            return next
          })
        })
        .catch(() => {})
        .finally(() => setLoadingSaved(false))
    }
  }, [isSavedTab, user?.id])

  // Abrir modal de criação se URL vier com ?criar=1 e for admin
  useEffect(() => {
    if (searchParams.get('criar') === '1') {
      if (isAdmin) {
        setCreateModalOpen(true)
      } else {
        toast.info('Apenas administradores podem publicar no canal oficial MudarCurso.')
      }
    }
  }, [searchParams, isAdmin])

  // Rolar até post específico via param ?post=ID
  useEffect(() => {
    const targetPostId = searchParams.get('post')
    if (targetPostId && posts.length > 0) {
      setTimeout(() => {
        const el = document.getElementById(`post-${targetPostId}`)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          el.classList.add('ring-2', 'ring-[#7C3AED]')
          setTimeout(() => el.classList.remove('ring-2', 'ring-[#7C3AED]'), 2500)
        }
      }, 300)
    }
  }, [searchParams, posts])

  // Realtime de novos posts publicados
  useRealtime<PostRecord>(
    'posts',
    (event) => {
      if (event.action === 'create') {
        if (event.record.status && event.record.status !== 'publicado') return
        setPosts((current) =>
          current.some((item) => item.id === event.record.id)
            ? current
            : [{ ...event.record, liked: false, comments_count: 0 }, ...current],
        )
      }
      if (event.action === 'update') {
        setPosts((current) =>
          current.map((item) =>
            item.id === event.record.id
              ? {
                  ...item,
                  ...event.record,
                  expand: item.expand,
                  liked: item.liked,
                  comments_count: item.comments_count,
                }
              : item,
          ),
        )
      }
      if (event.action === 'delete') {
        setPosts((current) => current.filter((item) => item.id !== event.record.id))
      }
    },
    true,
  )

  // Lista de autores disponíveis inferida dos posts carregados para o dropdown de filtros
  const availableAuthors = useMemo(() => {
    const map = new Map<string, string>()
    posts.forEach((p) => {
      const author = p.expand?.author
      if (author && author.id) {
        const name = author.name || author.username || 'Membro'
        if (!map.has(author.id)) {
          map.set(author.id, name)
        }
      }
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [posts])

  // Tags/séries disponíveis inferidas do campo keywords dos posts carregados
  const availableTags = useMemo(() => {
    const set = new Set<string>()
    posts.forEach((p) => {
      const raw = (p as unknown as { keywords?: string }).keywords
      if (!raw) {
        return
      }
      raw
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && t.length <= 40)
        .forEach((t) => set.add(t))
    })
    return Array.from(set)
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .slice(0, 30)
  }, [posts])

  // Checagem se há filtros ativos
  const hasActiveFilters = Boolean(
    (searchFilters.query && searchFilters.query.trim()) ||
    (searchFilters.period && searchFilters.period !== 'all') ||
    searchFilters.customDateStart ||
    searchFilters.customDateEnd ||
    searchFilters.authorId ||
    (searchFilters.tag && searchFilters.tag.trim()) ||
    (searchFilters.sort && searchFilters.sort !== 'recent') ||
    searchFilters.mediaOnly ||
    searchFilters.hasInteractions ||
    (searchFilters.typeChip && searchFilters.typeChip !== 'all') ||
    (searchFilters.contentTypes && searchFilters.contentTypes.length > 0) ||
    (searchFilters.aiFilter && searchFilters.aiFilter !== 'all') ||
    Boolean(searchFilters.aiTopic && searchFilters.aiTopic.trim()),
  )

  // Termos da busca ativa para destaque (highlight amarelo) nos cards
  const searchHighlightTerms = useMemo(() => {
    if (!hasActiveFilters) return undefined
    const terms: string[] = []
    const q = (searchFilters.query || '').trim()
    if (q) terms.push(q, ...q.split(/\s+/))
    if (searchFilters.tag && searchFilters.tag.trim()) terms.push(searchFilters.tag.trim())
    return Array.from(new Set(terms.filter((t) => t.length >= 2)))
  }, [hasActiveFilters, searchFilters.query, searchFilters.tag])

  const activeTypeChip =
    searchFilters.typeChip && searchFilters.typeChip !== 'all' ? searchFilters.typeChip : null

  // Busca e filtragem avançada via searchPosts com debounce de 300ms
  useEffect(() => {
    if (!hasActiveFilters) {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    const timer = setTimeout(() => {
      searchPosts(searchFilters, 30)
        .then((items) => {
          setSearchResults(items)
        })
        .catch((err) => {
          console.error('Erro ao buscar posts com filtros avançados:', err)
          toast.error('Não foi possível aplicar os filtros.')
        })
        .finally(() => {
          setIsSearching(false)
        })
    }, 300)

    return () => clearTimeout(timer)
  }, [searchFilters, hasActiveFilters])

  // Infinite Scroll
  useEffect(() => {
    // Não paginar infinitamente se estiver filtrando/buscando
    if (hasActiveFilters) return

    const node = sentinel.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loadingMore || page >= totalPages) return
        setLoadingMore(true)
        listPosts(page + 1, 15)
          .then((result) => {
            setPosts((current) => [
              ...current,
              ...result.items.filter((post) => !current.some((item) => item.id === post.id)),
            ])
            setPage(result.page)
            setTotalPages(result.totalPages)
          })
          .catch(() => toast.error('Não foi possível carregar mais publicações.'))
          .finally(() => setLoadingMore(false))
      },
      { rootMargin: '300px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [loadingMore, page, totalPages, hasActiveFilters])

  // Handler para remover post dos salvos com remoção reativa
  const handleUnsavePost = async (postId: string) => {
    // Remoção otimista da lista de salvos
    setSavedPosts((current) => current.filter((p) => p.id !== postId))
    // Atualiza o estado do post no cache local
    setUserPostStates((prev) => ({
      ...prev,
      [postId]: {
        saved: false,
        hidden: prev[postId]?.hidden || false,
        following: prev[postId]?.following || false,
      },
    }))
    try {
      await unsavePost(postId)
      toast.success('Post removido dos seus salvos.')
    } catch (err) {
      console.error('Erro ao remover post dos salvos:', err)
      // Em caso de falha, recarrega
      if (user?.id) {
        listSavedPosts(1, 50)
          .then((saved) => setSavedPosts(saved))
          .catch(() => {})
      }
      toast.error('Não foi possível remover dos salvos.')
    }
  }

  // Handler para sincronizar alternância de salvar/remover vinda do RedditPostCard
  const handleSaveToggleFromCard = useCallback(
    (postId: string, saved: boolean) => {
      setUserPostStates((prev) => ({
        ...prev,
        [postId]: {
          saved,
          hidden: prev[postId]?.hidden || false,
          following: prev[postId]?.following || false,
        },
      }))

      if (saved) {
        // Adicionar à lista de salvos se o post existir em posts ou searchResults
        setPosts((allPosts) => {
          const found = allPosts.find((p) => p.id === postId)
          if (found) {
            setSavedPosts((current) =>
              current.some((p) => p.id === postId) ? current : [found, ...current],
            )
          } else if (user?.id) {
            listSavedPosts(1, 100)
              .then((items) => setSavedPosts(items))
              .catch(() => {})
          }
          return allPosts
        })
      } else {
        setSavedPosts((current) => current.filter((p) => p.id !== postId))
      }
    },
    [user?.id],
  )

  const updatePost = useCallback((post: PostRecord) => {
    setPosts((current) => current.map((item) => (item.id === post.id ? post : item)))
    setSearchResults((current) => current.map((item) => (item.id === post.id ? post : item)))
    setSavedPosts((current) => current.map((item) => (item.id === post.id ? post : item)))
  }, [])

  const removePost = useCallback((postId: string) => {
    setPosts((current) => current.filter((item) => item.id !== postId))
    setSearchResults((current) => current.filter((item) => item.id !== postId))
    setSavedPosts((current) => current.filter((item) => item.id !== postId))
  }, [])

  const handleQuickCreatePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickTitle.trim() && !quickContent.trim()) {
      toast.error('Informe pelo menos o título ou o texto do post.')
      return
    }

    setQuickSubmitting(true)
    try {
      const fullContent = quickContent.trim() || quickTitle.trim()
      const postTitle = quickTitle.trim() || undefined
      const randomSuffix = Math.random().toString(36).substring(2, 7)
      const baseSlug = (postTitle || fullContent.slice(0, 40))
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
      const finalSlug = `${baseSlug || 'post'}-${randomSuffix}`

      const newPost = await createPost(fullContent, undefined, false, {
        title: postTitle,
        slug: finalSlug,
        pin_to_top: quickPin,
        layout: 'editorial',
      })

      const enriched: PostRecord = {
        ...newPost,
        expand: { author: user || undefined },
        liked: false,
        comments_count: 0,
      }

      setPosts((current) => [enriched, ...current])
      setQuickTitle('')
      setQuickContent('')
      setQuickPin(false)
      setQuickComposerExpanded(false)
      toast.success(
        quickPin
          ? 'Publicação fixada no topo do Feed com sucesso! 📌'
          : 'Publicação criada no Feed com sucesso! ✨',
      )
    } catch (err: any) {
      console.error('Erro ao criar post rápido:', err)
      toast.error(err?.message || 'Não foi possível publicar no feed.')
    } finally {
      setQuickSubmitting(false)
    }
  }

  const handleInterceptGuestAction = (
    actionText: string,
    feature: 'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral' = 'geral',
  ): boolean => {
    if (isVisitante) {
      setGuestActionText(actionText)
      setGuestFeature(feature)
      setGuestAuthOpen(true)
      return true
    }
    return false
  }

  const handleOpenCreateCommunity = () => {
    if (isVisitante) {
      handleInterceptGuestAction('criar sua própria comunidade', 'comunidade')
      return
    }
    setCreateCommunityModalOpen(true)
  }

  // Filtragem de posts ocultados pelo usuário + Ordenação tipo Reddit
  const sortedPosts = useMemo(() => {
    // Se houver busca/filtros ativos, usa os resultados da busca avançada
    const baseSource = hasActiveFilters ? searchResults : posts

    // Se o usuário ocultou o post, não exibe no feed principal dele (a menos que seja admin)
    let visiblePosts = baseSource.filter((p) => {
      const state = userPostStates[p.id]
      return !state?.hidden
    })

    // Filtro especial Para Você (IA): prioriza posts com relevância/engajamento ou palavras-chave de estudo
    if (searchFilters.aiFilter === 'for_you') {
      const userInterests = ['curso', 'carreira', 'estudo', 'ia', 'marketing', 'tecnologia', 'aula']
      visiblePosts = [...visiblePosts].sort((a, b) => {
        const textA = `${a.title || ''} ${a.content || ''} ${a.keywords || ''}`.toLowerCase()
        const textB = `${b.title || ''} ${b.content || ''} ${b.keywords || ''}`.toLowerCase()
        const scoreA =
          userInterests.reduce((acc, term) => acc + (textA.includes(term) ? 2 : 0), 0) +
          (a.likes_count || 0)
        const scoreB =
          userInterests.reduce((acc, term) => acc + (textB.includes(term) ? 2 : 0), 0) +
          (b.likes_count || 0)
        return scoreB - scoreA
      })
    }

    const list = [...visiblePosts]
    const pinOf = (p: PostRecord) => (typeof p.pin_order === 'number' ? p.pin_order : 0)
    if (sortBy === 'melhores') {
      list.sort((a, b) => {
        if (Boolean(a.pin_to_top) !== Boolean(b.pin_to_top))
          return Number(Boolean(b.pin_to_top)) - Number(Boolean(a.pin_to_top))
        // Entre fixados, mantém a ordem definida pelo admin (pin_order)
        if (pinOf(a) !== pinOf(b)) return pinOf(b) - pinOf(a)
        // Melhores: combinação ponderada de likes e comentários
        const scoreA = (a.likes_count || 0) * 2 + (a.comments_count || 0)
        const scoreB = (b.likes_count || 0) * 2 + (b.comments_count || 0)
        return scoreB - scoreA
      })
    } else if (sortBy === 'mais_votados') {
      list.sort((a, b) => {
        if (Boolean(a.pin_to_top) !== Boolean(b.pin_to_top))
          return Number(Boolean(b.pin_to_top)) - Number(Boolean(a.pin_to_top))
        // Entre fixados, mantém a ordem definida pelo admin (pin_order)
        if (pinOf(a) !== pinOf(b)) return pinOf(b) - pinOf(a)
        return (b.likes_count || 0) - (a.likes_count || 0)
      })
    } else {
      // Mais novos / recentes
      list.sort((a, b) => {
        if (Boolean(a.pin_to_top) !== Boolean(b.pin_to_top))
          return Number(Boolean(b.pin_to_top)) - Number(Boolean(a.pin_to_top))
        // Entre fixados, mantém a ordem definida pelo admin (pin_order)
        if (pinOf(a) !== pinOf(b)) return pinOf(b) - pinOf(a)
        return new Date(b.created).getTime() - new Date(a.created).getTime()
      })
    }

    // Filtro de TIPO DE CONTEÚDO (multi-seleção) aplicado no cliente — usa os
    // mesmos critérios derivados dos campos reais do post em postContentTypes
    const selectedContentTypes = searchFilters.contentTypes || []
    if (selectedContentTypes.length > 0) {
      visiblePosts = visiblePosts.filter((p) => postMatchesContentTypes(p, selectedContentTypes))
    }

    return visiblePosts
  }, [
    posts,
    searchResults,
    hasActiveFilters,
    sortBy,
    userPostStates,
    searchFilters.aiFilter,
    searchFilters.contentTypes,
  ])

  return (
    <div className="mx-auto max-w-[1400px] w-full min-w-0 px-2 sm:px-4 py-3 sm:py-5 pb-[max(6rem,env(safe-area-inset-bottom))] sm:pb-8">
      {/* Botão flutuante de criar publicação (mobile) — sempre acessível acima da barra inferior */}
      <button
        type="button"
        onClick={() => {
          if (isVisitante) {
            handleInterceptGuestAction('criar uma publicação', 'publicar')
          } else if (isAdmin) {
            setCreateModalOpen(true)
          } else {
            setRedditCreatePostOpen(true)
          }
        }}
        aria-label="Criar publicação"
        title="Criar publicação"
        className="fixed right-4 bottom-20 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white shadow-lg shadow-violet-600/30 transition-transform active:scale-95 sm:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>
      {/* Layout com 3 Colunas: Sidebar Esquerda | Feed Central | Sidebar Direita */}
      <div className="flex gap-6 lg:gap-4 items-start">
        {/* 1. Sidebar Esquerda de Navegação Estilo Reddit (Desktop >= 1024px) */}
        <aside className="hidden lg:block shrink-0 sticky top-20">
          <RedditNavSidebar
            isAdmin={isAdmin}
            isPremium={isPremium}
            isGuest={isVisitante}
            userPortfolioUsername={userPortfolio?.username}
            onOpenCreatePost={() => {
              if (isVisitante) {
                handleInterceptGuestAction('criar uma publicação', 'publicar')
              } else if (isAdmin) {
                setCreateModalOpen(true)
              } else {
                setRedditCreatePostOpen(true)
              }
            }}
            onOpenModeration={() => setModerationModalOpen(true)}
            onActionAttempt={(act, feat) => handleInterceptGuestAction(act, feat)}
            onOpenCreateCommunity={handleOpenCreateCommunity}
            onOpenAdminPosts={isAdmin ? () => setAdminPostsOpen(true) : undefined}
            onOpenAccountMenu={() => setAccountDrawerOpen(true)}
            onOpenAvatarBuilder={() => setAvatarBuilderOpen(true)}
            savedCount={savedPosts.length}
            user={user}
          />
        </aside>

        {/* 2. Conteúdo Central: Header da Comunidade + Feed de Posts */}
        <main className="flex-1 min-w-0 space-y-4">
          {/* Barra de Busca estilo Reddit com Dropdown de Recentes & Em Alta */}
          <div className="pb-1 space-y-2">
            <RedditSearchDropdown
              placeholder="Buscar na comunidade..."
              value={searchFilters.query}
              availablePosts={posts}
              isAdminMaster={isAdminMaster}
              onAiInterpretationChange={(interp) => {
                setActiveAiInterpretation(interp)
                if (interp) {
                  setSearchFilters((prev) => translateInterpretationToFilters(interp, prev))
                  if (interp.sortBy === 'top' || interp.sortBy === 'trending') {
                    setSortBy('mais_votados')
                  }
                }
              }}
              onSearchSubmit={(query) => {
                setSearchFilters((prev) => ({ ...prev, query }))
                if (query.trim()) {
                  toast.info(`Buscando por "${query}"`)
                }
              }}
              onSelectPost={(p) => {
                const el = document.getElementById(`post-${p.id}`)
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  el.classList.add('ring-2', 'ring-[#7C3AED]')
                  setTimeout(() => el.classList.remove('ring-2', 'ring-[#7C3AED]'), 2500)
                }
              }}
            />

            {/* Chip ativo visível de busca quando o usuário seleciona um tema ou digita */}
            {searchFilters.query?.trim() && (
              <div className="flex items-center gap-2 pt-0.5">
                <span className="text-xs text-muted-foreground font-semibold">
                  Tema / busca ativa:
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300 border border-violet-200 dark:border-violet-800 text-xs font-bold shadow-2xs">
                  <span>#{searchFilters.query}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchFilters((prev) => ({ ...prev, query: '' }))
                      toast.info('Filtro de busca limpo')
                    }}
                    className="flex h-8 w-8 sm:h-6 sm:w-6 items-center justify-center rounded-full hover:bg-violet-200 dark:hover:bg-violet-900 transition-colors"
                    title="Limpar filtro"
                    aria-label="Limpar filtro de busca"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              </div>
            )}
          </div>

          {/* Navegação Horizontal em Chips no Tablet / Mobile (< 1024px) */}
          <div className="flex lg:hidden w-full min-w-0 items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.delete('tab')
                setSearchParams(nextParams)
                setSortBy('melhores')
              }}
              className={`min-h-[44px] px-4 py-2 rounded-full shrink-0 transition ${
                !isNewsTab && !isSavedTab && sortBy === 'melhores'
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white shadow-xs'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              Feed principal
            </button>
            <button
              type="button"
              onClick={() => {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.set('tab', 'popular')
                setSearchParams(nextParams)
                setSortBy('mais_votados')
              }}
              className={`min-h-[44px] px-4 py-2 rounded-full shrink-0 transition flex items-center gap-1 ${
                isPopularTab
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white shadow-xs'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Popular</span>
              <span className="rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 px-1 text-[9px] font-black">
                Em alta
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.set('tab', 'noticias')
                setSearchParams(nextParams)
              }}
              className={`min-h-[44px] px-4 py-2 rounded-full shrink-0 transition flex items-center gap-1 ${
                isNewsTab
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white shadow-xs'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Notícias</span>
              <span className="rounded-full bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300 px-1 text-[9px] font-black">
                IA
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.set('tab', 'salvos')
                setSearchParams(nextParams)
              }}
              className={`min-h-[44px] px-4 py-2 rounded-full shrink-0 transition flex items-center gap-1 ${
                isSavedTab
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white shadow-xs'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Salvos</span>
              {savedPosts.length > 0 && (
                <span className="rounded-full bg-violet-200/80 text-violet-900 dark:bg-violet-950 dark:text-violet-200 px-1 text-[9px] font-black">
                  {savedPosts.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.delete('tab')
                setSearchParams(nextParams)
                setSortBy('recentes')
              }}
              className={`min-h-[44px] px-4 py-2 rounded-full shrink-0 transition ${
                !isNewsTab && sortBy === 'recentes'
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white shadow-xs'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              Mais novos
            </button>
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setModerationModalOpen(true)}
                  className="inline-flex min-h-[44px] items-center px-4 py-2 rounded-full shrink-0 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-black"
                >
                  Fila de moderação
                </button>
                <button
                  type="button"
                  onClick={() => setAdminPostsOpen(true)}
                  className="inline-flex min-h-[44px] items-center px-4 py-2 rounded-full shrink-0 bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 font-black"
                >
                  Gerenciar
                </button>
              </>
            )}
          </div>
          {/* Banner de Boas-Vindas & Cadastro Gratuito para Visitantes */}
          {isVisitante && (
            <div className="relative overflow-hidden rounded-3xl border border-violet-200/80 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 p-4 sm:p-5 text-white shadow-lg">
              <div
                className="absolute inset-0 opacity-10"
                style={{
                  backgroundImage: `radial-gradient(circle at 15% 50%, #ffffff 0, transparent 40%), radial-gradient(circle at 85% 30%, #ffffff 0, transparent 45%)`,
                }}
              />
              <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-pink-200">
                    <Sparkles className="h-3 w-3" />
                    Acesso Aberto ao Feed
                  </div>
                  <h2 className="text-base sm:text-lg font-black tracking-tight text-white leading-snug">
                    Crie sua conta grátis para comentar, participar e criar sua comunidade
                  </h2>
                  <p className="text-xs text-violet-100 leading-relaxed">
                    Você pode ler todas as publicações livremente. Cadastre-se em segundos para dar
                    upvote, conversar com alunos, criar comunidades e disputar os Duelos de XP!
                  </p>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto shrink-0 flex-wrap sm:flex-nowrap">
                  <Button
                    type="button"
                    onClick={() => handleInterceptGuestAction('entrar na sua conta', 'geral')}
                    variant="outline"
                    className="flex-1 sm:flex-none rounded-2xl border-white/30 bg-white/10 hover:bg-white/20 text-white font-extrabold text-xs h-9 px-4 backdrop-blur-xs"
                  >
                    Já tenho conta
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleInterceptGuestAction('criar sua conta gratuita', 'geral')}
                    className="flex-1 sm:flex-none rounded-2xl bg-white text-violet-900 hover:bg-violet-50 font-black text-xs h-9 px-4 shadow-md"
                  >
                    Criar conta grátis
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Seção "Eventos da Comunidade" — coleção real `events`, data pt-BR */}
          {!isSavedTab && <FeedEventsSection />}

          {/* Seção "Da Central & Séries" — abas Séries Geradas / Posts da Central / E-mails da Central / Redes Sociais (aba padrão e aba de notícias) */}
          {!isSavedTab && <FeedCentralSection />}

          {/* Seção "Páginas importadas" — páginas personalizadas publicadas do hub /portais */}
          {!isSavedTab && <FeedPaginasImportadasSection />}

          {/* Seção no topo: Temas Populares e Destaques Em Alta / Notícias */}
          {!isSavedTab && (
            <div className="space-y-3">
              <RedditTrendingTopics
                posts={posts}
                maxItems={6}
                activeTopic={searchFilters.query}
                onSelectTopic={(topic) => {
                  const topicName =
                    typeof topic === 'string'
                      ? topic
                      : (topic as { name?: string; title?: string }).name ||
                        (topic as { name?: string; title?: string }).title ||
                        ''
                  setSearchFilters((prev) => ({
                    ...prev,
                    query: topicName,
                    sort: 'top_voted',
                  }))
                  toast.success(`Filtrando feed pelo tema: "${topicName}"`)
                  const samplePost =
                    typeof topic === 'object' && topic !== null
                      ? (topic as { samplePost?: { id?: string }; post?: { id?: string } })
                          .samplePost ||
                        (topic as { samplePost?: { id?: string }; post?: { id?: string } }).post
                      : null
                  if (samplePost?.id) {
                    const el = document.getElementById(`post-${samplePost.id}`)
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                      el.classList.add('ring-2', 'ring-[#7C3AED]')
                      setTimeout(() => el.classList.remove('ring-2', 'ring-[#7C3AED]'), 2500)
                    }
                  }
                }}
                onClearTopic={() => {
                  setSearchFilters((prev) => ({ ...prev, query: '' }))
                  toast.info('Filtro de tema limpo')
                }}
              />
            </div>
          )}

          {isNewsTab ? (
            /* SEÇÃO DE NOTÍCIAS DE CARREIRAS, TRABALHO & EMPREGO (GERADAS POR IA) */
            <FeedNewsSection
              isAdmin={isAdmin}
              isGuest={isVisitante}
              onActionAttempt={(act) => handleInterceptGuestAction(act, 'geral')}
            />
          ) : isSavedTab ? (
            /* ABA DE PUBLICAÇÕES SALVAS DO USUÁRIO */
            <SavedPostsView
              posts={savedPosts}
              loading={loadingSaved}
              contentTypes={searchFilters.contentTypes || []}
              onChangeContentTypes={(types) => {
                setSearchFilters((prev) => ({ ...prev, contentTypes: types }))
              }}
              onUnsave={handleUnsavePost}
              userPostStates={userPostStates}
              onUpdatePost={updatePost}
              onDeletePost={removePost}
              onEditPost={(target) => setEditingPost(target)}
              onGoToFeed={() => {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.delete('tab')
                setSearchParams(nextParams)
              }}
            />
          ) : (
            <>
              {/* Cabeçalho da Comunidade MudarCurso */}
              <RedditCommunityHeader
                isAdmin={isAdmin}
                community={currentCommunity}
                isGuest={isVisitante}
                isJoined={isJoined}
                pendingCount={pendingCount}
                onToggleJoin={() => {
                  if (isVisitante) {
                    handleInterceptGuestAction('entrar na comunidade', 'comunidade')
                    return
                  }
                  setIsJoined(!isJoined)
                  toast.success(
                    !isJoined
                      ? `Você agora faz parte da comunidade ${currentCommunity?.display_name || 'MudarCurso'}! 🎉`
                      : `Você saiu da comunidade ${currentCommunity?.display_name || 'MudarCurso'}.`,
                  )
                }}
                onOpenCreatePost={() => {
                  if (isVisitante) {
                    handleInterceptGuestAction('criar uma publicação', 'publicar')
                  } else if (isAdmin) {
                    setCreateModalOpen(true)
                  } else {
                    setRedditCreatePostOpen(true)
                  }
                }}
                onOpenModerationQueue={() => setModerationModalOpen(true)}
                onOpenEditCommunity={isAdmin ? () => setEditCommunityOpen(true) : undefined}
                onActionAttempt={(act, feat) => handleInterceptGuestAction(act, feat)}
                onOpenCreateCommunity={handleOpenCreateCommunity}
              />

              {/* Banners internos do portal — topo do feed (só some quando não há banner ativo) */}
              <PortalBanners position="topo" showEmptyState={isAdmin} />

              {/* Barra de Filtros Avançados estilo Reddit (período, autor, ordenação, mídia, chips removíveis) */}
              <RedditAdvancedFilters
                filters={searchFilters}
                onChange={setSearchFilters}
                onReset={() => {
                  setSearchFilters({
                    query: '',
                    period: 'all',
                    sort: 'recent',
                    mediaOnly: false,
                    typeChip: 'all',
                    contentTypes: [],
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }}
                availableAuthors={availableAuthors}
                availableTags={availableTags}
              />

              {/* Presets de filtros salvos pelo usuário — 1 clique reaplica */}
              <FeedPresetBar
                current={searchFilters}
                onApply={setSearchFilters}
                availableAuthors={availableAuthors}
              />

              {/* Inserção Rápida de Post no Feed — Exclusivo Admin Master */}
              {isAdmin && (
                <div
                  className={cn(
                    CARD_BASE,
                    'p-4 sm:p-5 hover:border-violet-300 dark:hover:border-violet-800',
                  )}
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white shadow-xs">
                        <ShieldCheck className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-xs sm:text-sm font-black text-foreground flex items-center gap-1.5">
                          Publicar no Feed Oficial
                          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                            Admin Master
                          </span>
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                          Crie um post rápido ou use o editor editorial avançado
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setCreateModalOpen(true)}
                        className="h-8 rounded-full border-violet-200 text-xs font-black text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-white dark:hover:bg-white/5 gap-1.5 shadow-2xs"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Editor Avançado
                      </Button>
                    </div>
                  </div>

                  <form onSubmit={handleQuickCreatePost} className="space-y-2.5 mt-2">
                    <div className="flex gap-2.5 items-start">
                      <MemberAvatar user={user || undefined} size="sm" className="mt-1" />
                      <div className="flex-1 space-y-2">
                        <input
                          type="text"
                          value={quickTitle}
                          onChange={(e) => setQuickTitle(e.target.value)}
                          onFocus={() => setQuickComposerExpanded(true)}
                          placeholder="Título da publicação (ex: Novidades sobre a grade de cursos)..."
                          className="w-full rounded-2xl border border-violet-100 bg-violet-50/40 px-3.5 py-2 text-xs font-bold text-foreground placeholder:text-muted-foreground/80 focus:border-violet-500 focus:bg-white focus:outline-hidden dark:border-white/10 dark:bg-black/20 dark:focus:bg-card"
                        />

                        {quickComposerExpanded && (
                          <textarea
                            rows={3}
                            value={quickContent}
                            onChange={(e) => setQuickContent(e.target.value)}
                            placeholder="Escreva a mensagem ou aviso para os alunos e professores..."
                            className="w-full rounded-2xl border border-violet-100 bg-violet-50/40 p-3 text-xs text-foreground placeholder:text-muted-foreground/80 focus:border-violet-500 focus:bg-white focus:outline-hidden dark:border-white/10 dark:bg-black/20 dark:focus:bg-card resize-none"
                          />
                        )}
                      </div>
                    </div>

                    {quickComposerExpanded && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-violet-100/70 dark:border-white/5">
                        <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-foreground/80 hover:text-foreground">
                          <input
                            type="checkbox"
                            checked={quickPin}
                            onChange={(e) => setQuickPin(e.target.checked)}
                            className="h-4 w-4 rounded border-violet-300 text-violet-600 focus:ring-violet-500 accent-[#7C3AED]"
                          />
                          <span>📌 Fixar este post no topo do feed</span>
                        </label>

                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setQuickComposerExpanded(false)
                              setQuickTitle('')
                              setQuickContent('')
                              setQuickPin(false)
                            }}
                            className="h-8 rounded-full text-xs font-bold text-muted-foreground hover:text-foreground"
                          >
                            Cancelar
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            disabled={
                              quickSubmitting || (!quickTitle.trim() && !quickContent.trim())
                            }
                            className="h-8 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#F472B6] px-4 text-xs font-black text-white shadow-sm hover:opacity-95 gap-1.5"
                          >
                            {quickSubmitting ? (
                              <>
                                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                                Publicando...
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                Publicar Agora
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </form>
                </div>
              )}

              {/* Chips de Tipo de Conteúdo (Texto, Imagem, Vídeo, Enquete, Conquista, Curso) */}
              <FeedContentTypeFilter
                selected={searchFilters.contentTypes || []}
                onToggle={(type) => {
                  setSearchFilters((prev) => {
                    const current = prev.contentTypes || []
                    return {
                      ...prev,
                      contentTypes: current.includes(type)
                        ? current.filter((t) => t !== type)
                        : [...current, type],
                    }
                  })
                }}
                onClear={() => setSearchFilters((prev) => ({ ...prev, contentTypes: [] }))}
              />

              {/* Chips de Tipo de Conteúdo: Cursos/Ofertas, Enquetes e Com Imagem */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'all', label: 'Tudo' },
                    { key: 'courses', label: '🎓 Cursos/Ofertas' },
                    { key: 'polls', label: '📊 Enquetes' },
                    { key: 'images', label: '🖼️ Com imagem' },
                    { key: 'pinned', label: '📌 Fixados' },
                    { key: 'unanswered', label: '💬 Sem resposta' },
                    { key: 'interactions', label: '❤️ Com interações' },
                  ] as const
                ).map((chip) => {
                  const isActive =
                    chip.key === 'all' ? !activeTypeChip : activeTypeChip === chip.key
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setSearchFilters((prev) => ({ ...prev, typeChip: chip.key }))}
                      aria-pressed={isActive}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-black transition ${
                        isActive
                          ? 'border-transparent bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white shadow-sm'
                          : 'border-border/70 bg-card text-foreground/80 hover:border-[#7C3AED] hover:text-[#7C3AED] dark:border-white/10 dark:hover:border-white/25'
                      }`}
                    >
                      {chip.label}
                      {isActive && chip.key !== 'all' && <X className="h-3 w-3" />}
                    </button>
                  )
                })}
              </div>

              {/* Contagem de resultados + Limpar filtros — reflete os filtros ativos em tempo real */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-muted-foreground" role="status">
                  {loading
                    ? 'Carregando...'
                    : `${sortedPosts.length} ${sortedPosts.length === 1 ? 'resultado' : 'resultados'}`}
                </span>
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSearchFilters({
                        query: '',
                        period: 'all',
                        sort: 'recent',
                        mediaOnly: false,
                        typeChip: 'all',
                        contentTypes: [],
                        customDateStart: undefined,
                        customDateEnd: undefined,
                      })
                      setSortBy('melhores')
                    }}
                    className="h-9 min-h-[44px] rounded-full text-xs font-black text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-white/5 gap-1.5"
                  >
                    <X className="h-3.5 w-3.5" />
                    Limpar filtros
                  </Button>
                )}
              </div>

              {/* Barra de Filtros Estilo Reddit: Ordenação ("Melhores / Mais novos / Mais votados") + Ícone de Visualização */}
              <div className={cn(CARD_BASE, 'flex items-center justify-between px-4 py-2.5')}>
                <div className="flex items-center gap-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-full text-xs font-black text-foreground hover:bg-violet-50 dark:hover:bg-white/5 gap-1.5 px-3"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-[#7C3AED]" />
                        <span>
                          {sortBy === 'melhores'
                            ? 'Melhores'
                            : sortBy === 'recentes'
                              ? 'Mais novos'
                              : 'Mais votados'}
                        </span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="rounded-2xl p-1.5">
                      <DropdownMenuItem
                        onClick={() => setSortBy('melhores')}
                        className="text-xs font-bold py-2 rounded-xl cursor-pointer"
                      >
                        🔥 Melhores
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setSortBy('recentes')}
                        className="text-xs font-bold py-2 rounded-xl cursor-pointer"
                      >
                        ⏱️ Mais novos
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setSortBy('mais_votados')}
                        className="text-xs font-bold py-2 rounded-xl cursor-pointer"
                      >
                        🚀 Mais votados
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Botão extra para Admin postar caso esteja na barra */}
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCreateModalOpen(true)}
                      className="hidden sm:inline-flex h-8 rounded-full text-xs font-extrabold border-violet-200 text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-white dark:hover:bg-white/5 gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Postar
                    </Button>
                  )}

                  {/* Botão de convite para visitante participar */}
                  {isVisitante && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleInterceptGuestAction('publicar no Feed', 'publicar')}
                      className="hidden sm:inline-flex h-8 rounded-full text-xs font-extrabold border-violet-200 text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-white dark:hover:bg-white/5 gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Publicar
                    </Button>
                  )}

                  {/* Botão de Salvos no topo do feed */}
                  {!isVisitante && user && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const nextParams = new URLSearchParams(searchParams)
                        nextParams.set('tab', 'salvos')
                        setSearchParams(nextParams)
                      }}
                      className="h-8 rounded-full text-xs font-black border-violet-200 text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-white dark:hover:bg-white/5 gap-1.5 shadow-2xs"
                      title="Ver publicações salvas"
                    >
                      <Bookmark className="h-3.5 w-3.5 fill-[#7C3AED]/20 text-[#7C3AED]" />
                      <span className="hidden sm:inline">Salvos</span>
                      {savedPosts.length > 0 && (
                        <span className="rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 px-1.5 text-[10px] font-black">
                          {savedPosts.length}
                        </span>
                      )}
                    </Button>
                  )}

                  {/* Botão de Menu "Minha conta" estilo Reddit */}
                  {!isVisitante && user && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setAccountDrawerOpen(true)}
                      className="h-8 rounded-full text-xs font-black border-violet-200 text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-white dark:hover:bg-white/5 gap-1.5 shadow-2xs"
                    >
                      <MemberAvatar user={user} size="sm" showOnlineStatus />
                      <span className="hidden sm:inline">Minha conta</span>
                    </Button>
                  )}
                </div>
                {/* Alternador de Visualização Cards / Lista Compacta */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('card')}
                    aria-label="Visualização em cartões"
                    className={`min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-2.5 sm:p-1.5 rounded-lg transition ${
                      viewMode === 'card'
                        ? 'bg-violet-100 text-[#7C3AED] dark:bg-white/10 dark:text-white'
                        : 'text-muted-foreground hover:bg-violet-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('compact')}
                    aria-label="Visualização compacta"
                    className={`min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-2.5 sm:p-1.5 rounded-lg transition ${
                      viewMode === 'compact'
                        ? 'bg-violet-100 text-[#7C3AED] dark:bg-white/10 dark:text-white'
                        : 'text-muted-foreground hover:bg-violet-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Destaques da Semana / Fixados */}
              {highlights.length > 0 && (
                <div
                  className={cn(
                    CARD_BASE,
                    'bg-gradient-to-r from-violet-500/10 via-pink-500/5 to-transparent p-3 sm:p-4',
                  )}
                >
                  <div className="flex items-center justify-between pb-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-tr from-violet-600 to-pink-500 text-white">
                        <Flame className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-xs font-black text-foreground">
                        Publicações em Alta na Semana
                      </span>
                    </div>
                    <TrendingUp className="h-4 w-4 text-[#F472B6]" />
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                    {highlights.slice(0, 3).map((item) => {
                      const title =
                        item.title ||
                        (item.content.length > 60
                          ? item.content.slice(0, 57) + '...'
                          : item.content)
                      return (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => {
                            const el = document.getElementById(`post-${item.id}`)
                            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                          }}
                          aria-label={`Ver publicação em alta: ${title}`}
                          className="cursor-pointer text-left min-h-[44px] shrink-0 w-64 rounded-xl border border-border/70 bg-card/80 p-2.5 text-xs shadow-2xs hover:border-[#7C3AED] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3AED] dark:bg-card/60"
                        >
                          <strong className="block text-foreground font-black line-clamp-1">
                            {title}
                          </strong>
                          <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                            <span>{item.likes_count || 0} upvotes</span>
                            <span className="text-[#7C3AED] font-bold">Ver post →</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Lista de Posts */}
              {loading ? (
                <SkeletonCardRows rows={4} />
              ) : sortedPosts.length === 0 ? (
                <EmptyState
                  icon={
                    activeTypeChip === 'courses' ? (
                      <GraduationCap className="h-6 w-6" />
                    ) : activeTypeChip === 'polls' ? (
                      <BarChart3 className="h-6 w-6" />
                    ) : activeTypeChip === 'images' ? (
                      <ImageIcon className="h-6 w-6" />
                    ) : activeTypeChip === 'pinned' ? (
                      <Pin className="h-6 w-6" />
                    ) : activeTypeChip === 'interactions' ? (
                      <Heart className="h-6 w-6" />
                    ) : activeTypeChip === 'unanswered' ? (
                      <MessageCircleDashed className="h-6 w-6" />
                    ) : (
                      <MessageSquareText className="h-6 w-6" />
                    )
                  }
                  title={
                    activeTypeChip === 'courses'
                      ? 'Nenhuma publicação com curso divulgado por aqui'
                      : activeTypeChip === 'polls'
                        ? 'Nenhuma enquete encontrada'
                        : activeTypeChip === 'images'
                          ? 'Nenhuma publicação com imagem'
                          : activeTypeChip === 'pinned'
                            ? 'Nenhum post fixado no momento'
                            : activeTypeChip === 'interactions'
                              ? 'Nenhuma publicação com interações'
                              : activeTypeChip === 'unanswered'
                                ? 'Nenhuma publicação sem resposta'
                                : hasActiveFilters
                                  ? 'Nenhum resultado encontrado para esta busca'
                                  : 'Ainda não há publicações no feed'
                  }
                  description={
                    activeTypeChip === 'courses'
                      ? 'Assim que um administrador divulgar um curso com botão de compra, ele aparece aqui.'
                      : activeTypeChip === 'polls'
                        ? 'Participe das enquetes da comunidade — volte mais tarde ou crie a sua.'
                        : activeTypeChip === 'images'
                          ? 'Publicações com imagem ou capa aparecem neste filtro.'
                          : activeTypeChip === 'pinned'
                            ? 'Os avisos fixados no topo do feed aparecem neste filtro.'
                            : activeTypeChip === 'interactions'
                              ? 'As publicações que receberam curtidas ou comentários aparecem neste filtro.'
                              : activeTypeChip === 'unanswered'
                                ? 'Aqui aparecem as publicações que ainda não receberam nenhum comentário — ajude respondendo.'
                                : hasActiveFilters
                                  ? 'Tente ajustar os termos pesquisados, limpar filtros de período ou selecionar outra categoria temática.'
                                  : isAdmin
                                    ? 'Como Admin Master, você pode criar o primeiro post usando o compositor acima ou o botão "Novo Post".'
                                    : 'Aguarde os administradores e professores publicarem novidades ou participe dos canais de estudos.'
                  }
                  action={
                    hasActiveFilters ? (
                      <Button
                        type="button"
                        onClick={() => {
                          setSearchFilters({
                            query: '',
                            period: 'all',
                            sort: 'recent',
                            mediaOnly: false,
                            typeChip: 'all',
                            contentTypes: [],
                            customDateStart: undefined,
                            customDateEnd: undefined,
                          })
                        }}
                        variant="outline"
                        className="rounded-full text-xs font-bold gap-1.5 border-violet-300 dark:border-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                      >
                        Limpar Filtros de Busca
                      </Button>
                    ) : (
                      isAdmin && (
                        <Button
                          type="button"
                          onClick={() => setCreateModalOpen(true)}
                          className="rounded-full bg-gradient-to-r from-violet-600 to-pink-600 px-5 text-xs font-black text-white shadow-md hover:opacity-95 gap-1.5"
                        >
                          <Plus className="h-4 w-4" />
                          Criar Primeiro Post
                        </Button>
                      )
                    )
                  }
                />
              ) : (
                <div className="space-y-3 lg:space-y-2">
                  {sortedPosts.map((post) => {
                    const userState = userPostStates[post.id]
                    return (
                      <RedditPostCard
                        key={post.id}
                        post={post}
                        compact={viewMode === 'compact'}
                        isSaved={userState?.saved}
                        isHiddenByUser={userState?.hidden}
                        isFollowing={userState?.following}
                        onChange={updatePost}
                        onDelete={removePost}
                        onEdit={(target) => setEditingPost(target)}
                        onSaveToggle={(saved) => {
                          handleSaveToggleFromCard(post.id, saved)
                        }}
                        onSaveStateChange={(postId, saved) => {
                          handleSaveToggleFromCard(postId, saved)
                        }}
                        onHideStateChange={(postId, hidden) => {
                          setUserPostStates((prev) => ({
                            ...prev,
                            [postId]: {
                              saved: prev[postId]?.saved || false,
                              hidden,
                              following: prev[postId]?.following || false,
                            },
                          }))
                        }}
                        onActionAttempt={(act, feat) => handleInterceptGuestAction(act, feat)}
                        highlightTerms={hasActiveFilters ? searchHighlightTerms : undefined}
                        isJoined={isJoined}
                        onToggleJoin={() => {
                          if (isVisitante) {
                            handleInterceptGuestAction('entrar na comunidade', 'comunidade')
                            return
                          }
                          setIsJoined(!isJoined)
                        }}
                      />
                    )
                  })}
                </div>
              )}

              {/* Acessibilidade: anúncio do resultado do filtro (leitor de tela) */}
              <span className="sr-only" role="status" aria-live="polite">
                {loading
                  ? 'Carregando publicações…'
                  : sortedPosts.length === 0
                    ? 'Nenhuma publicação encontrada para os filtros ativos.'
                    : `${sortedPosts.length} ${sortedPosts.length === 1 ? 'resultado' : 'resultados'}.`}
              </span>

              {/* Marcador de Carregamento Infinito */}
              <div ref={sentinel} className="grid h-14 place-items-center">
                {loadingMore && <LoaderCircle className="h-5 w-5 animate-spin text-[#7C3AED]" />}
                {!loadingMore && page >= totalPages && posts.length > 0 && (
                  <span className="text-xs font-bold text-muted-foreground">
                    Você chegou ao início das conversas da Comunidade MudarCurso ✨
                  </span>
                )}
              </div>
            </>
          )}
        </main>

        {/* 3. Sidebar Direita de Informações da Comunidade & Posts Recentes (Desktop >= 1200px) */}
        <aside className="hidden xl:block w-80 shrink-0 space-y-4 sticky top-20">
          {/* Banners internos do portal — sidebar (some quando não há banner ativo) */}
          <PortalBanners position="sidebar" showEmptyState={isAdmin} />

          {/* Card de Portfólio Profissional no Feed para Usuários Premium / CTA Upgrade Free */}
          <FeedPortfolioCard
            isPremium={isPremium}
            isAdmin={isAdmin}
            isGuest={isVisitante}
            userPortfolio={userPortfolio}
            onActionAttempt={(act) => handleInterceptGuestAction(act, 'geral')}
          />

          <RedditCommunitySidebar
            community={currentCommunity}
            memberCount={1420}
            postsCount={posts.length}
            isAdmin={isAdmin}
            isGuest={isVisitante}
            onOpenModeration={() => setModerationModalOpen(true)}
            onOpenCreateCommunity={handleOpenCreateCommunity}
            onOpenEditCommunity={isAdmin ? () => setEditCommunityOpen(true) : undefined}
          />

          <RedditRecentPostsSidebar
            posts={posts}
            onClear={() => toast.info('Histórico de leitura limpo.')}
          />
        </aside>
      </div>

      {/* Menu "Minha conta" estilo Reddit */}
      <AccountDrawerModal
        open={accountDrawerOpen}
        onOpenChange={setAccountDrawerOpen}
        user={user}
        onSelectPost={(p) => {
          const el = document.getElementById(`post-${p.id}`)
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' })
            el.classList.add('ring-2', 'ring-[#7C3AED]')
            setTimeout(() => el.classList.remove('ring-2', 'ring-[#7C3AED]'), 2500)
          }
        }}
      />

      {/* Modal de Personalizar Avatar */}
      <AvatarBuilderModal
        open={avatarBuilderOpen}
        onOpenChange={setAvatarBuilderOpen}
        user={user}
      />

      {/* Modal de Criação de Comunidade (Apenas usuários autenticados) */}
      {!isVisitante && (
        <CreateCommunityModal
          open={createCommunityModalOpen}
          onOpenChange={setCreateCommunityModalOpen}
          onCreated={(newComm) => {
            toast.success(`Comunidade ${newComm.display_name || newComm.name} criada!`)
          }}
        />
      )}

      {/* Modal de Publicação Completa (Apenas Administrador) */}
      {isAdmin && (
        <RedditAdminComposerModal
          open={createModalOpen}
          onOpenChange={setCreateModalOpen}
          onCreated={(newPost) => {
            setPosts((prev) => [newPost, ...prev])
          }}
        />
      )}

      {/* Modal de Criação de Post Estilo Reddit para Membros */}
      <RedditCreatePostModal
        open={redditCreatePostOpen}
        onOpenChange={setRedditCreatePostOpen}
        defaultCommunityId={currentCommunity?.id}
        onCreated={(newPost) => {
          setPosts((prev) => [newPost, ...prev])
        }}
      />

      {/* Modal de Edição/Personalização da Comunidade (Admin / Professor) */}
      {currentCommunity && (
        <EditCommunityModal
          open={editCommunityOpen}
          onOpenChange={setEditCommunityOpen}
          community={currentCommunity}
          onCommunityUpdated={(updated) => {
            setCurrentCommunity(updated)
          }}
        />
      )}

      {/* Modal de Edição Avançada de Post (Admin Master, Professor ou Autor) */}
      {editingPost && (
        <EditPostModal
          open={Boolean(editingPost)}
          onOpenChange={(open) => {
            if (!open) setEditingPost(null)
          }}
          post={editingPost}
          onPostUpdated={(updated) => {
            updatePost(updated)
            setEditingPost(null)
          }}
          onPostDeleted={(postId) => {
            removePost(postId)
            setEditingPost(null)
          }}
          onPostDuplicated={(duplicated) => {
            setPosts((prev) => [duplicated, ...prev])
            setEditingPost(null)
          }}
        />
      )}

      {/* Modal de Moderação (Apenas Administrador) */}
      {isAdmin && (
        <RedditModerationQueueModal
          open={moderationModalOpen}
          onOpenChange={setModerationModalOpen}
          onPostStatusChanged={() => {
            Promise.all([listPendingPosts(), listPendingComments()])
              .then(([postsItems, commentsItems]) =>
                setPendingCount(postsItems.length + commentsItems.length),
              )
              .catch(() => {})
            listPosts(1, 15).then((r) => setPosts(r.items))
          }}
        />
      )}

      {/* Painel Admin Master — Gerenciar TODOS os posts do portal */}
      {isAdmin && (
        <AdminPostsManagerModal
          open={adminPostsOpen}
          onOpenChange={setAdminPostsOpen}
          onPostsChanged={() => {
            listPosts(1, 15)
              .then((r) => setPosts(r.items))
              .catch(() => {})
            if (user?.id) {
              listUserPostStates(user.id)
                .then((states) => setUserPostStates(states))
                .catch(() => {})
            }
          }}
        />
      )}

      {/* Botão flutuante discreto (Admin Master) para abrir o gerenciador de posts */}
      {isAdmin && (
        <Button
          type="button"
          size="sm"
          onClick={() => setAdminPostsOpen(true)}
          className="fixed bottom-4 left-4 z-40 hidden md:inline-flex h-10 rounded-2xl bg-violet-600 px-4 text-xs font-black text-white shadow-lg hover:bg-violet-700 gap-1.5"
        >
          <ShieldCheck className="h-4 w-4" />
          Gerenciar Posts
        </Button>
      )}

      {/* Modal de Autenticação Suave para Visitantes */}
      <GuestAuthDialog
        open={guestAuthOpen}
        onOpenChange={setGuestAuthOpen}
        feature={guestFeature}
        customTitle="Crie sua conta grátis para participar"
        customDescription={`Para ${guestActionText}, interagir com os colegas e criar sua própria comunidade no Portal MudarCurso, cadastre-se gratuitamente.`}
        actionLabel={guestActionText}
      />
    </div>
  )
}
