import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Flame,
  LayoutGrid,
  List,
  LoaderCircle,
  MessageSquareText,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AdminPostsManagerModal } from '@/components/community/AdminPostsManagerModal'
import { EmptyState } from '@/components/community/CommunityUI'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { RedditAdminComposerModal } from '@/components/community/RedditAdminComposerModal'
import { CreateCommunityModal } from '@/components/community/CreateCommunityModal'
import { RedditCommunityHeader } from '@/components/community/RedditCommunityHeader'
import { ThematicSeriesSection } from '@/components/series/ThematicSeriesSection'
import { RedditCommunitySidebar } from '@/components/community/RedditCommunitySidebar'
import { RedditModerationQueueModal } from '@/components/community/RedditModerationQueueModal'
import { RedditNavSidebar } from '@/components/community/RedditNavSidebar'
import { RedditPostCard } from '@/components/community/RedditPostCard'
import { RedditRecentPostsSidebar } from '@/components/community/RedditRecentPostsSidebar'
import { FeedPortfolioCard } from '@/components/community/FeedPortfolioCard'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { getUserPermissions } from '@/lib/roles'
import { listPendingPosts, listPosts, listWeeklyHighlights } from '@/services/community'
import { getPortfolioByUserId, type PortfolioRecord } from '@/services/portfolio'
import type { PostRecord } from '@/types/community'

type SortOption = 'melhores' | 'recentes' | 'mais_comentados'
type ViewMode = 'card' | 'compact'

