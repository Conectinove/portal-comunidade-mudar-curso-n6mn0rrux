import React, { useState, useEffect } from 'react'
import {
  Compass,
  Flame,
  Gamepad2,
  GraduationCap,
  Home,
  MessageSquare,
  Newspaper,
  PlusCircle,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Briefcase,
  Bookmark,
  Crown,
  Star,
  Settings,
  User,
  Plus,
} from 'lucide-react'
import { Link, useLocation, useSearchParams, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { listCommunities } from '@/services/community'
import type { CommunityRecord } from '@/types/community'
import pb from '@/lib/pocketbase/client'

export interface RedditNavSidebarProps {
  isAdmin?: boolean
  isPremium?: boolean
  userPortfolioUsername?: string
  onOpenCreatePost?: () => void
  onOpenModeration?: () => void
  isGuest?: boolean
  onActionAttempt?: (
    actionText: string,
    feature?: 'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral',
  ) => void
  onOpenCreateCommunity?: () => void
  onOpenAdminPosts?: () => void
  onOpenLabConfig?: () => void
  onOpenAccountMenu?: () => void
  onOpenAvatarBuilder?: () => void
  savedCount?: number
  user?: {
    name?: string
    avatar?: string
    avatar_config?: {
      shape?: 'circle' | 'rounded'
      icon?: string
      bg_color?: string
      bg_gradient?: string
      image_url?: string
    }
    is_online?: boolean
  } | null
}

export function RedditNavSidebar({
  isAdmin = false,
  isPremium = false,
  userPortfolioUsername,
  onOpenCreatePost,
  onOpenModeration,
  isGuest = false,
  onActionAttempt,
  onOpenCreateCommunity,
  onOpenAdminPosts,
  onOpenLabConfig,
  onOpenAccountMenu,
  onOpenAvatarBuilder,
  savedCount,
  user,
}: RedditNavSidebarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const currentCommunitySlug = searchParams.get('comunidade')
  const currentTab = searchParams.get('tab')

  const isMainFeedActive =
    location.pathname === '/comunidade/feed' &&
    !currentCommunitySlug &&
    currentTab !== 'noticias' &&
    currentTab !== 'salvos'
  const isNewsActive = location.pathname === '/comunidade/feed' && currentTab === 'noticias'
  const isSavedActive = location.pathname === '/comunidade/feed' && currentTab === 'salvos'
  const isExploreActive = location.pathname === '/comunidade/explorar'

  // Carregar lista de comunidades para a seção de comunidades seguidas
  const [communities, setCommunities] = useState<CommunityRecord[]>([])

  useEffect(() => {
    listCommunities().then((list) => {
      setCommunities(list)
    })
  }, [])

  // Links do topo alinhados à captura do Reddit (Feed principal, Popular, Notícias, Explorar, Criar comunidade)
  const topNavLinks = [
    {
      label: 'Feed principal',
      path: '/comunidade/feed',
      icon: Home,
      active: isMainFeedActive,
    },
    {
      label: 'Chat Ao Vivo',
      path: '/comunidade/chat',
      icon: MessageSquare,
      active: location.pathname === '/comunidade/chat',
    },
    {
      label: 'Salvos',
      path: '/comunidade/feed?tab=salvos',
      icon: Bookmark,
      active: isSavedActive,
      badge: savedCount !== undefined && savedCount > 0 ? String(savedCount) : undefined,
    },
    {
      label: 'Popular',
      path: '/comunidade/ranking',
      icon: Flame,
      active: location.pathname === '/comunidade/ranking',
    },
    {
      label: 'Notícias',
      path: '/comunidade/feed?tab=noticias',
      icon: Newspaper,
      active: isNewsActive,
    },
    {
      label: 'Explorar',
      path: '/comunidade/explorar',
      icon: Compass,
      active: isExploreActive,
    },
  ]

  const studyActivities = [
    {
      label: 'Desafios (XP)',
      path: '/comunidade/desafios',
      icon: Trophy,
      badge: 'XP',
    },
    {
      label: 'Simulado Diário (XP)',
      path: '/comunidade/simulado',
      icon: Sparkles,
      badge: 'Quiz',
    },
    {
      label: 'Eventos & Aulões',
      path: '/comunidade/eventos',
      icon: Sparkles,
      badge: 'Ao vivo',
    },
    {
      label: 'Carreiras (101 Guias)',
      path: '/comunidade/carreiras',
      icon: Compass,
    },
    {
      label: 'Sala de Aula EAD',
      path: '/comunidade/sala-de-aula',
      icon: GraduationCap,
    },
  ]

  return (
    <nav
      className="w-56 shrink-0 space-y-4 select-none"
      aria-label="Navegação Comunidade MudarCurso"
    >
      {/* Seção Superior estilo Reddit: Feed principal, Popular, Notícias, Explorar, Criar comunidade */}
      <div className="space-y-0.5">
        {topNavLinks.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.label}
              to={item.path}
              className={cn(
                'flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-all',
                item.active
                  ? 'bg-muted text-foreground font-black shadow-2xs'
                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )}
            >
              <div className="flex items-center gap-3">
                <Icon className={cn('h-4 w-4', item.active && 'stroke-[2.5] text-primary')} />
                <span>{item.label}</span>
              </div>
            </Link>
          )
        })}

        {/* Botão Criar Comunidade na barra lateral */}
        {onOpenCreateCommunity ? (
          <button
            type="button"
            onClick={onOpenCreateCommunity}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition text-left"
          >
            <Plus className="h-4 w-4 text-primary" />
            <span>Criar comunidade</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/comunidade/explorar')}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition text-left"
          >
            <Plus className="h-4 w-4 text-primary" />
            <span>Criar comunidade</span>
          </button>
        )}
      </div>

      {/* Seção: COMUNIDADES (Subreddits do portal com avatar e estrela/favorito) */}
      <div className="border-t border-border/60 pt-3 space-y-1">
        <div className="flex items-center justify-between px-3 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
          <span>COMUNIDADES</span>
          <Link
            to="/comunidade/explorar"
            className="text-primary hover:underline font-bold text-[10px] normal-case"
          >
            Ver mais
          </Link>
        </div>

        <div className="space-y-0.5">
          {communities.slice(0, 6).map((comm) => {
            const isCurrentActive =
              location.pathname === '/comunidade/feed' &&
              (currentCommunitySlug === comm.slug ||
                (!currentCommunitySlug && comm.slug === 'mudarcurso'))

            return (
              <Link
                key={comm.id}
                to={`/comunidade/feed?comunidade=${comm.slug}`}
                className={cn(
                  'flex items-center justify-between rounded-xl px-3 py-1.5 text-xs font-semibold transition-all group',
                  isCurrentActive
                    ? 'bg-muted text-foreground font-black'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0 shadow-2xs"
                    style={{ backgroundColor: comm.theme_color || '#8b5cf6' }}
                  >
                    {comm.icon || '#'}
                  </div>
                  <span className="truncate">{comm.display_name || comm.name || comm.slug}</span>
                </div>
                <Star
                  className={cn(
                    'w-3 h-3 text-muted-foreground/40 group-hover:text-amber-500 transition-colors shrink-0',
                    isCurrentActive && 'text-amber-500 fill-amber-500',
                  )}
                />
              </Link>
            )
          })}
        </div>
      </div>

      {/* Seção: ESTUDO & XP NO PORTAL */}
      <div className="border-t border-border/60 pt-3 space-y-1">
        <span className="block px-3 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
          ESTUDO & XP NO PORTAL
        </span>

        {studyActivities.map((act) => {
          const Icon = act.icon
          return (
            <Link
              key={act.label}
              to={act.path}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-primary" />
                <span>{act.label}</span>
              </div>
              {act.badge && (
                <span className="rounded-full bg-primary/10 px-1.5 py-0.2 text-[9px] font-bold text-primary">
                  {act.badge}
                </span>
              )}
            </Link>
          )
        })}
      </div>

      {/* Atalho Portfólio Profissional */}
      <div className="border-t border-border/60 pt-3">
        {isGuest ? (
          <button
            type="button"
            onClick={() => {
              if (onActionAttempt) {
                onActionAttempt('acessar o Portfólio Profissional', 'geral')
              }
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-all text-left',
              'bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-pink-500/10 border border-amber-200/60 dark:border-amber-900/40 text-foreground hover:border-amber-400',
            )}
          >
            <div className="flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              <span className="font-black">Portfólio Profissional</span>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 px-1.5 py-0.2 text-[9px] font-black text-amber-800 dark:text-amber-300">
              <Crown className="h-2.5 w-2.5" />
              PRO
            </span>
          </button>
        ) : (
          <Link
            to={isPremium || isAdmin ? '/comunidade/perfil?aba=portfolio' : '/curso/serpro'}
            className={cn(
              'flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-all',
              'bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-pink-500/10 border border-amber-200/60 dark:border-amber-900/40 text-foreground hover:border-amber-400',
            )}
          >
            <div className="flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              <span className="font-black">
                {userPortfolioUsername ? 'Meu Portfólio' : 'Criar Portfólio'}
              </span>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 px-1.5 py-0.2 text-[9px] font-black text-amber-800 dark:text-amber-300">
              <Crown className="h-2.5 w-2.5" />
              PRO
            </span>
          </Link>
        )}
      </div>

      {/* Seção de Moderação se for admin (estilo "MODERAÇÃO" da captura) */}
      {isAdmin && (
        <div className="border-t border-border/60 pt-3 space-y-1">
          <span className="block px-3 text-[10px] font-black uppercase tracking-wider text-primary">
            MODERAÇÃO
          </span>

          <button
            type="button"
            onClick={onOpenModeration}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition"
          >
            <Shield className="h-4 w-4 text-blue-500" />
            <span>Fila de moderação</span>
          </button>

          {onOpenAdminPosts && (
            <button
              type="button"
              onClick={onOpenAdminPosts}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition"
            >
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Gerenciar</span>
            </button>
          )}

          <Link
            to="/comunidade/admin"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition"
          >
            <Sparkles className="h-4 w-4 text-primary" />
            <span>Painel Admin Geral</span>
          </Link>
        </div>
      )}

      {/* Seção Minha conta */}
      {!isGuest && (
        <div className="border-t border-border/60 pt-3 space-y-1">
          <div className="flex items-center gap-2.5 px-3 pb-1">
            <MemberAvatar user={user || undefined} size="sm" showOnlineStatus />
            <div className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-foreground">
                {user?.name || 'Aluno'}
              </span>
              <span className="block text-[10px] text-muted-foreground">Online agora</span>
            </div>
          </div>

          <Link
            to="/comunidade/perfil"
            className="flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground transition"
          >
            <User className="h-3.5 w-3.5" />
            <span>Ver perfil</span>
          </Link>
        </div>
      )}
    </nav>
  )
}
