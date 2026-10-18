import React from 'react'
import { LoaderCircle } from 'lucide-react'

export interface LabSkeletonProps {
  message?: string
  variant?: 'page' | 'cards' | 'block'
  count?: number
}

export function LabSkeleton({
  message = 'Carregando Lab de Digitação...',
  variant = 'page',
  count = 3,
}: LabSkeletonProps) {
  if (variant === 'cards') {
    return (
      <div className="space-y-3 animate-pulse">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-violet-100 dark:border-neutral-800 bg-white dark:bg-slate-900/70 p-4 space-y-2.5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-1/3 rounded bg-violet-200 dark:bg-violet-900/40" />
              <div className="h-4 w-16 rounded-full bg-violet-100 dark:bg-neutral-800" />
            </div>
            <div className="h-3 w-5/6 rounded bg-violet-100/70 dark:bg-neutral-800/60" />
            <div className="h-3 w-2/3 rounded bg-violet-50 dark:bg-neutral-800/40" />
          </div>
        ))}
        {message && (
          <div className="flex items-center justify-center gap-2 py-2 text-xs font-bold text-violet-600 dark:text-violet-400">
            <LoaderCircle className="animate-spin h-4 w-4" />
            <span>{message}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#faf8ff] dark:bg-[#0f0e17] text-neutral-900 dark:text-neutral-100 p-4 md:p-8 space-y-6 max-w-7xl mx-auto animate-pulse">
      {/* Top bar skeleton */}
      <div className="flex items-center justify-between pb-4 border-b border-violet-100 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-violet-200 dark:bg-violet-900/40" />
          <div className="space-y-1.5">
            <div className="h-4 w-32 rounded bg-violet-200 dark:bg-neutral-800" />
            <div className="h-3 w-20 rounded bg-violet-100 dark:bg-neutral-800/60" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 rounded-xl bg-violet-100 dark:bg-neutral-800" />
          <div className="h-8 w-8 rounded-xl bg-violet-100 dark:bg-neutral-800" />
        </div>
      </div>

      {/* Hero / Stats Grid skeleton (4 cards raio 20px) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[20px] border border-violet-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-violet-100 dark:bg-neutral-800" />
              <div className="h-9 w-9 rounded-2xl bg-violet-100 dark:bg-violet-900/40" />
            </div>
            <div className="h-8 w-16 rounded bg-violet-200 dark:bg-neutral-700" />
            <div className="h-2.5 w-24 rounded bg-violet-50 dark:bg-neutral-800/40" />
          </div>
        ))}
      </div>

      {/* Main card skeleton */}
      <div className="rounded-[20px] border border-violet-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 space-y-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="h-5 w-48 rounded bg-violet-200 dark:bg-neutral-800" />
          <div className="h-8 w-32 rounded-xl bg-violet-100 dark:bg-neutral-800" />
        </div>
        <div className="space-y-3 py-6">
          <div className="h-5 w-full rounded bg-violet-100 dark:bg-neutral-800" />
          <div className="h-5 w-5/6 rounded bg-violet-100 dark:bg-neutral-800" />
          <div className="h-5 w-3/4 rounded bg-violet-50 dark:bg-neutral-800/60" />
        </div>
        <div className="h-12 w-full rounded-2xl bg-violet-50 dark:bg-neutral-800/40" />
      </div>

      {message && (
        <div className="flex items-center justify-center gap-2 py-4 text-xs font-bold text-violet-600 dark:text-violet-400">
          <LoaderCircle className="animate-spin h-4 w-4" />
          <span>{message}</span>
        </div>
      )}
    </div>
  )
}
