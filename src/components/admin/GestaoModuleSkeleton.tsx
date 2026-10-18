import React from 'react'
import { LoaderCircle } from 'lucide-react'

export interface GestaoModuleSkeletonProps {
  count?: number
  message?: string
}

export function GestaoModuleSkeleton({
  count = 3,
  message = 'Carregando dados da gestão...',
}: GestaoModuleSkeletonProps) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-violet-100 bg-white p-4 space-y-3 dark:border-violet-900/40 dark:bg-card animate-pulse"
        >
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-full bg-violet-100 dark:bg-violet-900/40 animate-pulse" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3 w-32 rounded bg-violet-100 dark:bg-white/10" />
              <div className="h-2.5 w-20 rounded bg-violet-50 dark:bg-white/5" />
            </div>
          </div>
          <div className="h-4 w-3/4 rounded bg-violet-100 dark:bg-white/10" />
          <div className="space-y-1">
            <div className="h-3 w-full rounded bg-violet-50 dark:bg-white/5" />
            <div className="h-3 w-5/6 rounded bg-violet-50 dark:bg-white/5" />
          </div>
        </div>
      ))}
      {message && (
        <div className="grid place-items-center py-2 text-xs font-bold text-violet-600 dark:text-violet-300">
          <span className="flex items-center gap-2">
            <LoaderCircle className="animate-spin h-4 w-4" />
            {message}
          </span>
        </div>
      )}
    </div>
  )
}
