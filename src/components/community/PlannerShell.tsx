import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePortalTheme } from '@/contexts/ThemeContext'
import {
  BookOpen,
  Bot,
  CalendarDays,
  Gift,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Moon,
  Sun,
  Trophy,
  X,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

/**
 * Shell estilo "Planner 360": sidebar fixa à esquerda no desktop
 * (logo, itens de navegação, alternador de tema no rodapé) e, no mobile,
 * barra superior com hambúrguer abrindo drawer lateral + FAB "+".
 */

interface PlannerShellProps {
  children: ReactNode
}

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/comunidade', icon: LayoutDashboard },
  { label: 'Feed', href: '/comunidade/feed', icon: MessageSquareText },
  { label: 'Sala de Aula', href: '/comunidade/sala-de-aula', icon: GraduationCap },
  { label: 'Assistente', href: '/comunidade/assistente', icon: Bot },
  { label: 'Eventos', href: '/comunidade/eventos', icon: CalendarDays },
  { label: 'Materiais', href: '/comunidade/materiais', icon: BookOpen },
  { label: 'Ranking', href: '/comunidade/ranking', icon: Trophy },
  { label: 'Recompensas', href: '/comunidade/recompensas', icon: Gift },
]

function ThemeToggleItem() {
  const { isDark, setThemeMode } = usePortalTheme()

  return (
    <button
      type="button"
      onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-foreground/80 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-violet-500"
      aria-label="Alternar Tema"
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-violet-600" aria-hidden="true" />
      )}
      <span>Alternar Tema</span>
      <span className="ml-auto text-[10px] font-black uppercase tracking-wider text-muted-foreground">
        {isDark ? 'Escuro' : 'Claro'}
      </span>
    </button>
  )
}

function BrandLogo() {
  return (
    <Link
      to="/comunidade"
      className="flex items-center gap-2.5 px-2 py-1"
      aria-label="Página inicial"
    >
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 text-white shadow-sm">
        <GraduationCap className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-black tracking-tight text-foreground">Planner 360</span>
        <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          MudarCurso
        </span>
      </span>
    </Link>
  )
}

export function PlannerShell({ children }: PlannerShellProps) {
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Fecha o drawer ao trocar de rota
  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  // Move o foco para o painel do drawer quando ele abre; volta ao fechar
  const hamburgerRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (drawerOpen) {
      drawerRef.current?.focus()
    }
  }, [drawerOpen])

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Mobile: barra superior fixa */}
      <header className="sticky top-0 z-40 flex items-center gap-2 border-b border-border/60 bg-background/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <button
          ref={hamburgerRef}
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-violet-500"
          aria-label={drawerOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={drawerOpen}
        >
          {drawerOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
        <BrandLogo />
      </header>

      {/* Drawer lateral mobile */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-label="Menu de navegação"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-1 border-r border-border/60 bg-background p-4 shadow-xl motion-safe:animate-in motion-safe:slide-in-from-left motion-safe:duration-200 focus:outline-none"
          >
            <BrandLogo />
            <nav className="mt-3 flex-1 space-y-1" aria-label="Navegação principal">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-violet-500',
                      active
                        ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                        : 'text-foreground/80 hover:bg-muted',
                    )}
                    aria-current={active ? 'page' : undefined}
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
            <ThemeToggleItem />
          </div>
        </div>
      )}

      {/* Desktop: sidebar fixa */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border/60 bg-card/40 p-4 lg:flex">
        <BrandLogo />
        <nav className="mt-4 flex-1 space-y-1" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-violet-500',
                  active
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                    : 'text-foreground/80 hover:bg-muted',
                )}
                aria-current={active ? 'page' : undefined}
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
        <ThemeToggleItem />
      </aside>

      {/* Conteúdo */}
      <div className="lg:pl-60">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>

      {/* FAB "+" (apenas mobile, canto inferior direito) */}
      <Link
        to="/comunidade/feed"
        className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 text-white shadow-lg shadow-violet-500/30 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 lg:hidden"
        aria-label="Criar nova publicação"
      >
        <span className="text-2xl font-black leading-none">+</span>
      </Link>
    </div>
  )
}
