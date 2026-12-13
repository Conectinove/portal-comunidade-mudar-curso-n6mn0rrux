import React, { useEffect, useMemo, useState } from 'react'
import {
  Award,
  Bell,
  BookOpen,
  BookOpenCheck,
  Bot,
  Briefcase,
  CalendarDays,
  ChevronDown,
  Compass,
  FileCheck2,
  FileDown,
  Gift,
  GraduationCap,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Plus,
  Search,
  UserPlus,
  Settings,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
  Swords,
  Target,
  Trophy,
  User,
  Users,
  UsersRound,
  X,
  Zap,
  CreditCard,
  KeyRound,
  Mail,
  Rocket,
  TrendingUp,
  Video,
  MessageSquare,
} from 'lucide-react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { FooterNewsletterSubscription } from '@/components/common/FooterNewsletterSubscription'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'
import { CommandPalette } from '@/components/common/CommandPalette'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/hooks/use-toast'
import { RoleBadge } from '@/components/common/RoleBadge'
import { getUserPermissions } from '@/lib/roles'
import { useRealtime } from '@/hooks/use-realtime'
import { ConvidarAmigosModal } from '@/components/community/ConvidarAmigosModal'
import { ThemeCustomizer } from '@/components/common/ThemeCustomizer'
import { usePortalTheme } from '@/contexts/ThemeContext'
import {
  getPushPermission,
  isPushSupported,
  requestPushPermission,
  setPushEnabledByUser,
  showPushNotification,
} from '@/lib/pushNotifications'
import { cn } from '@/lib/utils'
import { listNotifications, markNotificationRead } from '@/services/community'
import { markAllNotificationsAsRead } from '@/services/feedNotificationService'
import type {
  EventRecord,
  FriendshipRecord,
  NotificationRecord,
  PostRecord,
} from '@/types/community'
import { MemberAvatar } from './community/CommunityUI'
import { PwaInstallButton } from '@/components/pwa/PwaInstallButton'
import { usePwaInstall } from '@/hooks/usePwaInstall'
import { AccessibilityQuickControl } from '@/components/common/AccessibilityQuickControl'
import { trackNavigationClick } from '@/services/portalAnalyticsService'
import { getStoredMenuLayout, type MenuLayoutPreference } from '@/services/portfolio'
import { usePortalConfig } from '@/hooks/usePortalConfig'
import { MobileNav } from '@/components/navigation/MobileNav'

export type AccessTier = 'comum' | 'premium' | 'professor' | 'vendedor' | 'master'

export interface NavItem {
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
  exact?: boolean
  external?: boolean
  tier: AccessTier
  badge?: string
}

export interface NavGroupSection {
  tier: AccessTier
  title: string
  items: NavItem[]
}

// Ordem estrita por classificação solicitada pelo usuário:
>>>>>>>
// 1) Comum a todos visitantes; 2) Alunos Premium; 3) Professores; 4) Vendedor; 5) Master
const ALL_NAV_ITEMS: NavItem[] = [
  // 1. COMUM A TODOS VISITANTES
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, tier: 'comum' },
  { label: 'Feed', path: '/comunidade/feed', icon: MessageSquareText, tier: 'comum' },
  { label: 'Chat Ao Vivo', path: '/comunidade/chat', icon: MessageSquare, tier: 'comum' },
  { label: 'Eventos', path: '/comunidade/eventos', icon: CalendarDays, tier: 'comum' },
  { label: 'Catálogo', path: '/catalogo', icon: BookOpen, tier: 'comum' },
  { label: 'Planos e Cursos', path: '/planos-e-cursos', icon: ShoppingBag, tier: 'comum' },
  { label: 'Grupos de Estudo', path: '/comunidade/grupos', icon: UsersRound, tier: 'comum' },
  { label: 'Ranking', path: '/comunidade/ranking', icon: Trophy, tier: 'comum' },
  { label: 'Recompensas', path: '/comunidade/recompensas', icon: Gift, tier: 'comum' },
  { label: 'Donna Assistente', path: '/comunidade/assistente', icon: Sparkles, tier: 'comum' },
  { label: 'Carreiras', path: '/comunidade/carreiras', icon: Briefcase, tier: 'comum' },

  // 2. ALUNOS PREMIUM
  { label: 'Sala do Aluno', path: '/aluno', icon: GraduationCap, tier: 'premium', badge: 'VIP' },
  { label: 'Meus Cursos', path: '/comunidade/sala-de-aula', icon: GraduationCap, tier: 'premium' },
  { label: 'Trilhas Guiadas', path: '/comunidade/trilhas', icon: Compass, tier: 'premium' },
  { label: 'Playbook MUDAR', path: '/aluno/playbook', icon: BookOpen, tier: 'premium' },
  { label: 'Certificados', path: '/comunidade/certificados', icon: Award, tier: 'premium' },
  { label: 'Assinatura SERPRÓ', path: '/matricula/serpro', icon: CreditCard, tier: 'premium' },

  // 3. PROFESSORES
  { label: 'Gestão de Turmas', path: '/gestao?tab=turmas', icon: BookOpen, tier: 'professor' },
  { label: 'Painel do Professor', path: '/gestao?tab=painel', icon: Sparkles, tier: 'professor' },
  { label: 'Quiz & Simulados', path: '/gestao?tab=quizzes', icon: Zap, tier: 'professor' },
  { label: 'Materiais de Apoio', path: '/gestao?tab=materiais', icon: FileDown, tier: 'professor' },
  {
    label: 'MagicAuthor',
    path: '/gestao?tab=magic-author',
    icon: Sparkles,
    tier: 'professor',
    badge: 'IA',
  },
  { label: 'Área do instrutor', path: '/instrutor', icon: FileDown, tier: 'professor' },
  {
    label: 'Criar curso',
    path: '/instrutor/novo-curso',
    icon: Plus,
    tier: 'professor',
    badge: 'Novo',
  },

  // 4. VENDEDOR
  {
    label: 'CRM & Leads',
    path: '/comunidade/admin?tab=crm',
    icon: Target,
    tier: 'vendedor',
    badge: 'Novo',
  },
  {
    label: 'Kit de Divulgação',
    path: '/comunidade/admin?tab=divulgacao',
    icon: Sparkles,
    tier: 'vendedor',
  },
  { label: 'Portal de Vendas', path: '/gestao?tab=portal-vendas', icon: Store, tier: 'vendedor' },
  { label: 'Painel do Consultor', path: '/consultor', icon: Briefcase, tier: 'vendedor' },

  // 5. MASTER
  {
    label: 'Painel Master',
    path: '/comunidade/admin?tab=dashboard',
    icon: ShieldCheck,
    tier: 'master',
    badge: 'Master',
  },
  {
    label: 'Marketing & SEO',
    path: '/comunidade/admin?tab=marketing-seo',
    icon: Rocket,
    tier: 'master',
  },
  {
    label: 'Métricas & KPIs',
    path: '/comunidade/admin?tab=metricas-engajamento',
    icon: TrendingUp,
    tier: 'master',
  },
  { label: 'Notificações', path: '/comunidade/admin?tab=notificacoes', icon: Bell, tier: 'master' },
  { label: 'Configurações', path: '/comunidade/configuracoes', icon: Settings, tier: 'master' },
]

const mobileItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Feed', path: '/comunidade/feed', icon: MessageSquareText },
  { label: 'Eventos', path: '/comunidade/eventos', icon: CalendarDays },
  { label: 'Ranking', path: '/comunidade/ranking', icon: Trophy },
  { label: 'Assistente', path: '/comunidade/assistente', icon: Sparkles },
]

/**
 * Só renderiza o conteúdo quando o navegador oferece instalação do PWA
 * (beforeinstallprompt disponível) — escondido quando já está instalado/standalone.
 */
function PwaInstallGate({ children }: { children: React.ReactNode }) {
  const { canInstall } = usePwaInstall()
  if (!canInstall) return null
  return <>{children}</>
}

function matchesPath(pathname: string, path: string, exact?: boolean) {
  return exact ? pathname === path : pathname.startsWith(path)
}

export default function Layout() {
  const { user, loading, logout } = useAuth()
  const { toast } = useToast()
  // Filtro server-side do subscribe: o usuário logado só recebe as PRÓPRIAS
  // notificações (recipient = auth id). Memoizado para o effect não re-subscrever.
  const notificationFilter = useMemo(() => (user?.id ? `user = "${user.id}"` : ''), [user?.id])
  const location = useLocation()
  const navigate = useNavigate()
  const { isDark: dark, toggleTheme } = usePortalTheme()
  const [menuLayout, setMenuLayout] = useState<MenuLayoutPreference>(getStoredMenuLayout)

  const permissions = useMemo(() => getUserPermissions(user), [user])

  const [convidarModalOpen, setConvidarModalOpen] = useState(false)
  const { config: portalGlobalConfig } = usePortalConfig()

  // Ordem salva no painel /portais → Edição Avançada → aba Abas (portal_config
  // em app_settings). Itens sem correspondência ficam no fim, na ordem original.
  const navItems = useMemo(() => {
    const allowed = ALL_NAV_ITEMS.filter((item) => {
      if (item.tier === 'comum') return true
      if (item.tier === 'premium') return permissions.isPremium
      if (item.tier === 'professor') return permissions.isProfessor
      if (item.tier === 'vendedor') return permissions.isVendedor
      if (item.tier === 'master') return permissions.isAdminMaster
      return false
    })
    const orderMap = new Map<string, number>()
    let maxOrder = 0
    for (const nav of portalGlobalConfig?.navigation ?? []) {
      orderMap.set(nav.path, nav.order ?? 0)
      maxOrder = Math.max(maxOrder, nav.order ?? 0)
    }
    if (orderMap.size === 0) return allowed
    return [...allowed].sort((a, b) => {
      const oa = orderMap.get(a.path) ?? maxOrder + 1
      const ob = orderMap.get(b.path) ?? maxOrder + 1
      return oa - ob
    })
  }, [permissions, portalGlobalConfig])

  // Barra inferior mobile (<640px): as 5 abas principais respeitando rótulo e
  // visibilidade salvos em portal_config (aba Abas do painel /portais).
  const mobileNavItems = useMemo(() => {
    return mobileItems
      .map((item) => {
        const custom = portalGlobalConfig?.navigation?.find((n) => n.path === item.path)
        if (custom && custom.visible === false) return null
        return { ...item, label: custom?.label || item.label }
      })
      .filter((item): item is (typeof mobileItems)[number] => item !== null)
  }, [portalGlobalConfig])

  // Navegação mobile avançada: cor de destaque salva na aba Aparência
  const mobileAccentColor = portalGlobalConfig?.appearance?.accentColor || undefined
>>>>>>>
>>>>>>>

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [fabOpen, setFabOpen] = useState(false)

  // Ouvinte global para o atalho Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandPaletteOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const handler = () => {
      setMenuLayout(getStoredMenuLayout())
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  useEffect(() => {
    if (!user) return
    void listNotifications()
      .then((result) => setNotifications(result.items))
      .catch(() => setNotifications([]))
  }, [user])

  useRealtime<NotificationRecord>(
    'notifications',
    (event) => {
      setNotifications((current) => {
        if (event.action === 'delete') return current.filter((item) => item.id !== event.record.id)
        const without = current.filter((item) => item.id !== event.record.id)
        return [event.record, ...without].slice(0, 8)
      })

      // Se for uma nova notificação in-app para o usuário logado, disparar Web Push com rota inteligente
      if (event.action === 'create' && event.record.user === user?.id) {
        const title = event.record.title || ''
        const body = event.record.body || ''
        // Toast in-app imediato (além do Web Push) — compartilhamento de quadro e demais avisos.
        toast({
          title: title || 'Nova notificação',
          description: body || 'Você recebeu um novo aviso na Comunidade MudarCurso.',
        })
        let targetUrl = '/comunidade'

        if (title.includes('Pedido de Conexão') || title.includes('Amizade')) {
          targetUrl = '/comunidade/membros?aba=solicitacoes'
        } else if (title.includes('Duelo') || body.includes('Duelo')) {
          targetUrl = '/comunidade/membros?aba=duelos'
        } else if (title.includes('Grupo') || body.includes('grupo')) {
          targetUrl = '/comunidade/grupos'
        } else if (title.includes('Simulado') || title.includes('Desafio')) {
          targetUrl = '/comunidade/simulado'
        } else if (
          title.includes('publicação') ||
          title.includes('comentário') ||
          title.includes('Feed')
        ) {
          targetUrl = '/comunidade/feed'
        } else if (title.includes('Evento') || title.includes('evento')) {
          targetUrl = '/comunidade/eventos'
        }

        showPushNotification(event.record.title, {
          body: event.record.body || 'Você tem uma nova notificação na Comunidade MudarCurso.',
          icon: '/og-image.png',
          url: targetUrl,
        })
      }
    },
    Boolean(user),
    // Filtro server-side: chegam somente notificações do próprio usuário.
    notificationFilter || undefined,
  )

  // Realtime para novos eventos criados na comunidade -> disparar push
  useRealtime<EventRecord>(
    'events',
    (event) => {
      if (event.action === 'create') {
        showPushNotification(`📅 Novo evento: ${event.record.title}`, {
          body: `Um novo encontro foi agendado para ${event.record.date}. Garanta sua vaga!`,
          icon: '/og-image.png',
          url: '/comunidade/eventos',
        })
      }
    },
    Boolean(user),
  )

  // Realtime para novas solicitações de amizade diretamente na coleção friendships
  useRealtime<FriendshipRecord>(
    'friendships',
    (event) => {
      if (!user) return
      if (
        event.action === 'create' &&
        event.record.target === user.id &&
        event.record.status === 'pending'
      ) {
        showPushNotification('🤝 Novo Pedido de Conexão!', {
          body: 'Um colega enviou uma solicitação de amizade para você disputar o Duelo de XP!',
          icon: '/og-image.png',
          url: '/comunidade/membros?aba=solicitacoes',
        })
      } else if (
        event.action === 'update' &&
        event.record.requester === user.id &&
        event.record.status === 'accepted'
      ) {
        showPushNotification('🎉 Amizade Aceita no Duelo!', {
          body: 'Sua solicitação foi aceita! O Duelo de XP semanal já está valendo.',
          icon: '/og-image.png',
          url: '/comunidade/membros?aba=duelos',
        })
      }
    },
    Boolean(user),
  )

  // Realtime para posts onde o usuário é mencionado -> disparar push
  useRealtime<PostRecord>(
    'posts',
    (event) => {
      if (event.action === 'create' && user) {
        const content = event.record.content || ''
        const userNameClean = (user.name || '').toLowerCase().replace(/\s+/g, '')
        const userFirstName = (user.name || '').toLowerCase().split(' ')[0]
        const hasMention =
          content.toLowerCase().includes(`@${userFirstName}`) ||
          content.toLowerCase().includes(`@${userNameClean}`)

        if (hasMention && event.record.author !== user.id) {
          showPushNotification('Você foi mencionado em um post! 💬', {
            body: content.length > 90 ? `${content.slice(0, 87)}...` : content,
            icon: '/og-image.png',
            url: '/comunidade/feed',
          })
        }
      }
    },
    Boolean(user),
  )

  const unread = useMemo(() => notifications.filter((item) => !item.read).length, [notifications])

  const searchParams = new URLSearchParams(location.search)
  const isEmbed = searchParams.get('embed') === '1' || searchParams.get('embed') === 'true'

  if (loading)
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <span className="h-9 w-9 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
      </div>
    )

  // Rotas públicas que podem ser acessadas por visitantes sem login
  const isPublicRoute =
    location.pathname === '/comunidade/feed' ||
    location.pathname === '/comunidade/eventos' ||
    location.pathname === '/comunidade/ranking' ||
    location.pathname === '/comunidade/conquistas'

  // Se o usuário não estiver logado e não for embed nem rota pública, redirecionar para /login
  if (!user && !isEmbed && !isPublicRoute)
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />

  // Se estiver em modo embed (?embed=1), renderiza apenas o conteúdo do Outlet sem navbar, header, footer nem FAB
  if (isEmbed) {
    return (
      <div className="min-h-screen bg-transparent text-foreground p-3 sm:p-5">
        <Outlet />
      </div>
    )
  }

  const readNotification = async (item: NotificationRecord) => {
    if (!item.read) {
      const prevList = notifications
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === item.id ? { ...notification, read: true } : notification,
        ),
      )
      try {
        await markNotificationRead(item.id)
      } catch (err) {
        console.error('Erro ao marcar notificação como lida no banco:', err)
        setNotifications(prevList)
      }
    }

    // Se a notificação tiver campo link direto (ou no body com [origem:...]), navega até o destino
    const directLink = (item as unknown as { link?: string }).link
    if (directLink) {
      navigate(directLink)
      return
    }

    // Extrai origem se existir [origem:/caminho] e redireciona
    const match = item.body?.match(/\[origem:([^\]]+)\]/)
    if (match && match[1]) {
      navigate(match[1])
    }
  }

  const quickActions = user
    ? [
        { label: 'Sala do Aluno (MudarCurso)', icon: GraduationCap, path: '/aluno' },
        { label: 'Playbook - Método MUDAR', icon: BookOpen, path: '/aluno/playbook' },
        { label: 'Primeiros Passos (Onboarding)', icon: Sparkles, path: '/aluno/onboarding' },
        { label: 'Central do Aluno', icon: LayoutDashboard, path: '/dashboard' },
        { label: 'Vendas & CRM (Conversão)', icon: Store, path: '/gestao?tab=portal-vendas' },
        { label: 'Painel do Consultor', icon: Briefcase, path: '/consultor' },
        { label: 'Matrículas Presenciais', icon: GraduationCap, path: '/gestao?tab=matriculas' },
        { label: 'Gestão de Turmas & Ao Vivo', icon: Sparkles, path: '/gestao' },
        { label: 'Ir para Sala de Aula', icon: GraduationCap, path: '/comunidade/sala-de-aula' },
        { label: 'Fazer Simulado & Ganhar XP', icon: Zap, path: '/comunidade/simulado' },
        { label: 'Séries Temáticas', icon: Layers, path: '/series' },
        { label: 'Materiais de Apoio (PDFs)', icon: FileDown, path: '/comunidade/materiais' },
        { label: 'Carreiras (114 Profissões)', icon: Briefcase, path: '/comunidade/carreiras' },
        { label: 'Calendário Unificado', icon: CalendarDays, path: '/comunidade/calendario' },
        {
          label: 'Convidar Amigos (+20 XP bônus)',
          icon: Gift,
          onClick: () => setConvidarModalOpen(true),
        },
        { label: 'Painel de Indicações', icon: UserPlus, path: '/comunidade/indicacoes' },
        { label: 'Meus Certificados', icon: Award, path: '/comunidade/certificados' },
        { label: 'Planner 360', icon: Target, path: '/comunidade' },
        { label: 'Nova publicação', icon: MessageSquareText, path: '/comunidade/feed?criar=1' },
        { label: 'Registrar humor', icon: Compass, path: '/comunidade/humor?registrar=1' },
      ]
    : [
        { label: 'Criar conta grátis', icon: UserPlus, path: '/login?mode=signup' },
        { label: 'Entrar na comunidade', icon: User, path: '/login?mode=login' },
        { label: 'Feed da Comunidade', icon: MessageSquareText, path: '/comunidade/feed' },
        { label: 'Ranking Público', icon: Trophy, path: '/comunidade/ranking' },
        { label: 'Vitrine de Conquistas', icon: BookOpenCheck, path: '/comunidade/conquistas' },
        { label: 'Eventos da Comunidade', icon: CalendarDays, path: '/comunidade/eventos' },
        { label: 'Validar Certificado', icon: FileCheck2, path: '/validar' },
      ]

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <a href="#main-content" className="skip-link">
        Pular para o conteúdo principal
      </a>
      <header className="app-header">
        <div className="header-inner">
          <Link
            to="/comunidade"
            className="group flex shrink-0 items-center gap-2 transition focus:outline-hidden pr-2"
            aria-label="Portal MudarCurso.com.br"
          >
            <BrandLogo variant="responsive" size="md" interactive={true} />
          </Link>

          {/* Navegação Desktop completa (≥1024px) no topo, visível e centrada */}
          <nav className="desktop-nav" aria-label="Navegação principal">
            {navItems.map((item) => {
              // Verifica se o item foi renomeado ou ocultado pelo Admin Master em portal_config
              const customNav = portalGlobalConfig?.navigation?.find((n) => n.path === item.path)
              if (customNav && customNav.visible === false) return null
              const displayLabel = customNav?.label || item.label

              const Icon = item.icon
              const active = !item.external && matchesPath(location.pathname, item.path, item.exact)
              const className = cn('nav-pill', active && 'active')
              const handleNavClick = () => {
                trackNavigationClick(displayLabel, item.path)
              }
              return item.external ? (
                <a
                  key={item.label}
                  href={item.path}
                  onClick={handleNavClick}
                  className={className}
                  title={displayLabel}
                >
                  <Icon />
                  <span className="truncate">{displayLabel}</span>
                  {item.badge && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-black bg-pink-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.path}
                  onClick={handleNavClick}
                  className={className}
                  title={displayLabel}
                >
                  <Icon />
                  <span className="truncate">{displayLabel}</span>
                  {item.badge && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-black bg-pink-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Chips horizontalmente roláveis com scroll-snap e indicador de fade nas bordas (<1024px) */}
          <div className="relative hidden sm:flex lg:hidden min-w-0 flex-1 items-center overflow-hidden">
            <nav
              className="scroll-fade-mask flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto px-3 py-1 scroll-smooth snap-x snap-mandatory scrollbar-none"
              aria-label="Navegação em chips roláveis"
            >
              {navItems.map((item) => {
                const Icon = item.icon
                const active =
                  !item.external && matchesPath(location.pathname, item.path, item.exact)
                return (
                  <Link
                    key={item.label}
                    to={item.path}
                    className={cn(
                      'snap-start flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition duration-150 ease-out whitespace-nowrap touch-manipulation',
                      active
                        ? 'bg-violet-600 text-white shadow-xs'
                        : 'bg-white/80 text-muted-foreground hover:bg-white hover:text-foreground border border-violet-100/70 dark:border-violet-900/40 dark:bg-card/80 dark:hover:bg-card',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="header-actions">
            {/* Botão de Busca / Paleta de Comandos (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-50 dark:bg-white/5 border border-violet-200/70 dark:border-violet-900/40 text-xs font-bold text-muted-foreground hover:text-foreground hover:border-violet-400 transition duration-150 ease-out shadow-2xs"
              title="Abrir busca e comandos (Ctrl+K)"
              aria-label="Abrir busca e comandos (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <span className="hidden sm:inline text-[11px] font-semibold">Buscar...</span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.2 rounded bg-white dark:bg-zinc-900 border border-violet-200 dark:border-violet-800 text-[10px] font-mono font-bold text-violet-700 dark:text-violet-300">
                ⌘K
              </kbd>
            </button>

            {/* Botão PWA no Header (só aparece quando o navegador permite instalar; some quando já instalado) */}
            <PwaInstallGate>
              <PwaInstallButton variant="header" />
            </PwaInstallGate>

            {/* Controle de Acessibilidade (Cores + Fonte) */}
            <AccessibilityQuickControl />

            {/* Customizador de Tema Completo (Modo Claro/Escuro/Sistema + Cores) */}
            <ThemeCustomizer align="end" variant="button" />

            {user && (
              <Popover
                onOpenChange={(isOpen) => {
                  if (isOpen && unread > 0) {
                    // Ao abrir a central de notificações, marca localmente e persiste no backend
                    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
                    void markAllNotificationsAsRead(user?.id)
                  }
                }}
              >
                <PopoverTrigger asChild>
                  <button
                    className={cn(
                      'icon-button relative transition-all duration-150 ease-out',
                      unread > 0 &&
                        'text-violet-600 dark:text-violet-400 ring-2 ring-violet-400/40 bg-violet-50/80 dark:bg-violet-950/40',
                    )}
                    aria-label={`${unread} notificações não lidas`}
                  >
                    <Bell className={cn('h-5 w-5', unread > 0 && 'animate-wiggle')} />
                    {unread > 0 && (
                      <span
                        className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-pink-600 px-1 text-[10px] font-black text-white shadow-md ring-2 ring-background animate-in zoom-in-75 duration-200"
                        title={`${unread} notificações não lidas`}
                      >
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="w-[340px] overflow-hidden rounded-[22px] border-violet-100 p-0 dark:border-violet-900"
                >
                  <div className="border-b border-violet-100 px-5 py-4 dark:border-violet-900">
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold">Notificações</h3>
                      <div className="flex items-center gap-2">
                        {unread > 0 && (
                          <span className="soft-badge">
                            {unread} nova{unread === 1 ? '' : 's'}
                          </span>
                        )}
                        {unread > 0 && (
                          <button
                            type="button"
                            onClick={async () => {
                              setNotifications((current) =>
                                current.map((item) => ({ ...item, read: true })),
                              )
                              await markAllNotificationsAsRead(user?.id)
                            }}
                            className="text-[11px] font-black text-violet-600 hover:text-violet-800 dark:text-violet-400 hover:underline"
                          >
                            Marcar todas como lidas
                          </button>
                        )}
                      </div>
                    </div>
                    {/* 3 Estados Visuais de Permissão Push (default, granted, denied) */}
                    {isPushSupported() && (
                      <div className="mt-2.5 rounded-xl border p-2.5 text-xs">
                        {getPushPermission() === 'default' && (
                          <div className="bg-violet-50/80 dark:bg-violet-950/30 p-2 rounded-lg border border-violet-200/50 space-y-1.5">
                            <p className="text-[11px] font-bold leading-tight text-violet-700 dark:text-violet-300">
                              🔔 Ative notificações push no navegador para receber avisos em tempo
                              real.
                            </p>
                            <button
                              onClick={async () => {
                                const ok = await requestPushPermission()
                                if (ok) {
                                  showPushNotification('Notificações push ativadas! 🎉', {
                                    body: 'Você receberá avisos da Comunidade MudarCurso em tempo real.',
                                  })
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-md bg-violet-600 text-white hover:bg-violet-700 transition"
                            >
                              Ativar notificações push
                            </button>
                          </div>
                        )}

                        {getPushPermission() === 'granted' && (
                          <div className="bg-emerald-50/80 dark:bg-emerald-950/30 p-2 rounded-lg border border-emerald-200/50 flex items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                                ✓ Notificações push ativadas
                              </span>
                              <span className="text-[9px] text-muted-foreground block">
                                Avisos de aulas, certificados e mensagens.
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                setPushEnabledByUser(false)
                                showPushNotification('Push desativado localmente.', {
                                  body: 'Você pode reativar nas configurações.',
                                })
                              }}
                              className="text-[9px] font-semibold text-muted-foreground hover:text-rose-500 underline"
                              title="Silenciar push"
                            >
                              Desativar
                            </button>
                          </div>
                        )}

                        {getPushPermission() === 'denied' && (
                          <div className="bg-amber-50/80 dark:bg-amber-950/30 p-2 rounded-lg border border-amber-200/50 space-y-1">
                            <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 block">
                              ⚠️ Notificações bloqueadas pelo navegador
                            </span>
                            <span className="text-[9px] text-muted-foreground block leading-tight">
                              Para reativar: clique no ícone de cadeado/ajustes ao lado da URL no
                              navegador e altere &ldquo;Notificações&rdquo; para
                              &ldquo;Permitir&rdquo;.
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="max-h-80 overflow-auto p-2">
                    <div className="p-2 border-b border-violet-100/60 dark:border-violet-900/40 flex items-center justify-between gap-1">
                      <Link
                        to="/comunidade/notificacoes"
                        className="flex-1 flex items-center justify-between px-3 py-1.5 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-xs font-black text-violet-700 dark:text-violet-300 hover:bg-violet-100 transition"
                      >
                        <span className="flex items-center gap-1.5">
                          <Bell className="h-3.5 w-3.5" />
                          Ver todas e preferências
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 -rotate-90" />
                      </Link>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="p-7 text-center text-sm text-muted-foreground">
                        Tudo tranquilo por aqui ✨
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => void readNotification(item)}
                          className={cn(
                            'notification-item text-left w-full cursor-pointer hover:bg-violet-50/70 dark:hover:bg-white/5 transition rounded-xl p-2.5 flex items-start gap-2.5',
                            !item.read &&
                              'unread bg-violet-50/60 dark:bg-violet-950/30 border-l-2 border-violet-600',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-1 h-2 w-2 shrink-0 rounded-full',
                              item.type === 'goal_created' ||
                                item.title?.toLowerCase().includes('meta definida')
                                ? 'bg-cyan-500 ring-2 ring-cyan-200 dark:ring-cyan-900'
                                : item.type === 'goal_achieved' ||
                                    item.title?.toLowerCase().includes('meta concluída')
                                  ? 'bg-emerald-500 ring-2 ring-emerald-200 dark:ring-emerald-900'
                                  : item.type === 'goal_near_deadline' ||
                                      item.title?.toLowerCase().includes('prazo da meta')
                                    ? 'bg-amber-500 ring-2 ring-amber-200 dark:ring-amber-900'
                                    : item.title?.toLowerCase().includes('curti')
                                      ? 'bg-rose-500 ring-2 ring-rose-200 dark:ring-rose-900'
                                      : item.title?.toLowerCase().includes('coment')
                                        ? 'bg-blue-500 ring-2 ring-blue-200 dark:ring-blue-900'
                                        : 'bg-violet-500',
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <strong className="block text-xs font-black text-foreground flex items-center gap-1.5">
                              <span>{item.title}</span>
                              {!item.read && (
                                <span className="inline-block text-[9px] font-black uppercase text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/60 px-1.5 py-0.2 rounded-full">
                                  Novo
                                </span>
                              )}
                            </strong>
                            <small className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                              {item.body?.replace(/\s*\[origem:[^\]]+\]/, '')}
                            </small>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            )}

            {/* Botão de Convidar Amigos no Header (apenas para logados) */}
            {user && (
              <button
                onClick={() => setConvidarModalOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-black shadow-xs hover:opacity-95 transition duration-150 ease-out"
                title="Convidar amigos e compartilhar seu código"
              >
                <Gift className="h-3.5 w-3.5 text-amber-300" />
                <span>Convidar</span>
              </button>
            )}

            {user ? (
              <>
                <Link
                  to="/comunidade/configuracoes"
                  className="icon-button hidden sm:inline-flex"
                  aria-label="Configurações"
                >
                  <Settings />
                </Link>

                <Popover>
                  <PopoverTrigger asChild>
                    <button className="profile-button" aria-label="Menu do perfil">
                      <MemberAvatar user={user} size="sm" />
                      <span className="hidden xl:block">
                        {user.name?.split(' ')[0] || 'Perfil'}
                      </span>
                      <ChevronDown className="hidden h-3 w-3 xl:block" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    className="w-56 rounded-[20px] border-violet-100 p-2 dark:border-violet-900"
                  >
                    <div className="border-b border-violet-100 p-3 dark:border-violet-900">
                      <div className="flex items-center justify-between gap-1">
                        <strong className="block truncate">{user.name}</strong>
                        <RoleBadge user={user} size="sm" showIcon={false} />
                      </div>
                      <small className="text-muted-foreground">
                        Nível {user.level || 1} · {user.xp_total || 0} XP
                      </small>
                    </div>
                    <Link
                      className="popover-menu-item text-violet-600 dark:text-violet-400 font-black"
                      to="/aluno"
                    >
                      <GraduationCap className="h-4 w-4 text-violet-600" />
                      Sala do Aluno
                    </Link>
                    <Link
                      className="popover-menu-item text-violet-600 dark:text-violet-400 font-extrabold"
                      to="/aluno/playbook"
                    >
                      <BookOpen className="h-4 w-4 text-violet-600" />
                      Playbook Método MUDAR
                    </Link>
                    <Link
                      className="popover-menu-item text-violet-600 dark:text-violet-400 font-extrabold"
                      to="/aluno/onboarding"
                    >
                      <Sparkles className="h-4 w-4 text-violet-600" />
                      Primeiros Passos
                    </Link>
                    <Link
                      className="popover-menu-item text-muted-foreground font-extrabold"
                      to="/dashboard"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Central do Aluno
                    </Link>
                    <button
                      type="button"
                      className="popover-menu-item text-pink-600 dark:text-pink-400 font-extrabold w-full text-left"
                      onClick={() => setConvidarModalOpen(true)}
                    >
                      <Gift className="h-4 w-4" />
                      Convidar Amigos (+20 XP)
                    </button>
                    <Link
                      className="popover-menu-item text-violet-600 dark:text-violet-400 font-extrabold"
                      to="/comunidade/perfil"
                    >
                      <User className="h-4 w-4" />
                      Meu Perfil
                    </Link>
                    <Link
                      className="popover-menu-item font-extrabold"
                      to="/comunidade/notificacoes"
                    >
                      <Bell className="h-4 w-4 text-violet-500" />
                      Central de Notificações
                      {unread > 0 && (
                        <span className="ml-auto inline-flex items-center justify-center min-w-5 h-5 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 px-1.5 text-[10px] font-black text-white">
                          {unread > 99 ? '99+' : unread}
                        </span>
                      )}
                    </Link>
                    <Link className="popover-menu-item" to="/comunidade/minha-conta">
                      <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                      Minha Conta
                    </Link>
                    {(getUserPermissions(user).isProfessor ||
                      getUserPermissions(user).isAdminMaster) && (
                      <Link
                        className="popover-menu-item text-violet-600 dark:text-violet-400 font-extrabold"
                        to="/instructor"
                      >
                        <Sparkles className="h-4 w-4" />
                        Painel do Instrutor
                      </Link>
                    )}
                    {(getUserPermissions(user).isVendedor ||
                      getUserPermissions(user).isAdminMaster) && (
                      <Link
                        className="popover-menu-item text-violet-600 dark:text-violet-400 font-extrabold"
                        to="/consultor"
                      >
                        <Briefcase className="h-4 w-4" />
                        Painel do Consultor
                      </Link>
                    )}
                    {getUserPermissions(user).isAdminMaster && (
                      <>
                        <Link
                          className="popover-menu-item text-violet-600 dark:text-violet-400 font-black"
                          to="/central"
                        >
                          <Sparkles className="h-4 w-4 text-pink-500" />
                          Central de Comando
                        </Link>
                        <Link
                          className="popover-menu-item text-violet-600 dark:text-violet-400 font-extrabold"
                          to="/comunidade/admin?tab=landing-pages"
                        >
                          <Rocket className="h-4 w-4" />
                          Páginas que Vendem
                        </Link>
                        <Link
                          className="popover-menu-item text-violet-600 dark:text-violet-400 font-extrabold"
                          to="/comunidade/admin"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Painel Admin Master
                        </Link>
                        <Link
                          className="popover-menu-item text-violet-600 dark:text-violet-400 font-extrabold"
                          to="/comunidade/autorizacoes"
                        >
                          <KeyRound className="h-4 w-4" />
                          Autorizações
                        </Link>
                      </>
                    )}
                    <div className="px-2 py-1.5 my-1 border-t border-b border-violet-100 dark:border-violet-900/60">
                      <PwaInstallButton variant="sidebar" showWhenInstalled={true} />
                    </div>
                    <ThemeCustomizer variant="menu-item" align="end" />
                    <Link className="popover-menu-item" to="/comunidade/configuracoes">
                      <Settings />
                      Configurações
                    </Link>
                    <button
                      className="popover-menu-item text-red-500"
                      onClick={() => {
                        logout()
                        navigate('/login')
                      }}
                    >
                      <LogOut />
                      Sair
                    </button>
                  </PopoverContent>
                </Popover>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to={`/login?mode=login`}
                  state={{ from: location.pathname + location.search }}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold text-foreground hover:bg-violet-50 dark:hover:bg-white/5 transition"
                >
                  Entrar
                </Link>
                <Link
                  to={`/login?mode=signup`}
                  state={{ from: location.pathname + location.search }}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-black shadow-xs hover:opacity-95 transition"
                >
                  Criar conta
                </Link>
              </div>
            )}

            <Sheet>
              <SheetTrigger asChild>
                <button className="icon-button desktop-menu-button" aria-label="Abrir menu">
                  <Menu />
                </button>
              </SheetTrigger>
              <SheetContent className="border-violet-100 dark:border-violet-900">
                <SheetHeader>
                  <SheetTitle>Mais opções</SheetTitle>
                </SheetHeader>
                <div className="mt-6 grid gap-2">
                  {navItems.map((item) =>
                    item.external ? (
                      <a className="sheet-nav-item" href={item.path} key={item.label}>
                        <item.icon />
                        {item.label}
                      </a>
                    ) : (
                      <Link className="sheet-nav-item" to={item.path} key={item.label}>
                        <item.icon />
                        {item.label}
                      </Link>
                    ),
                  )}
                  <Link
                    className="sheet-nav-item font-bold text-violet-600 dark:text-violet-400"
                    to="/dashboard"
                  >
                    <LayoutDashboard />
                    Central do Aluno
                  </Link>
                  {(getUserPermissions(user).isProfessor ||
                    getUserPermissions(user).isAdminMaster) && (
                    <Link
                      className="sheet-nav-item text-violet-600 font-bold dark:text-violet-400"
                      to="/instructor"
                    >
                      <Sparkles />
                      Painel do Instrutor
                    </Link>
                  )}
                  <Link className="sheet-nav-item" to="/gestao">
                    <Sparkles />
                    Gestão de Turmas & Ao Vivo
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/sala-de-aula">
                    <GraduationCap className="h-4 w-4" />
                    Sala de Aula (Cursos)
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/trilhas">
                    <Compass className="h-4 w-4" />
                    Trilhas de Aprendizado
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/certificados">
                    <Award className="h-4 w-4" />
                    Certificados Emitidos
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/materiais">
                    <FileDown />
                    Materiais para Download
                  </Link>
                  <Link
                    className="sheet-nav-item font-black text-violet-700 dark:text-violet-300"
                    to="/carreiras-criativas"
                  >
                    <Sparkles className="text-pink-500" />
                    Carreiras Criativas (Landing)
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/carreiras">
                    <Briefcase />
                    Carreiras & 114 Profissões
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/calendario">
                    <CalendarDays />
                    Calendário Unificado
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/indicacoes">
                    <UserPlus />
                    Indicações (Ganhe XP)
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade">
                    <Target />
                    Planner 360
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/conquistas">
                    <BookOpenCheck />
                    Conquistas e Crachás
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/humor">
                    <Compass />
                    Registro de Humor
                  </Link>
                  <Link className="sheet-nav-item" to="/comunidade/membros">
                    <Users />
                    Membros & Duelo de XP
                  </Link>
                  <div className="my-2 pt-1">
                    <PwaInstallButton variant="sidebar" showWhenInstalled={true} />
                  </div>
                  {getUserPermissions(user).isAdminMaster && (
                    <>
                      <Link
                        className="sheet-nav-item text-violet-600 font-black dark:text-violet-400"
                        to="/central"
                      >
                        <Sparkles className="text-pink-500" />
                        Central de Comando
                      </Link>
                      <Link
                        className="sheet-nav-item text-violet-600 font-black dark:text-violet-400"
                        to="/comunidade/admin?tab=landing-pages"
                      >
                        <Rocket />
                        Páginas que Vendem
                      </Link>
                      <Link
                        className="sheet-nav-item text-violet-600 font-black dark:text-violet-400"
                        to="/comunidade/admin"
                      >
                        <ShieldCheck />
                        Painel Admin Master
                      </Link>
                      <Link
                        className="sheet-nav-item min-h-[44px] text-violet-600 font-black dark:text-violet-400"
                        to="/comunidade/autorizacoes"
                      >
                        <KeyRound />
                        Autorizações
                      </Link>
                    </>
                  )}
                  {!user && (
                    <div className="mt-4 pt-4 border-t border-violet-100 dark:border-violet-900/60 flex flex-col gap-2">
                      <Link
                        to="/login?mode=signup"
                        className="w-full text-center py-2.5 rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 text-white font-black text-sm shadow-sm"
                      >
                        Criar conta grátis
                      </Link>
                      <Link
                        to="/login?mode=login"
                        className="w-full text-center py-2.5 rounded-2xl border border-violet-200 dark:border-violet-800 font-bold text-sm hover:bg-violet-50 dark:hover:bg-white/5"
                      >
                        Entrar na conta
                      </Link>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main id="main-content" className="app-main">
        <div className="flex w-full items-start gap-0 sm:gap-3">
          {/* Tablet (641px–1024px): rail lateral compacto somente com ícones que expande no hover/toque com rótulos */}
          <aside
            className="group/rail hidden sm:flex lg:hidden flex-col w-14 hover:w-56 shrink-0 sticky top-20 self-start p-2 mr-2 rounded-2xl border border-violet-100 bg-white/95 shadow-md transition-all duration-200 ease-out z-30 dark:border-[#2e285d] dark:bg-[#1E1B4B]/95 overflow-hidden"
            aria-label="Rail lateral tablet"
          >
            <div className="flex flex-col gap-1 max-h-[calc(100vh-140px)] overflow-y-auto scrollbar-none">
              {navItems.map((item) => {
                const Icon = item.icon
                const active =
                  !item.external && matchesPath(location.pathname, item.path, item.exact)
                return item.external ? (
                  <a
                    key={item.label}
                    href={item.path}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-bold transition duration-150 ease-out whitespace-nowrap',
                      'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
                    )}
                    title={item.label}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="opacity-0 group-hover/rail:opacity-100 transition-opacity duration-200">
                      {item.label}
                    </span>
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    to={item.path}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-bold transition duration-150 ease-out whitespace-nowrap',
                      active
                        ? 'bg-violet-600 text-white shadow-xs font-black'
                        : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
                    )}
                    title={item.label}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="opacity-0 group-hover/rail:opacity-100 transition-opacity duration-200">
                      {item.label}
                    </span>
                  </Link>
                )
              })}
            </div>
          </aside>

          {/* Menu Lateral Desktop quando layout "lateral" estiver ativo */}
          <aside className="app-layout-sidebar-container" aria-label="Menu Lateral Vertical">
            <div className="px-3 py-2 border-b border-violet-100/60 dark:border-violet-900/40 mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Navegação Principal
              </span>
            </div>
            <div className="flex flex-col gap-1 max-h-[calc(100vh-140px)] overflow-y-auto scrollbar-none pr-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const active =
                  !item.external && matchesPath(location.pathname, item.path, item.exact)
                return item.external ? (
                  <a
                    key={item.label}
                    href={item.path}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl px-3 py-2 text-xs font-extrabold transition duration-150 ease-out',
                      'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    to={item.path}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl px-3 py-2 text-xs font-extrabold transition duration-150 ease-out',
                      active
                        ? 'bg-violet-600 text-white shadow-xs font-black'
                        : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <Outlet />
          </div>
        </div>
      </main>

      {/* Faixa de Newsletter Inserida pelo Admin Master nas Rotas Configuradas */}
      <NewsletterBand />

      {/* Popup de Captura / Exit Intent para Visitantes nas Rotas Configuradas */}
      <ExitIntentPopup />

      {/* Paleta de Comandos Global (Ctrl+K / Cmd+K) */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        toggleTheme={toggleTheme}
        isDark={dark}
      />

      <footer className="mx-auto w-full max-w-[1500px] border-t border-violet-100 dark:border-[#2e285d] px-4 sm:px-6 py-6 text-xs text-muted-foreground">
        {/* Bloco Funcional de Assinatura de Newsletter no Rodapé do Portal */}
        <FooterNewsletterSubscription />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-center md:text-left">
            <Link to="/comunidade" className="inline-flex items-center focus:outline-hidden">
              <BrandLogo variant="horizontal" size="sm" interactive={true} />
            </Link>
            <div className="flex items-center gap-2 pl-2 border-l border-violet-200 dark:border-[#38316c] font-semibold text-[11px]">
              <span className="font-display font-black text-foreground tracking-tight">
                {portalGlobalConfig?.identity?.portalName || BRAND_INFO.name}
              </span>
              <span>·</span>
              <span className="text-[#C4B5FD] font-medium hidden sm:inline">
                {portalGlobalConfig?.identity?.footerText ||
                  portalGlobalConfig?.identity?.tagline ||
                  BRAND_INFO.tagline}
              </span>
              <span className="hidden sm:inline">·</span>
              <a
                href={`mailto:${portalGlobalConfig?.identity?.contactEmail || BRAND_INFO.contactEmail}`}
                className="inline-flex items-center gap-1 font-bold text-[#7C3AED] dark:text-[#C4B5FD] hover:underline"
              >
                <Mail className="h-3 w-3" />
                {portalGlobalConfig?.identity?.contactEmail || BRAND_INFO.contactEmail}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
            <Link
              to="/portais"
              className="font-black text-[#7C3AED] dark:text-[#C4B5FD] hover:underline"
            >
              Portais
            </Link>
            <span>·</span>
            <Link
              to="/catalogo"
              className="font-black text-[#7C3AED] dark:text-[#C4B5FD] hover:underline"
            >
              Catálogo de Cursos
            </Link>
            <span>·</span>
            <Link
              to="/curso/serpro"
              className="font-black text-[#7C3AED] dark:text-[#C4B5FD] hover:underline"
            >
              Curso SERPRÓ (R$ 297)
            </Link>
            <span>·</span>
            {/* Página pública de avaliações dos cursos (sem login) */}
            <Link
              to="/avaliacoes"
              className="font-black text-[#7C3AED] dark:text-[#C4B5FD] hover:underline"
            >
              Avaliações dos Cursos
            </Link>
            <span>·</span>
            {/* Página pública de verificação de certificado (sem login) — caminho canônico pedido */}
            <Link to="/verificar-certificado" className="hover:text-[#7C3AED] hover:underline">
              Verificar Certificado
            </Link>
            <span>·</span>
            <a
              href="https://www.mudarcurso.com.br/planner-360.html?v=0"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#7C3AED] hover:underline"
            >
              Conheça o Planner 360
            </a>
          </div>
        </div>
      </footer>

      <div className="fab-wrap">
        {fabOpen && (
          <div className="fab-menu">
            {quickActions.map((item) => (
              <button
                key={item.label}
                onClick={() => {
                  setFabOpen(false)
                  if (item.onClick) {
                    item.onClick()
                  } else if (item.path) {
                    navigate(item.path)
                  }
                }}
              >
                <item.icon />
                {item.label}
              </button>
            ))}
          </div>
        )}
        <button
          className="fab-button"
          onClick={() => setFabOpen((value) => !value)}
          aria-label={fabOpen ? 'Fechar ações rápidas' : 'Abrir ações rápidas'}
        >
          {fabOpen ? <X /> : <Plus />}
        </button>
      </div>

      <ConvidarAmigosModal
        user={user}
        open={convidarModalOpen}
        onOpenChange={setConvidarModalOpen}
      />

      <nav className="mobile-nav" aria-label="Navegação móvel">
        {mobileNavItems.map((item) => {
          const active = matchesPath(location.pathname, item.path)
          return (
            <Link key={item.label} to={item.path} className={cn(active && 'active', 'relative')}>
              <div className="relative inline-flex items-center justify-center">
                <item.icon />
              </div>
              <span>{item.label}</span>
            </Link>
          )
        })}
        <Sheet>
          <SheetTrigger asChild>
            <button type="button">
              <Menu />
              <span>Mais</span>
            </button>
          </SheetTrigger>
          <SheetContent
            side="bottom"
            className="rounded-t-[28px] border-violet-100 pb-[max(2.5rem,env(safe-area-inset-bottom))] max-h-[85vh] overflow-y-auto dark:border-violet-900"
          >
            <SheetHeader>
              <SheetTitle>Explore a Comunidade</SheetTitle>
            </SheetHeader>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {/* Link do Planner 360 (dashboard vive em /comunidade) */}
              <Link className="sheet-nav-item" to="/comunidade">
                <Target />
                Planner 360
              </Link>
              <a
                className="sheet-nav-item"
                href="https://www.mudarcurso.com.br/planner-360.html?v=0"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Compass />
                Planner 360 (Site)
              </a>
              {navItems
                .filter((item) => !mobileNavItems.some((mobile) => mobile.path === item.path))
                .map((item) =>
                  item.external ? (
                    <a className="sheet-nav-item" href={item.path} key={item.label}>
                      <item.icon />
                      {item.label}
                    </a>
                  ) : (
                    <Link className="sheet-nav-item" to={item.path} key={item.label}>
                      <item.icon />
                      {item.label}
                    </Link>
                  ),
                )}
              {(getUserPermissions(user).isProfessor || getUserPermissions(user).isAdminMaster) && (
                <Link
                  className="sheet-nav-item text-violet-600 font-bold dark:text-violet-400"
                  to="/instructor"
                >
                  <Sparkles />
                  Painel do Instrutor
                </Link>
              )}
              {permissions.canAccessManagement && (
                <Link className="sheet-nav-item" to="/gestao">
                  <Sparkles />
                  Gestão
                </Link>
              )}
              <Link className="sheet-nav-item" to="/comunidade/simulado">
                <Zap />
                Simulado (XP)
              </Link>
              {permissions.isPremium && (
                <Link className="sheet-nav-item" to="/comunidade/certificados">
                  <Award />
                  Certificados
                </Link>
              )}
              <Link className="sheet-nav-item" to="/validar">
                <FileCheck2 />
                Validar Certificado
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/ranking">
                <Trophy />
                Ranking
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/recompensas">
                <Gift />
                Recompensas
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/conquistas">
                <BookOpenCheck />
                Conquistas
              </Link>
              {user && (
                <Link className="sheet-nav-item" to="/comunidade/humor">
                  <Compass />
                  Humor
                </Link>
              )}
              <Link className="sheet-nav-item" to="/comunidade/materiais">
                <FileDown />
                Materiais para Download
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/carreiras">
                <Briefcase />
                Carreiras & 114 Profissões
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/calendario">
                <CalendarDays />
                Calendário Unificado
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/indicacoes">
                <UserPlus />
                Indicações (Ganhe XP)
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/membros">
                <UsersRound />
                Membros
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/perfil">
                <User />
                Meu Perfil
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/notificacoes">
                <Bell />
                Central de Notificações
                {unread > 0 && (
                  <span className="ml-auto inline-flex items-center justify-center min-w-5 h-5 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 px-1.5 text-[10px] font-black text-white">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </Link>
              <Link className="sheet-nav-item" to="/comunidade/minha-conta">
                <ShieldCheck />
                Minha Conta
              </Link>
              <div className="col-span-2 my-1 border-t border-violet-100/60 dark:border-violet-900/40 pt-2">
                <ThemeCustomizer variant="inline" />
              </div>
              {permissions.isAdminMaster && (
                <Link className="sheet-nav-item" to="/comunidade/configuracoes">
                  <Settings />
                  Configurações
                </Link>
              )}{' '}
              <div className="col-span-2 my-2">
                <PwaInstallButton variant="sidebar" showWhenInstalled={true} />
              </div>
              {getUserPermissions(user).isAdminMaster && (
                <>
                  <Link
                    className="sheet-nav-item text-violet-600 font-black dark:text-violet-400"
                    to="/central"
                  >
                    <Sparkles className="text-pink-500" />
                    Central de Comando
                  </Link>
                  <Link
                    className="sheet-nav-item min-h-[44px] text-violet-600 font-black dark:text-violet-400"
                    to="/comunidade/admin"
                  >
                    <ShieldCheck />
                    Painel Admin Master
                  </Link>
                  <Link
                    className="sheet-nav-item min-h-[44px] text-violet-600 font-black dark:text-violet-400"
                    to="/comunidade/autorizacoes"
                  >
                    <KeyRound />
                    Autorizações
                  </Link>
                </>
              )}
              {!user && (
                <div className="col-span-2 mt-3 pt-3 border-t border-violet-100 dark:border-violet-900/60 flex gap-2">
                  <Link
                    to="/login?mode=login"
                    className="flex-1 text-center py-2 rounded-2xl border border-violet-200 dark:border-violet-800 font-bold text-xs"
                  >
                    Entrar
                  </Link>
                  <Link
                    to="/login?mode=signup"
                    className="flex-1 text-center py-2 rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 text-white font-black text-xs shadow-sm"
                  >
                    Criar conta
                  </Link>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  )
}
