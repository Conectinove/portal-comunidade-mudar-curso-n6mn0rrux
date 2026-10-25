import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Search,
  Plus,
  LayoutDashboard,
  FileText,
  Globe,
  Mic,
  Users,
  UserCheck,
  Zap,
  Target,
  ShoppingBag,
  Gift,
  CreditCard,
  Share2,
  GitFork,
  HelpCircle,
  Settings,
  ChevronDown,
  Sparkles,
  ExternalLink,
  Wallet,
  Calendar,
  Bell,
  Menu,
  X,
  Sliders,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/AuthContext'
import {
  getCentralSettings,
  type CentralSettings,
  DEFAULT_CENTRAL_SETTINGS,
} from '@/services/centralSettingsService'
import pb from '@/lib/pocketbase/client'
import { cn } from '@/lib/utils'

interface CentralBeehiivLayoutProps {
  children: React.ReactNode
  activeItem?: string // ex: 'painel' | 'boletim' | 'anuncios' | 'configuracoes' | 'site' etc.
  totalSubscribersCount?: number
  hideTopBar?: boolean
  hideSidebar?: boolean
}

export function CentralBeehiivLayout({
  children,
  activeItem = 'painel',
  totalSubscribersCount,
  hideTopBar = false,
  hideSidebar = false,
}: CentralBeehiivLayoutProps) {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [settings, setSettings] = useState<CentralSettings>(DEFAULT_CENTRAL_SETTINGS)
  const [realUsersCount, setRealUsersCount] = useState<number>(totalSubscribersCount ?? 28)
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [askBeeOpen, setAskBeeOpen] = useState(false)
  const [askBeeQuery, setAskBeeQuery] = useState('')

  // Carregar configurações da central e contagem de usuários
  useEffect(() => {
    let isMounted = true
    async function load() {
      try {
        const s = await getCentralSettings()
        if (isMounted) setSettings(s)
      } catch (err) {
        console.warn('CentralSettings load error:', err)
      }

      if (totalSubscribersCount === undefined) {
        try {
          // Contagem real de usuários ativos/inscritos
          const usersRes = await pb.collection('users').getList(1, 1, { requestKey: null })
          if (isMounted && usersRes.totalItems > 0) {
            setRealUsersCount(usersRes.totalItems)
          }
        } catch {
          // fallback
        }
      }
    }
    load()
    return () => {
      isMounted = false
    }
  }, [totalSubscribersCount])

  // Atalhos de teclado (⌘K para focar busca, J para Pergunte a Be...)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const el = document.getElementById('beehiiv-search-input')
        el?.focus()
      } else if (
        e.key.toLowerCase() === 'j' &&
        !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)
      ) {
        e.preventDefault()
        setAskBeeOpen(true)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const publicationName = settings.central_publication_name || 'MudarCurso.com.br'
  const logoUrl = settings.central_logo_url || ''

  interface NavItem {
    id: string
    label: string
    icon: any
    href: string
    badge?: string | null
    external?: boolean
    placeholder?: boolean
  }

  interface NavGroup {
    group: string
    items: NavItem[]
  }

  // Grupos fiéis às capturas de tela do beehiiv
  const navigationGroups: NavGroup[] = [
    {
      group: 'Publicar',
      items: [
        {
          id: 'boletim',
          label: 'Boletim informativo',
          icon: FileText,
          href: '/comunidade/central/posts',
          badge: null,
        },
        {
          id: 'site',
          label: 'Site',
          icon: Globe,
          href: '/home',
          external: true,
        },
        {
          id: 'podcasts',
          label: 'Podcasts',
          icon: Mic,
          href: '/comunidade/central/podcasts',
          placeholder: true,
        },
        {
          id: 'comunidade',
          label: 'Comunidade',
          icon: Users,
          href: '/comunidade',
        },
      ],
    },
    {
      group: 'Público',
      items: [
        {
          id: 'assinantes',
          label: 'Assinantes',
          icon: UserCheck,
          href: '/comunidade/central/assinantes',
          placeholder: true,
        },
        {
          id: 'automacoes',
          label: 'Automações',
          icon: Zap,
          href: '/comunidade/central/automacoes',
          placeholder: true,
        },
      ],
    },
    {
      group: 'Monetizar',
      items: [
        {
          id: 'anuncios',
          label: 'Rede de anúncios',
          icon: Target,
          href: '/comunidade/central/anuncios',
          badge: 'Ganhe R$',
        },
        {
          id: 'produtos',
          label: 'Produtos',
          icon: ShoppingBag,
          href: '/catalogo',
        },
        {
          id: 'recomendacoes-pagas',
          label: 'recomendações pagas',
          icon: Gift,
          href: '/comunidade/central/recomendacoes-pagas',
          placeholder: true,
        },
        {
          id: 'assinaturas',
          label: 'Assinaturas',
          icon: CreditCard,
          href: '/comunidade/central/assinaturas',
          placeholder: true,
        },
      ],
    },
    {
      group: 'Crescer',
      items: [
        {
          id: 'recomendacoes',
          label: 'Recomendações',
          icon: Share2,
          href: '/comunidade/central/recomendacoes',
          placeholder: true,
        },
        {
          id: 'programa-encaminhamento',
          label: 'Programa de encaminhamento',
          icon: GitFork,
          href: '/comunidade/indicacoes',
        },
      ],
    },
  ]

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'D'

  return (
    <div className="min-h-screen bg-[#fcfbfe] dark:bg-[#0c0916] text-foreground flex flex-col antialiased">
      {/* Barra de Topo Global estilo beehiiv (capturas 2 e 3) */}
      {!hideTopBar && (
        <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 shadow-2xs">
          {/* Lado Esquerdo (Mobile trigger + Nome / Logo) */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              to="/comunidade/central"
              className="flex items-center gap-2.5 hover:opacity-90 transition font-black text-sm sm:text-base tracking-tight"
            >
              <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-violet-600 to-pink-600 flex items-center justify-center text-white font-black text-xs shadow-sm shadow-violet-500/20 overflow-hidden">
                {logoUrl ? (
                  <img src={logoUrl} alt={publicationName} className="h-full w-full object-cover" />
                ) : (
                  <span>M</span>
                )}
              </div>
              <span className="truncate max-w-[180px] sm:max-w-none text-foreground font-black">
                {publicationName}
              </span>
            </Link>
          </div>

          {/* Lado Direito: Plano gratuito, Ver site, Carteira, Ajuda, Notificações, Avatar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Pill de Plano estilo beehiiv (captura 1: Plano gratuito 28 / 2.500 inscritos ⚡ Atualizar) */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-violet-200 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/40 text-[11px] font-bold text-violet-900 dark:text-violet-200">
              <span>Plano gratuito</span>
              <span className="text-muted-foreground font-medium">
                {realUsersCount > 0 ? realUsersCount : 28} / 2.500 inscritos
              </span>
              <button
                type="button"
                onClick={() => navigate('/comunidade/central/anuncios')}
                className="ml-1 inline-flex items-center gap-0.5 text-violet-700 dark:text-violet-300 font-extrabold hover:underline"
              >
                <Zap className="h-3 w-3 fill-violet-500 text-violet-500" />
                Atualizar
              </button>
            </div>
            {/* Links rápidos */}
            <Link
              to="/home"
              target="_blank"
              className="hidden md:inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground px-2 py-1 rounded-lg hover:bg-muted transition"
            >
              <span>Ver site</span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </Link>

            <Link
              to="/comunidade/recompensas"
              className="hidden lg:inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground px-2 py-1 rounded-lg hover:bg-muted transition"
            >
              <Wallet className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Carteira</span>
            </Link>

            <Link
              to="/comunidade/central/anuncios"
              className="hidden xl:inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground px-2 py-1 rounded-lg hover:bg-muted transition"
            >
              <span>Painel de Parceiros</span>
            </Link>

            <Link
              to="/comunidade/assistente"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground px-2 py-1 rounded-lg hover:bg-muted transition"
            >
              <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Ajuda</span>
            </Link>

            <Link
              to="/comunidade/calendario"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
              title="Calendário"
            >
              <Calendar className="h-4 w-4" />
            </Link>

            <Link
              to="/comunidade/notificacoes"
              className="relative p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
              title="Notificações"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-pink-600 text-white text-[9px] font-black flex items-center justify-center">
                15
              </span>
            </Link>

            {/* Avatar do Autor */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="h-7 w-7 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 text-white font-black text-xs flex items-center justify-center shadow-xs hover:ring-2 hover:ring-violet-400 transition"
                >
                  {userInitial}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl p-2">
                <div className="px-2 py-1.5 border-b border-border mb-1">
                  <p className="text-xs font-black truncate">{user?.name || 'Administrador'}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
                </div>
                <DropdownMenuItem onClick={() => navigate('/comunidade/central')}>
                  <LayoutDashboard className="h-3.5 w-3.5 mr-2" />
                  Painel Central
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/comunidade/central/posts/novo/editor')}>
                  <Plus className="h-3.5 w-3.5 mr-2" />
                  Novo Post (Edição Avançada)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/comunidade/central/configuracoes')}>
                  <Settings className="h-3.5 w-3.5 mr-2" />
                  Configurações da Publicação
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/gestao')}>
                  <Sliders className="h-3.5 w-3.5 mr-2" />
                  Gestão Acadêmica
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
      )}

      {/* Conteúdo Principal com Sidebar beehiiv */}
      <div className="flex-1 flex w-full">
        {!hideSidebar && (
          <aside
            className={cn(
              'w-64 shrink-0 border-r border-border/80 bg-background/80 backdrop-blur-md p-3 flex flex-col justify-between transition-all z-30',
              'fixed inset-y-0 left-0 lg:static lg:block',
              mobileMenuOpen ? 'block shadow-2xl' : 'hidden lg:flex',
            )}
            style={{ minHeight: 'calc(100vh - 54px)' }}
          >
            <div className="space-y-3">
              {/* Topo da sidebar no mobile: botão fechar */}
              <div className="lg:hidden flex items-center justify-between pb-2 border-b border-border">
                <span className="font-extrabold text-xs text-muted-foreground">MENU CENTRAL</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-md text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Botão Dropdown "+ Novo" estilo beehiiv */}
              <div className="relative">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button className="w-full h-10 rounded-xl bg-[#0f0a1d] hover:bg-[#1a1233] text-white font-extrabold text-xs flex items-center justify-between px-3 shadow-md">
                      <div className="flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        <span>Novo</span>
                      </div>
                      <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56 rounded-2xl p-2 shadow-xl" align="start">
                    <DropdownMenuItem
                      onClick={() => {
                        navigate('/comunidade/central/posts/novo/editor')
                        setMobileMenuOpen(false)
                      }}
                      className="cursor-pointer font-bold text-xs"
                    >
                      <FileText className="h-4 w-4 mr-2 text-violet-600" />
                      Post de Boletim (Avançado)
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        navigate('/comunidade/central/anuncios')
                        setMobileMenuOpen(false)
                      }}
                      className="cursor-pointer font-bold text-xs"
                    >
                      <Target className="h-4 w-4 mr-2 text-pink-600" />
                      Campanha de Anúncio
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        navigate('/comunidade/feed')
                        setMobileMenuOpen(false)
                      }}
                      className="cursor-pointer font-bold text-xs"
                    >
                      <Users className="h-4 w-4 mr-2 text-emerald-600" />
                      Post de Feed da Comunidade
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Input de Busca "Procurar... ⌘K" */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  id="beehiiv-search-input"
                  type="text"
                  placeholder="Procurar... ⌘K"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 h-8 rounded-xl bg-card border-border/80 text-[11px] shadow-2xs font-medium focus-visible:ring-violet-500"
                />
              </div>

              {/* Item Topo: Painel */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/comunidade/central')
                    setMobileMenuOpen(false)
                  }}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left',
                    activeItem === 'painel'
                      ? 'bg-muted/80 text-foreground font-black shadow-2xs dark:bg-white/10'
                      : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
                  )}
                >
                  <LayoutDashboard className="h-4 w-4 text-violet-600 dark:text-violet-400 shrink-0" />
                  <span>Painel</span>
                </button>
              </div>

              {/* Grupos de navegação */}
              <nav className="space-y-4 pt-1">
                {navigationGroups.map((grp) => {
                  const filteredItems = grp.items.filter((item) =>
                    item.label.toLowerCase().includes(searchQuery.toLowerCase()),
                  )
                  if (filteredItems.length === 0) return null

                  return (
                    <div key={grp.group} className="space-y-1">
                      <div className="px-3 text-[10px] font-black uppercase tracking-wider text-muted-foreground/70">
                        {grp.group}
                      </div>

                      {filteredItems.map((item) => {
                        const isActive = activeItem === item.id
                        const Icon = item.icon
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              if (item.external) {
                                window.open(item.href, '_blank')
                              } else {
                                navigate(item.href)
                              }
                              setMobileMenuOpen(false)
                            }}
                            className={cn(
                              'w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-bold transition-all text-left',
                              isActive
                                ? 'bg-muted/80 text-foreground font-black shadow-2xs dark:bg-white/10'
                                : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
                            )}
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <Icon
                                className={cn(
                                  'h-4 w-4 shrink-0',
                                  isActive ? 'text-violet-600 dark:text-violet-400' : 'opacity-70',
                                )}
                              />
                              <span className="truncate">{item.label}</span>
                            </div>
                            {item.badge && (
                              <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[9px] font-black px-1.5 py-0 h-4">
                                {item.badge}
                              </Badge>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )
                })}
              </nav>
            </div>

            {/* Rodapé da sidebar: "Pergunte a Be... ⌘J" + "Configurações" */}
            <div className="pt-3 border-t border-border/80 space-y-1 mt-4">
              <button
                type="button"
                onClick={() => setAskBeeOpen(true)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30 transition-all text-left"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-violet-600 shrink-0" />
                  <span>Pergunte a Be...</span>
                </div>
                <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                  ⌘ J
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigate('/comunidade/central/configuracoes')
                  setMobileMenuOpen(false)
                }}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left',
                  activeItem === 'configuracoes'
                    ? 'bg-muted/80 text-foreground font-black shadow-2xs dark:bg-white/10'
                    : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
                )}
              >
                <Settings className="h-4 w-4 opacity-70 shrink-0" />
                <span>Configurações</span>
              </button>
            </div>
          </aside>
        )}

        {/* Conteúdo da Página */}
        <main className="flex-1 w-full overflow-x-hidden min-h-[calc(100vh-54px)] relative">
          {children}
        </main>
      </div>

      {/* Botão Flutuante "+" Gradiente Roxo → Rosa (Canto inferior direito, captura 1) */}
      <button
        type="button"
        onClick={() => navigate('/comunidade/central/posts/novo/editor')}
        title="Criar novo post de boletim"
        className="fixed bottom-6 right-6 z-40 h-14 w-14 rounded-full bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 hover:from-violet-700 hover:to-pink-600 text-white shadow-xl shadow-purple-500/30 flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-purple-400/40"
      >
        <Plus className="h-7 w-7 stroke-[2.5]" />
      </button>

      {/* Modal / Dialog "Pergunte a Be..." (Atalho ⌘J) */}
      {askBeeOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-card border border-border shadow-2xl p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-black text-sm">
                <Sparkles className="h-4 w-4" />
                <span>Pergunte a Be (Assistente de Newsletter & Central)</span>
              </div>
              <button
                type="button"
                onClick={() => setAskBeeOpen(false)}
                className="p-1 rounded-md text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Tire dúvidas sobre crescimento de assinantes, monetização por anúncios CPC ou estilo
              avançado de e-mails.
            </p>

            <div className="space-y-2">
              <Input
                autoFocus
                placeholder="Ex: Como aumentar a taxa de cliques dos meus posts de boletim?"
                value={askBeeQuery}
                onChange={(e) => setAskBeeQuery(e.target.value)}
                className="h-11 rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAskBeeOpen(false)}
                className="rounded-xl text-xs"
              >
                Fechar
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  navigate('/comunidade/assistente')
                  setAskBeeOpen(false)
                }}
                className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white"
              >
                Abrir Donna Assistente
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
