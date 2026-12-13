import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu as MenuIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  MOBILE_NAV_MAX_ITEMS,
  normalizeMobileNavigation,
  type MobileNavStyle,
  type PortalGlobalConfig,
} from '@/services/portalConfigService'
import { BrandLogo } from '@/components/common/BrandLogo'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

/** Item da barra mobile, já resolvido (ícone + rótulo custom da aba Abas) */
export interface MobileNavItem {
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
}

interface MobileNavProps {
  /** Config global do portal (fonte: usePortalConfig) */
  config: PortalGlobalConfig | null | undefined
  /** Itens ativos, respeitando visibilidade/ordem da aba Abas (fonte: Layout.mobileNavItems) */
  items: MobileNavItem[]
  /** Cor de destaque configurada no portal (fallback: CSS var do tema) */
  accentColor?: string
  /** Conteúdo extra da gaveta "Mais" (planner, perfil, admin, tema…) */
  sheetItems?: React.ReactNode
  ariaLabel?: string
}

/**
 * Navegação inferior mobile (<640px) com 3 estilos — referência GoodBarber:
 * - flutuante: tab bar arredondada "solta" acima da borda inferior, com sombra;
 * - lateral: gaveta (Sheet) com o logo no topo e a lista completa de itens;
 * - simples: barra fixa atual (CSS .mobile-nav — comportamento original).
 * A barra usa exatamente MOBILE_NAV_MAX_ITEMS (5) colunas no estilo simples, e
 * todos os rótulos truncam em 1 linha (ellipsis) — nada quebra em 2 linhas.
 */
export function MobileNav({ config, items, accentColor, sheetItems, ariaLabel }: MobileNavProps) {
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const mobileNav = normalizeMobileNavigation(config?.mobileNavigation)
  const style: MobileNavStyle = mobileNav.style
  const isFloating = style === 'flutuante'
  const accent = accentColor || 'var(--primary-portal-accent, #6B03ED)'
  // Ordem salva em mobileNavigation.paths, respeitando o máximo de itens;
  // paths sem item correspondente (rota oculta na aba Abas) são descartados.
  const visibleItems = mobileNav.paths
    .map((p) => items.find((it) => it.path === p))
    .filter((it): it is MobileNavItem => Boolean(it))
    .slice(0, MOBILE_NAV_MAX_ITEMS)

  // ===== Estilo "lateral": gaveta com logo + lista de itens =====
  if (style === 'lateral') {
    return (
      <nav
        className="mobile-nav mobile-nav-lateral grid-cols-1"
        aria-label={ariaLabel || 'Navegação móvel'}
        style={{ ['--mnav-accent' as string]: accent } as React.CSSProperties}
      >
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger asChild>
            <button type="button" aria-label="Abrir menu de navegação">
              <MenuIcon />
              <span>Menu</span>
            </button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-[82vw] max-w-[320px] border-violet-100 dark:border-violet-900"
          >
            <SheetHeader className="border-b border-violet-100/60 pb-3 dark:border-violet-900/40">
              <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
              <div className="flex items-center gap-2 pt-1">
                <BrandLogo variant="responsive" size="sm" interactive={false} />
              </div>
            </SheetHeader>
            <div className="mt-2 flex flex-col gap-1 overflow-y-auto pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {visibleItems.map((item) => {
                const active = location.pathname.startsWith(item.path)
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setDrawerOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-extrabold transition-colors',
                      active
                        ? 'text-white shadow-sm'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                    style={active ? { backgroundColor: accent } : undefined}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                )
              })}
              {sheetItems}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    )
  }

  // ===== Estilos com barra de itens (simples = fixa atual; flutuante = pílula) =====
  return (
    <nav
      className={isFloating ? 'mobile-nav-flutuante' : 'mobile-nav'}
      aria-label={ariaLabel || 'Navegação móvel'}
      style={{ ['--mnav-accent' as string]: accent } as React.CSSProperties}
    >
      {visibleItems.map((item) => {
        const active = location.pathname.startsWith(item.path)
        return (
          <Link
            key={item.label}
            to={item.path}
            aria-current={active ? 'page' : undefined}
            className={cn(active && 'active', 'relative')}
            style={active ? { color: accent } : undefined}
          >
            <span className="relative inline-flex items-center justify-center">
              <item.icon />
            </span>
            {/* Título completo para leitores de tela/tooltip; o rótulo visível
                trunca com ellipsis (regra CSS .mobile-nav > a > span:last-child) */}
            <span title={item.label}>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

/** Miniatura descritiva de um estilo (seletor do painel admin) */
export function MobileNavStyleThumb({ style }: { style: MobileNavStyle }) {
  return (
    <span
      className="relative block h-14 w-full overflow-hidden rounded-md border border-violet-100 bg-gradient-to-b from-violet-50 to-white dark:border-violet-800 dark:from-[#1E1B4B] dark:to-[#0F0B1F]"
      aria-hidden
    >
      {style === 'simples' && (
        <span className="absolute inset-x-0 bottom-0 flex gap-1 border-t border-violet-200 px-1.5 pb-1 pt-1 dark:border-violet-800">
          {Array.from({ length: 4 }).map((_, i) => (
            <span key={i} className="h-2 flex-1 rounded-sm bg-violet-300 dark:bg-violet-700" />
          ))}
        </span>
      )}
      {style === 'flutuante' && (
        <span className="absolute inset-x-2 bottom-1.5 flex gap-1 rounded-full bg-violet-500/90 px-1.5 py-1.5 shadow-md">
          {Array.from({ length: 4 }).map((_, i) => (
            <span key={i} className="h-2.5 flex-1 rounded-full bg-white/85" />
          ))}
        </span>
      )}
      {style === 'lateral' && (
        <>
          <span className="absolute left-1.5 top-1.5 flex h-3.5 w-[18px] flex-col justify-center gap-[2px] rounded-sm border border-violet-300 p-[2px] dark:border-violet-600">
            <span className="h-[1.5px] w-full bg-violet-400" />
            <span className="h-[1.5px] w-full bg-violet-400" />
          </span>
          <span className="absolute bottom-1.5 left-1.5 h-5 w-9 rounded-md border border-violet-300 bg-white/85 dark:border-violet-600 dark:bg-white/10" />
        </>
      )}
    </span>
  )
}

export default MobileNav
