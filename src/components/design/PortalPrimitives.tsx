/**
 * Sistema de design compartilhado do portal — usado por TODAS as páginas.
 * Skeletons, estados vazios, erros e shells de página coesos em claro/escuro,
 * desktop e mobile. Importar de '@/components/design/PortalPrimitives'.
 */
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import {
  CARD_BASE,
  FOCUS_RING,
  HOVER_LIFT,
  SECTION_SUB,
  SECTION_TITLE,
  TRANSITION,
} from '@/lib/designTokens'

/* ------------------------------------------------------------------ */
/* Page shell — container, título e descrição padronizados            */
/* ------------------------------------------------------------------ */

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-7xl px-3 pb-24 pt-4 sm:px-5 sm:pb-10 sm:pt-6',
        'pb-[max(6rem,env(safe-area-inset-bottom))]',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}) {
  return (
    <header
      className={cn(
        'mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className={cn(SECTION_TITLE, 'sm:text-xl')}>{title}</h1>
        {description && <p className={cn('mt-1', SECTION_SUB)}>{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

/* ------------------------------------------------------------------ */
/* Card padrão — mesmo raio/borda/sombra em todas as páginas           */
/* ------------------------------------------------------------------ */

export function PortalCard({
  children,
  className,
  interactive,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        CARD_BASE,
        interactive && cn('cursor-pointer', HOVER_LIFT, FOCUS_RING),
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Skeletons — sem pulos de layout                                     */
/* ------------------------------------------------------------------ */

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-xl bg-muted/70', className)} aria-hidden="true" />
  )
}

export function SkeletonCardRows({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)} role="status" aria-label="Carregando…">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={cn(CARD_BASE, 'p-4')}>
          <SkeletonBlock className="h-4 w-1/3" />
          <SkeletonBlock className="mt-3 h-3 w-full" />
          <SkeletonBlock className="mt-2 h-3 w-2/3" />
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Estado vazio / erro — padronizado e acionável                       */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        CARD_BASE,
        'flex flex-col items-center justify-center gap-2 px-5 py-10 text-center',
        className,
      )}
      role="status"
    >
      {icon && (
        <div className="mb-1 grid h-11 w-11 place-items-center rounded-full bg-muted text-muted-foreground">
          {icon}
        </div>
      )}
      <p className="text-sm font-bold text-foreground">{title}</p>
      {description && <p className={cn('max-w-sm', SECTION_SUB)}>{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({
  title = 'Algo deu errado',
  description,
  onRetry,
  className,
}: {
  title?: string
  description?: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-8 text-center',
        className,
      )}
      role="alert"
    >
      <p className="text-sm font-bold text-destructive">{title}</p>
      {description && <p className="max-w-sm text-xs text-muted-foreground">{description}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={cn(
            'mt-2 rounded-xl border border-destructive/40 px-4 py-2 text-xs font-bold text-destructive',
            TRANSITION,
            'hover:bg-destructive/10 active:scale-[0.98]',
            FOCUS_RING,
          )}
        >
          Tentar novamente
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Título de seção interna (h2 com régua)                              */
/* ------------------------------------------------------------------ */

export function SectionHeading({
  title,
  description,
  right,
  className,
}: {
  title: string
  description?: string
  right?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-3 flex items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className={SECTION_TITLE}>{title}</h2>
        {description && <p className={cn('mt-0.5', SECTION_SUB)}>{description}</p>}
      </div>
      {right}
    </div>
  )
}
