import React, { useState, useEffect } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Globe, FileQuestion, Home, ArrowLeft, ExternalLink, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SkeletonCardRows, EmptyState } from '@/components/design/PortalPrimitives'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import {
  type PortalCustomPage,
  getPublishedPortalCustomPageBySlug,
  listPublishedPortalCustomPages,
  getPortalCustomPageEmbedUrl,
  trackPortalCustomPageView,
} from '@/services/portalCustomPagesService'
import { PortalCustomBlocksRenderer } from '@/components/portais/PortalCustomBlocksRenderer'
import { PortalRichContentView } from '@/components/portais/PortalRichContentView'
import { PortalPageInteractions } from '@/components/portais/PortalPageInteractions'

/**
 * Visualização pública de uma página personalizada publicada pelo hub /portais
 * (coleção portal_custom_pages). Rotas: /paginas/:slug e /minha-pagina —
 * acessíveis sem login; a regra da coleção só devolve registros publicados
 * para anônimos. Em /minha-pagina (sem :slug), abre a página publicada mais
 * recente, ou a escolhida via ?slug=.
 */
export const PortalCustomPagePublicView: React.FC = () => {
  const { slug: routeSlug = '' } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()
  const slug = routeSlug || searchParams.get('slug') || ''
  const [page, setPage] = useState<PortalCustomPage | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    setPage(null)
    const load = slug
      ? getPublishedPortalCustomPageBySlug(slug)
      : listPublishedPortalCustomPages().then((pages) => pages[0] ?? null)
    load
      .then((found) => {
        if (isMounted) setPage(found)
      })
      .catch((err) => {
        console.warn('[PortalCustomPagePublicView] Falha ao carregar página:', err)
        if (isMounted) setPage(null)
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [slug])

  // Analytics de visualização (views + visitante único via localStorage).
  // Dispara uma única vez por página carregada.
  useEffect(() => {
    if (!page?.id) return
    trackPortalCustomPageView(page.id)
  }, [page?.id])

  // SEO: título e meta description da página publicada
  useEffect(() => {
    if (!page) return
    const previousTitle = document.title
    document.title = page.name
      ? `${page.name} · Portal MudarCurso.com.br`
      : 'Portal MudarCurso.com.br'
    let meta = document.querySelector('meta[name="description"]')
    if (page.seo_description) {
      if (!meta) {
        meta = document.createElement('meta')
        meta.setAttribute('name', 'description')
        document.head.appendChild(meta)
      }
      meta.setAttribute('content', page.seo_description)
    }
    return () => {
      document.title = previousTitle
    }
  }, [page])

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-background py-10">
        <div className="mx-auto max-w-5xl px-4">
          <SkeletonCardRows rows={4} />
        </div>
      </div>
    )
  }

  if (!page) {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-zinc-50 via-white to-zinc-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 flex items-center justify-center px-4 py-16">
        <EmptyState
          className="max-w-md w-full"
          icon={<FileQuestion className="h-5 w-5" />}
          title="Página não encontrada"
          description={
            slug
              ? `O endereço /paginas/${slug} não existe ou a página não está publicada. Ela pode ter sido despublicada ou removida pelo administrador.`
              : 'Nenhuma página importada está publicada no momento. Ela pode ter sido despublicada ou removida pelo administrador.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button asChild size="sm" className="rounded-xl text-xs font-bold">
                <Link to="/portais">
                  <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                  Voltar para os Portais
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold">
                <Link to="/comunidade">
                  <Home className="mr-1.5 h-3.5 w-3.5" />
                  Ir para a Comunidade
                </Link>
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  const embedUrl = getPortalCustomPageEmbedUrl(page)

  // Modo "external": não incorporamos domínios externos sem contexto —
  // mostramos um cartão de transição com o link seguro (rel noopener).
  if (page.mode === 'external') {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-zinc-50 via-white to-zinc-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 flex items-center justify-center px-4 py-16">
        <EmptyState
          className="max-w-md w-full"
          icon={<ExternalLink className="h-5 w-5" />}
          title={page.name}
          description={
            page.description ||
            'Esta página leva a um ambiente externo. Abra o link com segurança em uma nova aba.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button asChild size="sm" className="rounded-xl text-xs font-bold">
                <a href={page.source_url} target="_blank" rel="noopener noreferrer nofollow">
                  <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                  Abrir ambiente externo
                </a>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold">
                <Link to="/portais">
                  <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                  Voltar para os Portais
                </Link>
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  const isLoggedIn = pb.authStore.isValid
  const currentUserId = isLoggedIn ? pb.authStore.record?.id : undefined
  const accentColor = page.accent_color || '#8b5cf6'

  // Modo "conteudo": texto rico escrito no editor da aba Embed/Importar.
  if (page.mode === 'conteudo') {
    return (
      <div className="flex min-h-dvh flex-col bg-white dark:bg-zinc-950">
        <ContextHeader page={page} />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-10">
          <PortalRichContentView doc={page.rich_content} accentColor={accentColor} />
          <div className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800">
            <PortalPageInteractions
              pageId={page.id}
              accentColor={accentColor}
              isLoggedIn={isLoggedIn}
              currentUserId={currentUserId}
            />
          </div>
        </main>
      </div>
    )
  }

  // Modo "blocks": página montada com blocos editáveis (texto, título, imagem,
  // botão, divisor, embed). Fallback: HTML antigo continua funcionando nos
  // modos embed / html_iframe (iframe em tela cheia logo abaixo).
  if (page.mode === 'blocks') {
    const hasBlocks = Array.isArray(page.blocks) && page.blocks.length > 0
    return (
      <div className="flex min-h-dvh flex-col bg-white dark:bg-zinc-950">
        <ContextHeader page={page} />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-10">
          {hasBlocks ? (
            <>
              <PortalCustomBlocksRenderer
                blocks={page.blocks || []}
                accentColor={page.accent_color || '#8b5cf6'}
              />
              <div className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800">
                <PortalPageInteractions
                  pageId={page.id}
                  accentColor={page.accent_color || '#8b5cf6'}
                  isLoggedIn={isLoggedIn}
                  currentUserId={currentUserId}
                />
              </div>
            </>
          ) : (
            <EmptyState
              className="max-w-md mx-auto mt-8"
              icon={<FileQuestion className="h-5 w-5" />}
              title="Página sem conteúdo ainda"
              description="Esta página foi publicada sem blocos. O administrador pode montá-la no editor de blocos do portal."
              action={
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="rounded-xl text-xs font-bold"
                >
                  <Link to="/portais">Voltar para os Portais</Link>
                </Button>
              }
            />
          )}
        </main>
      </div>
    )
  }

  // Modos embed / html_iframe: iframe em tela cheia com barra de contexto
  return (
    <div className="flex min-h-dvh flex-col bg-white dark:bg-zinc-950">
      <ContextHeader page={page} embedUrl={embedUrl} />

      {embedUrl ? (
        <iframe
          src={embedUrl}
          title={page.name || 'Página incorporada'}
          className={cn('w-full flex-1 border-0 bg-white', 'min-h-[calc(100dvh-49px)]')}
          allow="fullscreen; clipboard-write; encrypted-media"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <div className="flex flex-1 items-center justify-center px-4 py-16">
          <EmptyState
            className="max-w-md w-full"
            icon={<ShieldAlert className="h-5 w-5" />}
            title="Conteúdo indisponível"
            description="Esta página não tem um endereço de incorporação válido. Contate o administrador do portal."
            action={
              <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold">
                <Link to="/portais">Voltar para os Portais</Link>
              </Button>
            }
          />
        </div>
      )}
    </div>
  )
}

/** Barra de contexto (nome + voltar) compartilhada pelos modos blocks/embed. */
const ContextHeader: React.FC<{ page: PortalCustomPage; embedUrl?: string }> = ({
  page,
  embedUrl,
}) => (
  <header className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-950 px-4 py-2.5 text-white dark:border-zinc-800">
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white"
        style={{ backgroundColor: page.accent_color || '#8b5cf6' }}
        aria-hidden="true"
      >
        <Globe className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-black leading-tight">{page.name}</p>
        {page.description && (
          <p className="truncate text-[10px] text-zinc-400 leading-tight">{page.description}</p>
        )}
      </div>
    </div>
    <div className="flex shrink-0 items-center gap-1.5">
      <Button
        asChild
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-[11px] font-bold text-zinc-300 hover:text-white hover:bg-zinc-800"
      >
        <Link to="/portais">
          <ArrowLeft className="mr-1 h-3 w-3" />
          Portais
        </Link>
      </Button>
      {embedUrl ? (
        <Button
          asChild
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0 text-zinc-400 hover:text-white hover:bg-zinc-800"
          aria-label={`Abrir ${page.name} em nova aba`}
          title="Abrir em nova aba"
        >
          <a href={embedUrl} target="_blank" rel="noopener noreferrer nofollow">
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      ) : null}
    </div>
  </header>
)

export default PortalCustomPagePublicView
