import React, { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu as MenuIcon, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  MOBILE_NAV_MAX_ITEMS,
  normalizeMobileNavigation,
  type MobileNavStyle,
  type PortalGlobalConfig,
} from '@/services/portalConfigService'
import { BrandLogo } from '@/components/common/BrandLogo'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { SidebarNav, type SidebarNavItem } from '@/components/navigation/SidebarNav'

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
  /** Itens hierárquicos MDS 1.1 (submenus expansíveis) para a gaveta lateral */
  drawerItems?: SidebarNavItem[]
  ariaLabel?: string
}

/**
 * Navegação inferior mobile (<640px) com 3 estilos — referência GoodBarber:
 * - flutuante: tab bar arredondada "solta" acima da borda inferior, com sombra;
 * - lateral: gaveta MDS 1.1 (78% + backdrop-filter) com a lista hierárquica
 *   (drawerItems, com submenus expansíveis) e os itens da barra como fallback;
 * - simples: barra fixa atual (CSS .mobile-nav — comportamento original).
 * A barra usa exatamente MOBILE_NAV_MAX_ITEMS (5) colunas no estilo simples, e
 * todos os rótulos truncam em 1 linha (ellipsis) — nada quebra em 2 linhas.
 */
export function MobileNav({
  config,
  items,
  accentColor,
  sheetItems,
  drawerItems,
  ariaLabel,
}: MobileNavProps) {
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const mobileNav = normalizeMobileNavigation(config?.mobileNavigation)
  const style: MobileNavStyle = mobileNav.style
  const isFloating = style === 'flutuante'
  const accent = accentColor || 'var(--mds-purple, #7626E8)'
  // Ordem salva em mobileNavigation.paths, respeitando o máximo de itens;
  // paths sem item correspondente (rota oculta na aba Abas) são descartados.
  const visibleItems = mobileNav.paths
    .map((p) => items.find((it) => it.path === p))
    .filter((it): it is MobileNavItem => Boolean(it))
    .slice(0, MOBILE_NAV_MAX_ITEMS)

  // ===== Estilo "lateral": gaveta MDS 1.1 (78% + fundo desfocado) =====
  if (style === 'lateral') {
    const navItems: SidebarNavItem[] =
      drawerItems && drawerItems.length > 0
        ? drawerItems
        : visibleItems.map((it) => ({ ...it, children: undefined }))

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
            className="mds-drawer w-[78%] max-w-[340px] border-[var(--mds-border)] p-0"
          >
            <SheetHeader className="border-b border-[var(--mds-border)] px-4 pb-3 pt-4">
              <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <BrandLogo variant="responsive" size="sm" interactive={false} />
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Fechar menu"
                  className="mds-btn mds-btn-secondary !min-h-[36px] !rounded-full !px-2.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-3 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <SidebarNav
                items={navItems}
                onNavigate={() => setDrawerOpen(false)}
                ariaLabel="Menu de navegação"
              />
              {sheetItems && <div className="mt-3">{sheetItems}</div>}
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
