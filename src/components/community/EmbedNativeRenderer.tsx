import { useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, Maximize2, RefreshCw } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { resolveEmbedSource } from '@/lib/embedResolver'

interface EmbedNativeRendererProps {
  url: string
  caption?: string
  width?: number
  height?: number
  className?: string
  allowFullscreen?: boolean
}

/**
 * Renderizador nativo de embeds do portal: iframe sanitizado, responsivo
 * (largura escolhida com máx. 100% no mobile), controles mínimos
 * (Recarregar, Tela cheia, Abrir em nova aba) e legenda acessível.
 */
export function EmbedNativeRenderer({
  url,
  caption,
  width = 800,
  height = 450,
  className,
  allowFullscreen = true,
}: EmbedNativeRendererProps) {
  const resolved = useMemo(() => resolveEmbedSource(url), [url])
  const [reloadKey, setReloadKey] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!fullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fullscreen])

  if (!resolved) return null

  const finalUrl = resolved.kind === 'iframe' ? resolved.src : url
  // Largura fixa escolhida, mas nunca estourando a largura do container/mobile.
  const fixedWidth = width
  const fixedHeight = height

  const controls = (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setReloadKey((k) => k + 1)}
        aria-label="Recarregar conteúdo incorporado"
        title="Recarregar"
        className="h-7 w-7 p-0"
      >
        <RefreshCw className="h-3.5 w-3.5" />
      </Button>
      {allowFullscreen && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setFullscreen(true)}
          aria-label="Abrir conteúdo incorporado em tela cheia"
          title="Tela cheia"
          className="h-7 w-7 p-0"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </Button>
      )}
      <a
        href={finalUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Abrir conteúdo incorporado em nova aba"
        title="Abrir em nova aba"
        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  )

  const iframe = (isFull: boolean) => (
    <iframe
      key={`${resolved.src}-${reloadKey}-${isFull ? 'fs' : 'inline'}`}
      src={resolved.src}
      title={caption || 'Conteúdo incorporado'}
      className={cn('border-0 bg-background', isFull ? 'h-full w-full' : 'w-full')}
      style={
        isFull
          ? undefined
          : { height: fixedHeight ? `${fixedHeight}px` : 'auto', minHeight: '200px' }
      }
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen={allowFullscreen}
      referrerPolicy="strict-origin-when-cross-origin"
      loading="lazy"
      sandbox={
        resolved.kind === 'iframe'
          ? 'allow-scripts allow-same-origin allow-presentation allow-popups allow-forms'
          : undefined
      }
    />
  )

  return (
    <>
      <figure
        className={cn('my-2 overflow-hidden', className)}
        style={{ maxWidth: fixedWidth ? `${fixedWidth}px` : undefined }}
        ref={wrapperRef}
      >
        <div
          className="overflow-hidden rounded-xl border border-border/70 bg-muted/20"
          style={
            !fixedHeight && !fixedWidth
              ? undefined
              : {
                  aspectRatio:
                    fixedWidth && fixedHeight ? `${fixedWidth} / ${fixedHeight}` : undefined,
                }
          }
        >
          {iframe(false)}
        </div>
        {(caption || controls) && (
          <figcaption
            className={cn(
              'mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1',
              !caption && 'justify-end',
            )}
          >
            {caption && <span className="text-xs text-muted-foreground">{caption}</span>}
            {controls}
          </figcaption>
        )}
      </figure>

      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent className="h-[95dvh] w-[96vw] max-w-none rounded-2xl border-border/60 p-2 sm:p-3 gap-0 overflow-hidden flex flex-col [&>button]:hidden">
          <div className="flex items-center justify-between gap-2 pl-2">
            <DialogTitle className="truncate text-sm font-semibold">
              {caption || 'Conteúdo incorporado'}
            </DialogTitle>
            {controls}
          </div>
          <div className="mt-2 flex-1 overflow-hidden rounded-xl bg-muted/20">{iframe(true)}</div>
        </DialogContent>
      </Dialog>
    </>
  )
}
