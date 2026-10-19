import React from 'react'
import { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface GestaoEmptyStateProps {
  icon?: LucideIcon
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  actionIcon?: LucideIcon
  secondaryActionLabel?: string
  onSecondaryAction?: () => void
  className?: string
}

export function GestaoEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon: ActionIcon,
  secondaryActionLabel,
  onSecondaryAction,
  className,
}: GestaoEmptyStateProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl border border-violet-100/80 bg-gradient-to-b from-white via-violet-50/20 to-violet-50/40 p-8 sm:p-12 text-center shadow-xs dark:border-violet-900/40 dark:from-card dark:via-card/90 dark:to-violet-950/20',
        className,
      )}
    >
      {/* Círculo com efeito de glow violeta */}
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#6B03ED]/20 via-[#9436ea]/15 to-[#d63384]/15 text-[#6B03ED] shadow-inner dark:bg-violet-950/50 dark:text-violet-300 ring-8 ring-violet-50/70 dark:ring-violet-950/30">
        {Icon ? (
          <Icon className="h-8 w-8 stroke-[2.2]" />
        ) : (
          <div className="h-3 w-3 rounded-full bg-[#6B03ED] shadow-sm animate-pulse" />
        )}
      </div>

      <h3 className="text-base sm:text-lg font-black tracking-tight text-foreground max-w-md mx-auto">
        {title}
      </h3>
      <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
        {description}
      </p>

      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button
              type="button"
              onClick={onAction}
              className="h-10 rounded-2xl bg-gradient-to-r from-[#6B03ED] via-[#8B18EB] to-[#b332dc] px-5 text-xs font-black text-white shadow-md hover:opacity-95 hover:shadow-lg transition-all gap-1.5"
            >
              {ActionIcon && <ActionIcon className="h-4 w-4" />}
              <span>{actionLabel}</span>
            </Button>
          )}

          {secondaryActionLabel && onSecondaryAction && (
            <Button
              type="button"
              variant="outline"
              onClick={onSecondaryAction}
              className="h-10 rounded-2xl border-violet-200 dark:border-violet-800 bg-white/80 dark:bg-card px-4 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
            >
              {secondaryActionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
