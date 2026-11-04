import React from 'react'

export interface RouteLoadingSkeletonProps {
  message?: string
}

export function RouteLoadingSkeleton({
  message = 'Carregando página...',
}: RouteLoadingSkeletonProps) {
  return (
    <div className="w-full min-h-[60vh] max-w-7xl mx-auto p-4 sm:p-6 space-y-6 animate-pulse">
      {/* Top banner / header skeleton */}
      <div className="rounded-3xl border border-border/40 bg-card/60 p-6 sm:p-8 space-y-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-violet-200/60 dark:bg-violet-900/40" />
          <div className="space-y-2 flex-1">
            <div className="h-5 w-48 rounded-lg bg-violet-200/60 dark:bg-violet-900/40" />
            <div className="h-3.5 w-72 rounded bg-muted" />
          </div>
        </div>
      </div>

      {/* Grid skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-border/40 bg-card p-5 space-y-3.5 shadow-xs"
          >
            <div className="h-36 w-full rounded-xl bg-muted/60" />
            <div className="h-4 w-3/4 rounded bg-muted" />
            <div className="space-y-1.5">
              <div className="h-3 w-full rounded bg-muted/50" />
              <div className="h-3 w-5/6 rounded bg-muted/50" />
            </div>
            <div className="pt-2 flex justify-between items-center border-t border-border/30">
              <div className="h-4 w-20 rounded bg-muted/60" />
              <div className="h-7 w-24 rounded-lg bg-violet-200/50 dark:bg-violet-900/30" />
            </div>
          </div>
        ))}
      </div>

      {message && (
        <div className="text-center py-2 text-xs font-semibold text-muted-foreground">
          {message}
        </div>
      )}
    </div>
  )
}

export default RouteLoadingSkeleton
