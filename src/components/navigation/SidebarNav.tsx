import React, { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { MDS_BRAND_SIDE, MDS_TOP_IDENT } from '@/lib/designTokens'

export interface SidebarNavItem {
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
  exact?: boolean
  external?: boolean
  /** Subitens expansíveis (accordion) — submenu hierárquico MDS 1.1 */
  children?: SidebarNavItem[]
  badge?: string
}

interface SidebarNavProps {
  items: SidebarNavItem[]
  /** Rótulo da seção (identificação superior 11px/750) */
  groupLabel?: string
  /** Marca no topo (21px/900) — usado na gaveta mobile */
  brand?: React.ReactNode
  /** Fecha a gaveta ao navegar */
  onNavigate?: () => void
  ariaLabel?: string
  className?: string
}

function matchesPath(pathname: string, path: string, exact?: boolean) {
  return exact ? pathname === path : pathname.startsWith(path)
}

/**
 * Navegação lateral MDS 1.1 (Premium Pearl UI): itens em pílula com o ativo
 * em contorno roxo + fundo lilás (captura do Planner 360), submenus em
 * accordion, alvos de toque ≥44px, foco visível e reduced-motion respeitado
 * (tudo via CSS .mds-nav-item).
 */
export function SidebarNav({
  items,
  groupLabel,
  brand,
  onNavigate,
  ariaLabel = 'Menu lateral',
  className,
}: SidebarNavProps) {
  const { pathname } = useLocation()

  const isItemActive = (item: SidebarNavItem) =>
    !item.external && matchesPath(pathname, item.path, item.exact)

  const hasActiveChild = (item: SidebarNavItem) =>
    Boolean(item.children?.some((child) => isItemActive(child)))

  // Grupos com submenu cujo filho está ativo começam expandidos
  const initialExpanded = useMemo(
    () =>
      new Set(
        items
          .filter((item) => item.children?.length && (isItemActive(item) || hasActiveChild(item)))
          .map((item) => item.path),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, pathname],
  )
  const [expanded, setExpanded] = useState<Set<string>>(initialExpanded)

  const toggleExpanded = (path: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })

  const renderItem = (item: SidebarNavItem) => {
    const Icon = item.icon
    const active = isItemActive(item)
    const hasChildren = Boolean(item.children?.length)
    const isOpen = expanded.has(item.path)

    const pill = (inner: React.ReactNode, extra?: string) =>
      item.external ? (
        <a
          href={item.path}
          target="_blank"
          rel="noopener noreferrer"
          data-active={active}
          className={cn('mds-nav-item', extra)}
          aria-current={active ? 'page' : undefined}
        >
          {inner}
        </a>
      ) : (
        <Link
          to={item.path}
          onClick={onNavigate}
          data-active={active}
          className={cn('mds-nav-item', extra)}
          aria-current={active ? 'page' : undefined}
        >
          {inner}
        </Link>
      )

    return (
      <li key={item.path}>
        {hasChildren ? (
          <>
            <button
              type="button"
              onClick={() => toggleExpanded(item.path)}
              data-active={active || hasActiveChild(item)}
              aria-expanded={isOpen}
              className="mds-nav-item w-full text-left"
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span className="rounded-full bg-[var(--mds-purple)] px-1.5 py-0.5 text-[10px] font-black text-white">
                  {item.badge}
                </span>
              )}
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 transition-transform duration-[260ms]',
                  isOpen && 'rotate-180',
                )}
              />
            </button>
            {isOpen && (
              <ul className="mt-1 mb-1 flex flex-col gap-1 pl-4">
                {item.children!.map((child) => {
                  const ChildIcon = child.icon
                  const childActive = isItemActive(child)
                  return (
                    <li key={child.path}>
                      {child.external ? (
                        <a
                          href={child.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-active={childActive}
                          className="mds-nav-item min-h-[40px] py-2 text-[13px]"
                        >
                          <ChildIcon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{child.label}</span>
                        </a>
                      ) : (
                        <Link
                          to={child.path}
                          onClick={onNavigate}
                          data-active={childActive}
                          className="mds-nav-item min-h-[40px] py-2 text-[13px]"
                          aria-current={childActive ? 'page' : undefined}
                        >
                          <ChildIcon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{child.label}</span>
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        ) : (
          pill(
            <>
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span className="rounded-full bg-[var(--mds-purple)] px-1.5 py-0.5 text-[10px] font-black text-white">
                  {item.badge}
                </span>
              )}
            </>,
          )
        )}
      </li>
    )
  }

  return (
    <nav className={cn('flex flex-col', className)} aria-label={ariaLabel}>
      {brand && <div className="px-1 pb-2">{brand}</div>}
      {groupLabel && <p className={cn(MDS_TOP_IDENT, 'mds-nav-group-label')}>{groupLabel}</p>}
      <ul className="flex flex-col gap-1">{items.map(renderItem)}</ul>
    </nav>
  )
}

export default SidebarNav
