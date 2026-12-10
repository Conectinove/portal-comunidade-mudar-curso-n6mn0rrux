import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileStack, ExternalLink, Eye, Heart, MessageCircle } from 'lucide-react'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  type PortalCustomPage,
  listPublishedPortalCustomPages,
  getEffectiveStatus,
} from '@/services/portalCustomPagesService'

/**
 * Seção "Páginas importadas" no feed — cartões das páginas personalizadas
 * PUBLICADAS do hub /portais (coleção portal_custom_pages), linkando para a
 * view pública (/paginas/:slug, com atalho /minha-pagina).
 * Renderiza NADA quando a lista vier vazia — sem placeholder.
 */
export const FeedPaginasImportadasSection: React.FC = () => {
  const [pages, setPages] = useState<PortalCustomPage[] | null>(null)

  useEffect(() => {
    let isMounted = true
    listPublishedPortalCustomPages()
      .then((list) => {
        if (isMounted) setPages(list)
      })
      .catch((err) => {
        console.warn('[FeedPaginasImportadas] Falha ao carregar páginas importadas:', err)
        if (isMounted) setPages([])
      })
    return () => {
      isMounted = false
    }
  }, [])

  // Carregando: skeleton leve; sem dados: nada (nem placeholder).
  if (pages === null) return <SkeletonCardRows rows={2} />
  if (pages.length === 0) return null

  return (
    <section aria-labelledby="feed-paginas-importadas-title" className="space-y-2">
      <div className="flex items-center gap-2">
        <FileStack className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <h2
          id="feed-paginas-importadas-title"
          className="text-sm font-black uppercase tracking-wide text-muted-foreground"
        >
          Páginas importadas
        </h2>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {pages.map((page) => {
          const isLive = getEffectiveStatus(page) === 'published'
          const target = `/minha-pagina/${page.slug}`
          return (
            <Link
              key={page.id}
              to={target}
              className="group flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 transition-colors hover:border-primary/50 hover:bg-accent/40"
            >
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white"
                style={{ backgroundColor: page.accent_color || '#8b5cf6' }}
                aria-hidden="true"
              >
                <FileStack className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold group-hover:underline">
                  {page.name || page.slug}
                </span>
                {page.description && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {page.description}
                  </span>
                )}
              </span>
              {isLive && page.views > 0 && (
                <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-muted-foreground">
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  {page.views}
                </span>
              )}
              {isLive && page.likes_count > 0 && (
                <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-muted-foreground">
                  <Heart className="h-3 w-3" aria-hidden="true" />
                  {page.likes_count}
                </span>
              )}
              {isLive && page.comments_count > 0 && (
                <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-muted-foreground">
                  <MessageCircle className="h-3 w-3" aria-hidden="true" />
                  {page.comments_count}
                </span>
              )}
              <ExternalLink
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default FeedPaginasImportadasSection