export default function Feed() {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isAdmin = perms.isAdminMaster
  const isPremium = perms.isPremium
  const isVisitante = perms.role === 'visitante' || !user

  const [userPortfolio, setUserPortfolio] = useState<PortfolioRecord | null>(null)
  const [searchParams] = useSearchParams()
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [highlights, setHighlights] = useState<PostRecord[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Modais
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [moderationModalOpen, setModerationModalOpen] = useState(false)
  const [adminPostsOpen, setAdminPostsOpen] = useState(false)
  const [createCommunityModalOpen, setCreateCommunityModalOpen] = useState(false)
  const [guestAuthOpen, setGuestAuthOpen] = useState(false)
  const [guestActionText, setGuestActionText] = useState('participar do Feed')
  const [guestFeature, setGuestFeature] = useState<
    'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral'
  >('geral')

  // Filtros / Visualização Reddit
  const [sortBy, setSortBy] = useState<SortOption>('melhores')
  const [viewMode, setViewMode] = useState<ViewMode>('card')
  const [isJoined, setIsJoined] = useState(true)

  const sentinel = useRef<HTMLDivElement>(null)

  // Carregar posts e destaques
  useEffect(() => {
    Promise.all([listPosts(1, 15), listWeeklyHighlights()])
      .then(([result, highlightItems]) => {
        setPosts(result.items)
        setPage(1)
        setTotalPages(result.totalPages)
        setHighlights(highlightItems)
      })
      .catch(() => toast.error('Não foi possível carregar o feed.'))
      .finally(() => setLoading(false))

    // Se for admin, carrega contador de pendentes da moderação
    if (isAdmin) {
      listPendingPosts()
        .then((items) => setPendingCount(items.length))
        .catch(() => {})
    }

    if (user?.id) {
      getPortfolioByUserId(user.id)
        .then((port) => setUserPortfolio(port))
        .catch(() => {})
    }
  }, [isAdmin, user?.id])

  // Abrir modal de criação se URL vier com ?criar=1 e for admin
  useEffect(() => {
    if (searchParams.get('criar') === '1') {
      if (isAdmin) {
        setCreateModalOpen(true)
      } else {
        toast.info('Apenas administradores podem publicar no canal oficial r/mudarcurso.')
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

  // Infinite Scroll
  useEffect(() => {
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
  }, [loadingMore, page, totalPages])

  const updatePost = (post: PostRecord) => {
    setPosts((current) => current.map((item) => (item.id === post.id ? post : item)))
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

  // Ordenação dos posts no feed: fixados primeiro, depois o critério escolhido
  const sortedPosts = useMemo(() => {
    const list = [...posts]
    list.sort((a, b) => Number(Boolean(b.pin_to_top)) - Number(Boolean(a.pin_to_top)))
    if (sortBy === 'melhores') {
      list.sort((a, b) => {
        if (Boolean(a.pin_to_top) !== Boolean(b.pin_to_top))
          return Number(Boolean(b.pin_to_top)) - Number(Boolean(a.pin_to_top))
        return (b.likes_count || 0) - (a.likes_count || 0)
      })
    } else if (sortBy === 'mais_comentados') {
      list.sort((a, b) => {
        if (Boolean(a.pin_to_top) !== Boolean(b.pin_to_top))
          return Number(Boolean(b.pin_to_top)) - Number(Boolean(a.pin_to_top))
        return (b.comments_count || 0) - (a.comments_count || 0)
      })
    } else {
      list.sort((a, b) => {
        if (Boolean(a.pin_to_top) !== Boolean(b.pin_to_top))
          return Number(Boolean(b.pin_to_top)) - Number(Boolean(a.pin_to_top))
        return new Date(b.created).getTime() - new Date(a.created).getTime()
      })
    }
    return list
  }, [posts, sortBy])

  return (
    <div className="mx-auto max-w-[1400px] px-2 sm:px-4 py-3 sm:py-5">
      {/* Layout com 3 Colunas: Sidebar Esquerda | Feed Central | Sidebar Direita */}
      <div className="flex gap-6 items-start">
        {/* 1. Sidebar Esquerda de Navegação Estilo Reddit (Desktop >= 1200px) */}
        <aside className="hidden xl:block shrink-0 sticky top-20">
          <RedditNavSidebar
            isAdmin={isAdmin}
            isPremium={isPremium}
            isGuest={isVisitante}
            userPortfolioUsername={userPortfolio?.username}
            onOpenCreatePost={() => {
              if (isVisitante) {
                handleInterceptGuestAction('criar uma publicação', 'publicar')
              } else {
                setCreateModalOpen(true)
              }
            }}
            onOpenModeration={() => setModerationModalOpen(true)}
            onActionAttempt={(act, feat) => handleInterceptGuestAction(act, feat)}
            onOpenCreateCommunity={handleOpenCreateCommunity}
            onOpenAdminPosts={isAdmin ? () => setAdminPostsOpen(true) : undefined}
          />
        </aside>

        {/* 2. Conteúdo Central: Header da Comunidade + Feed de Posts */}
        <main className="flex-1 min-w-0 space-y-4">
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

          {/* Cabeçalho da Comunidade r/mudarcurso */}
          <RedditCommunityHeader
            isAdmin={isAdmin}
            isGuest={isVisitante}
            isJoined={isJoined}
            pendingCount={pendingCount}
            onToggleJoin={() => {
              if (isVisitante) {
                handleInterceptGuestAction('entrar na comunidade r/mudarcurso', 'comunidade')
                return
              }
              setIsJoined(!isJoined)
              toast.success(
                !isJoined
                  ? 'Você agora faz parte do r/mudarcurso! 🎉'
                  : 'Você saiu do r/mudarcurso.',
              )
            }}
            onOpenCreatePost={() => {
              if (isVisitante) {
                handleInterceptGuestAction('criar uma publicação', 'publicar')
              } else {
                setCreateModalOpen(true)
              }
            }}
            onOpenModerationQueue={() => setModerationModalOpen(true)}
            onActionAttempt={(act, feat) => handleInterceptGuestAction(act, feat)}
            onOpenCreateCommunity={handleOpenCreateCommunity}
          />

          {/* Barra de Filtros Estilo Reddit: Ordenação ("Melhores", etc) + Ícone de Visualização */}
          <div className="flex items-center justify-between rounded-2xl border border-violet-100/90 bg-card px-4 py-2.5 shadow-2xs dark:border-[#2e285d] dark:bg-[#1E1B4B]">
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
                          ? 'Recentes'
                          : 'Mais comentados'}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="rounded-2xl">
                  <DropdownMenuItem
                    onClick={() => setSortBy('melhores')}
                    className="text-xs font-bold"
                  >
                    🔥 Melhores (Mais Upvotes)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setSortBy('recentes')}
                    className="text-xs font-bold"
                  >
                    ⏱️ Recentes (Mais novos)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setSortBy('mais_comentados')}
                    className="text-xs font-bold"
                  >
                    💬 Mais comentados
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
            </div>
            {/* Alternador de Visualização Cards / Lista Compacta */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('card')}
                aria-label="Visualização em cartões"
                className={`p-1.5 rounded-lg transition ${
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
                className={`p-1.5 rounded-lg transition ${
                  viewMode === 'compact'
                    ? 'bg-violet-100 text-[#7C3AED] dark:bg-white/10 dark:text-white'
                    : 'text-muted-foreground hover:bg-violet-50 dark:hover:bg-white/5'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Séries Temáticas em Destaque no Feed */}
          <div className="rounded-3xl border border-purple-200/60 bg-gradient-to-r from-purple-500/10 via-violet-500/5 to-transparent p-4 sm:p-5 dark:border-purple-900/40">
            <ThematicSeriesSection isPublicView={false} />
          </div>

          {/* Destaques da Semana / Fixados */}
          {highlights.length > 0 && (
            <div className="rounded-2xl border border-pink-200/60 bg-gradient-to-r from-violet-500/10 via-pink-500/5 to-transparent p-3 sm:p-4 dark:border-pink-900/40">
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
                    (item.content.length > 60 ? item.content.slice(0, 57) + '...' : item.content)
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        const el = document.getElementById(`post-${item.id}`)
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                      }}
                      className="cursor-pointer shrink-0 w-64 rounded-xl border border-violet-100 bg-white/80 p-2.5 text-xs shadow-2xs hover:border-[#7C3AED] transition dark:border-white/5 dark:bg-[#1E1B4B]"
                    >
                      <strong className="block text-foreground font-black line-clamp-1">
                        {title}
                      </strong>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>{item.likes_count || 0} upvotes</span>
                        <span className="text-[#7C3AED] font-bold">Ver post →</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Lista de Posts */}
          {loading ? (
            <div className="grid min-h-60 place-items-center">
              <LoaderCircle className="animate-spin text-[#7C3AED] h-7 w-7" />
            </div>
          ) : sortedPosts.length === 0 ? (
            <EmptyState
              icon={<MessageSquareText />}
              title="Ainda não há publicações no feed"
              description="Aguarde os administradores publicarem novidades ou participe dos comentários."
            />
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {sortedPosts.map((post) => (
                <RedditPostCard
                  key={post.id}
                  post={post}
                  compact={viewMode === 'compact'}
                  onChange={updatePost}
                  onActionAttempt={(act, feat) => handleInterceptGuestAction(act, feat)}
                  isJoined={isJoined}
                  onToggleJoin={() => {
                    if (isVisitante) {
                      handleInterceptGuestAction('entrar na comunidade', 'comunidade')
                      return
                    }
                    setIsJoined(!isJoined)
                  }}
                />
              ))}
            </div>
          )}

          {/* Marcador de Carregamento Infinito */}
          <div ref={sentinel} className="grid h-14 place-items-center">
            {loadingMore && <LoaderCircle className="h-5 w-5 animate-spin text-[#7C3AED]" />}
            {!loadingMore && page >= totalPages && posts.length > 0 && (
              <span className="text-xs font-bold text-muted-foreground">
                Você chegou ao início das conversas do r/mudarcurso ✨
              </span>
            )}
          </div>
        </main>

        {/* 3. Sidebar Direita de Informações da Comunidade & Posts Recentes (Desktop >= 1024px) */}
        <aside className="hidden lg:block w-80 shrink-0 space-y-4 sticky top-20">
          {/* Card de Portfólio Profissional no Feed para Usuários Premium / CTA Upgrade Free */}
          <FeedPortfolioCard
            isPremium={isPremium}
            isAdmin={isAdmin}
            isGuest={isVisitante}
            userPortfolio={userPortfolio}
            onActionAttempt={(act) => handleInterceptGuestAction(act, 'geral')}
          />

          <RedditCommunitySidebar
            memberCount={1420}
            postsCount={posts.length}
            isAdmin={isAdmin}
            isGuest={isVisitante}
            onOpenModeration={() => setModerationModalOpen(true)}
            onOpenCreateCommunity={handleOpenCreateCommunity}
          />

          <RedditRecentPostsSidebar
            posts={posts}
            onClear={() => toast.info('Histórico de leitura limpo.')}
          />
        </aside>
      </div>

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

      {/* Modal de Publicação (Apenas Administrador) */}
      {isAdmin && (
        <RedditAdminComposerModal
          open={createModalOpen}
          onOpenChange={setCreateModalOpen}
          onCreated={(newPost) => {
            setPosts((prev) => [newPost, ...prev])
          }}
        />
      )}

      {/* Modal de Moderação (Apenas Administrador) */}
      {isAdmin && (
        <RedditModerationQueueModal
          open={moderationModalOpen}
          onOpenChange={setModerationModalOpen}
          onPostStatusChanged={() => {
            listPendingPosts()
              .then((items) => setPendingCount(items.length))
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
