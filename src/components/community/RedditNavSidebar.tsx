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
  History,
  Radio,
  Settings,
  Shirt,
  User,
} from 'lucide-react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { MemberAvatar } from '@/components/community/CommunityUI'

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
  /** Exclusivo Admin Master: abre o gerenciador de TODOS os posts do portal */
  onOpenAdminPosts?: () => void
  /** Exclusivo Admin Master: atalho direto para o Labs Prático / Digitação */
  onOpenLabConfig?: () => void
  /** Abre o menu Minha conta estilo Reddit */
  onOpenAccountMenu?: () => void
  /** Abre o modal de Personalizar avatar */
  onOpenAvatarBuilder?: () => void
  /** Usuário autenticado para o bloco Minha conta */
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
  user,
}: RedditNavSidebarProps) {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const isNewsActive =
    location.pathname === '/comunidade/feed' && searchParams.get('tab') === 'noticias'
  const isMainFeedActive =
    location.pathname === '/comunidade/feed' && searchParams.get('tab') !== 'noticias'

  const mainLinks = [
    {
      label: 'Feed principal',
      path: '/comunidade/feed',
      icon: Home,
      active: isMainFeedActive,
    },
    {
      label: 'Notícias',
      path: '/comunidade/feed?tab=noticias',
      icon: Newspaper,
      active: isNewsActive,
      badge: 'IA',
    },
    {
      label: 'Popular & Destaques',
      path: '/comunidade/ranking',
      icon: Flame,
      active: location.pathname === '/comunidade/ranking',
    },
    {
      label: 'Explorar Grupos',
      path: '/comunidade/grupos',
      icon: Users,
      active: location.pathname === '/comunidade/grupos',
    },
    {
      label: 'Sala de Aula EAD',
      path: '/comunidade/sala-de-aula',
      icon: GraduationCap,
      active: location.pathname === '/comunidade/sala-de-aula',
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
  ]

  return (
    <nav className="w-56 shrink-0 space-y-5 select-none" aria-label="Navegação Reddit MudarCurso">
      {/* Seção Principal */}
      <div className="space-y-1">
        {mainLinks.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.label}
              to={item.path}
              className={cn(
                'flex items-center justify-between rounded-2xl px-3 py-2 text-xs font-bold transition-all',
                item.active
                  ? 'bg-violet-100/90 text-[#7C3AED] dark:bg-white/10 dark:text-white font-black shadow-2xs'
                  : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
              )}
            >
              <div className="flex items-center gap-3">
                <Icon className={cn('h-4 w-4', item.active && 'stroke-[2.5]')} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="flex items-center gap-0.5 rounded-full bg-pink-100 dark:bg-pink-950 px-1.5 py-0.2 text-[9px] font-black text-pink-700 dark:text-pink-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}

        {/* Atalho de Portfólio Profissional (Destaque Premium) */}
        {isGuest ? (
          <button
            type="button"
            onClick={() => {
              if (onActionAttempt) {
                onActionAttempt('acessar o Portfólio Profissional', 'geral')
              }
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-2xl px-3 py-2 text-xs font-bold transition-all text-left',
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
              'flex items-center justify-between rounded-2xl px-3 py-2 text-xs font-bold transition-all',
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

        {/* Botão Criar Comunidade na barra lateral */}
        {onOpenCreateCommunity && (
          <button
            type="button"
            onClick={onOpenCreateCommunity}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-[#7C3AED] dark:hover:bg-white/5 transition"
          >
            <PlusCircle className="h-4 w-4 text-[#7C3AED]" />
            <span>Criar comunidade</span>
          </button>
        )}

        {isAdmin && onOpenCreatePost && (
          <button
            type="button"
            onClick={onOpenCreatePost}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-[#7C3AED] dark:hover:bg-white/5 transition"
          >
            <PlusCircle className="h-4 w-4 text-[#F472B6]" />
            <span>Criar publicação</span>
          </button>
        )}

        {isGuest && (
          <button
            type="button"
            onClick={() => {
              if (onActionAttempt) {
                onActionAttempt('publicar no Feed', 'publicar')
              }
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-[#7C3AED] dark:hover:bg-white/5 transition"
          >
            <PlusCircle className="h-4 w-4 text-[#F472B6]" />
            <span>Criar publicação</span>
          </button>
        )}
      </div>

      {/* Seção Atividades / Gamificação (estilo "Jogos no Reddit") */}
      <div className="border-t border-violet-100/70 pt-4 dark:border-white/5 space-y-1">
        <span className="block px-3 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
          ESTUDO & XP NO PORTAL
        </span>

        {studyActivities.map((act) => {
          const Icon = act.icon
          return (
            <Link
              key={act.label}
              to={act.path}
              className="flex items-center justify-between rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-[#7C3AED]" />
                <span>{act.label}</span>
              </div>
              {act.badge && (
                <span className="rounded-full bg-pink-100 px-1.5 py-0.2 text-[9px] font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                  {act.badge}
                </span>
              )}
            </Link>
          )
        })}
      </div>

      {/* Seção de Moderação se for admin (estilo "MODERAÇÃO" da captura) */}
      {isAdmin && (
        <div className="border-t border-violet-100/70 pt-4 dark:border-white/5 space-y-1">
          <span className="block px-3 text-[10px] font-black uppercase tracking-wider text-[#7C3AED] dark:text-[#F472B6]">
            MODERAÇÃO
          </span>

          <button
            type="button"
            onClick={onOpenModeration}
            className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
          >
            <Shield className="h-4 w-4 text-blue-500" />
            <span>Fila de moderação</span>
          </button>

          {onOpenAdminPosts && (
            <button
              type="button"
              onClick={onOpenAdminPosts}
              className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
            >
              <ShieldCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span>Gerenciar</span>
            </button>
          )}

          {onOpenLabConfig ? (
            <button
              type="button"
              onClick={onOpenLabConfig}
              className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition text-left"
              title="Configuração do Laboratório Prático de Digitação CtOnline"
            >
              <span className="text-sm">⚙️</span>
              <span>Configuração do Laboratório</span>
            </button>
          ) : (
            <Link
              to="/typing-lab"
              className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
              title="Laboratório Prático de Digitação CtOnline"
            >
              <span className="text-sm">⚙️</span>
              <span>Configuração do Laboratório</span>
            </Link>
          )}

          <Link
            to="/comunidade/admin"
            className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
          >
            <Sparkles className="h-4 w-4 text-[#7C3AED]" />
            <span>Painel Admin Geral</span>
          </Link>
        </div>
      )}

      {/* Seção Minha conta (estilo Reddit) */}
      {!isGuest && (
        <div className="border-t border-violet-100/70 pt-4 dark:border-white/5 space-y-1">
          <div className="flex items-center gap-2.5 px-3 pb-1">
            <MemberAvatar user={user || undefined} size="sm" showOnlineStatus />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-black text-foreground">
                {user?.name || 'Minha conta'}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {user?.is_online ? 'Online agora' : 'Offline'}
              </p>
            </div>
          </div>

          {onOpenAccountMenu && (
            <button
              type="button"
              onClick={onOpenAccountMenu}
              className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
            >
              <User className="h-4 w-4 text-[#7C3AED]" />
              <span>Minha conta</span>
            </button>
          )}

          {onOpenAvatarBuilder && (
            <button
              type="button"
              onClick={onOpenAvatarBuilder}
              className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
            >
              <span className="flex items-center gap-2.5">
                <Shirt className="h-4 w-4 text-[#7C3AED]" />
                <span>Personalizar avatar</span>
              </span>
              <span className="rounded-full bg-violet-100 px-1.5 py-0.2 text-[9px] font-black text-violet-700 dark:bg-violet-900/60 dark:text-violet-200">
                Novo
              </span>
            </button>
          )}

          <Link
            to="/comunidade/perfil"
            className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
          >
            <User className="h-4 w-4 text-[#7C3AED]" />
            <span>Ver perfil</span>
          </Link>

          <Link
            to="/configuracoes"
            className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 transition"
          >
            <Settings className="h-4 w-4 text-zinc-500" />
            <span>Configurações</span>
          </Link>
        </div>
      )}

      {/* Atalho fixo da comunidade r/mudarcurso */}
      <div className="border-t border-violet-100/70 pt-4 dark:border-white/5">
        <Link
          to="/comunidade/feed"
          className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-extrabold text-foreground bg-violet-50/50 hover:bg-violet-100 dark:bg-white/5 dark:hover:bg-white/10 transition"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white text-[9px] font-black">
            MC
          </span>
          <span className="truncate">r/mudarcurso</span>
        </Link>
      </div>
    </nav>
  )
}
