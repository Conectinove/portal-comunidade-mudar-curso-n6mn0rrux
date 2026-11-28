import React, { useEffect, useState } from 'react'
import { Megaphone } from 'lucide-react'
import { getActiveBanners, type PortalBanner } from '@/services/bannersService'
import { cn } from '@/lib/utils'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'

interface PortalBannersProps {
  position: 'topo' | 'sidebar' | 'feed'
  /** Admin vê EmptyState quando não há banners; alunos não veem nada. */
  showEmptyState?: boolean
  className?: string
}

/**
 * Slot de banners internos do portal. Renderiza os banners ATIVOS da posição
 * pedida, ordenados. Sem banner ativo:
 *  - admin (showEmptyState) → EmptyState orientando criar no painel;
 *  - aluno → nada é renderizado (sem bloco vazio).
 */
export const PortalBanners: React.FC<PortalBannersProps> = ({
  position,
  showEmptyState = false,
  className,
}) => {
  const [banners, setBanners] = useState<PortalBanner[] | null>(null)

  useEffect(() => {
    let mounted = true
    getActiveBanners(position)
      .then((list) => {
        if (mounted) setBanners(list)
      })
      .catch(() => {
        if (mounted) setBanners([])
      })
    return () => {
      mounted = false
    }
  }, [position])

  if (banners === null) {
    return (
      <div className={className} aria-busy="true">
        <SkeletonCardRows rows={1} />
      </div>
    )
  }

  if (banners.length === 0) {
    if (!showEmptyState) return null
    return (
      <div className={className}>
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="Nenhum banner ativo"
          description="Crie banners na Central de Integrações (/gestao) para promovê-los aqui."
        />
      </div>
    )
  }

  return (
    <div className={cn('space-y-2', className)}>
      {banners.map((b) => {
        const inner = (
          <>
            {b.image_url ? (
              <img
                src={b.image_url}
                alt={b.title || 'Banner'}
                width={600}
                height={160}
                loading="lazy"
                className="h-auto w-full rounded-xl object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <Megaphone className="h-4 w-4" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-foreground">{b.title}</p>
              {b.link_url ? (
                <p className="truncate text-[11px] text-muted-foreground">Saiba mais →</p>
              ) : null}
            </div>
          </>
        )
        return b.link_url ? (
          <a
            key={b.id}
            href={b.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs transition hover:border-violet-300 hover:bg-violet-50/40 dark:hover:bg-white/5"
          >
            {inner}
          </a>
        ) : (
          <div
            key={b.id}
            className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs"
          >
            {inner}
          </div>
        )
      })}
    </div>
  )
}
