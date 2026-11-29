import { useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, FileText, Globe, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type MaterialViewerSource = {
  title: string
  file?: string
  fileUrl?: string
  external_url?: string
  html_content?: string
}

/** Detecta provedores conhecidos e devolve a URL "embebível". */
export function resolveEmbedUrl(url: string): string {
  if (!url) return ''
  try {
    const u = new URL(url)
    const host = u.hostname.replace('www.', '')
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = u.searchParams.get('v')
      if (v) return `https://www.youtube.com/embed/${v}`
      if (u.pathname.startsWith('/embed/')) return url
      if (u.pathname.startsWith('/shorts/')) {
        return `https://www.youtube.com/embed/${u.pathname.split('/')[2]}`
      }
    }
    if (host === 'youtu.be') return `https://www.youtube.com/embed${u.pathname}`
    if (host === 'vimeo.com') return `https://player.vimeo.com/video${u.pathname}`
    if (host === 'docs.google.com' && u.pathname.includes('/forms/')) {
      return url.includes('viewform?embedded=true') ? url : `${url}?embedded=true`
    }
    return url
  } catch {
    return url
  }
}

/** Se a URL é embedável via iframe (usado nos cards). */
export function isEmbedUrl(url?: string): boolean {
  if (!url) return false
  const host = (() => {
    try {
      return new URL(url).hostname.replace('www.', '')
    } catch {
      return ''
    }
  })()
  return (
    ['youtube.com', 'm.youtube.com', 'youtu.be', 'vimeo.com', 'docs.google.com'].includes(host) ||
    /\.(pdf)$/i.test(url)
  )
}

/** Iframe com sandbox — HTML/JS colado pelo Admin Master NÃO toca o DOM global. */
function SandboxedHtmlFrame({ html, title }: { html: string; title: string }) {
  const [srcDoc, setSrcDoc] = useState('')

  useEffect(() => {
    // Envolve o HTML num documento mínimo, isolado por sandbox.
    const doc = `<!doctype html><html><head><meta charset="utf-8">
<base target="_blank">
<style>body{font-family:ui-sans-serif,system-ui,sans-serif;padding:16px;color:#111;}img{max-width:100%;}</style>
</head><body>${html}</body></html>`
    setSrcDoc(doc)
  }, [html])

  return (
    <iframe
      srcDoc={srcDoc}
      title={title}
      sandbox="allow-scripts allow-popups"
      className="h-full w-full border-0 bg-white"
    />
  )
}

function PdfObject({ src, title }: { src: string; title: string }) {
  return (
    <object data={`${src}#toolbar=1&navpanes=0`} type="application/pdf" className="h-full w-full">
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-8 text-center">
        <FileText className="h-8 w-8 text-violet-500" />
        <p className="text-xs text-muted-foreground">
          Seu navegador não conseguiu exibir o PDF inline. Abra em nova aba ou baixe.
        </p>
        <Button asChild variant="outline" size="sm" className="rounded-full text-xs font-bold">
          <a href={src} target="_blank" rel="noreferrer" aria-label={`Abrir ${title} em nova aba`}>
            <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Abrir em Nova Aba
          </a>
        </Button>
      </div>
    </object>
  )
}

function EmbedFrame({ src, title }: { src: string; title: string }) {
  const [loading, setLoading] = useState(true)
  return (
    <div className="relative h-full w-full">
      {loading && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-background/80">
          <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
        </div>
      )}
      <iframe
        src={src}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        onLoad={() => setLoading(false)}
        className="h-full w-full border-0 bg-white"
      />
    </div>
  )
}

/**
 * Visualização universal do material:
 * - arquivo: PDF inline (object) — imagens inline; demais binários baixam/abrem;
 * - external_url: iframe de embed (YouTube/Vimeo/Forms/Generic);
 * - html_content: HTML/JS do Admin Master em iframe sandboxed (sem script global).
 */
export function MaterialViewerBody({
  material,
  className,
}: {
  material: MaterialViewerSource
  className?: string
}) {
  const embedSrc = useMemo(
    () => resolveEmbedUrl(material.external_url || ''),
    [material.external_url],
  )

  if (material.html_content && material.html_content.trim()) {
    return (
      <div className={cn('h-full w-full overflow-hidden', className)}>
        <SandboxedHtmlFrame html={material.html_content} title={material.title} />
      </div>
    )
  }

  if (material.fileUrl && material.file && /\.pdf$/i.test(material.file)) {
    return (
      <div className={cn('h-full w-full', className)}>
        <PdfObject src={material.fileUrl} title={material.title} />
      </div>
    )
  }

  if (material.fileUrl && material.file) {
    if (/\.(png|jpe?g|gif|webp|svg)$/i.test(material.file)) {
      return (
        <div
          className={cn(
            'flex h-full w-full items-center justify-center bg-muted/30 p-4',
            className,
          )}
        >
          <img
            src={material.fileUrl}
            alt={material.title}
            className="max-h-full max-w-full rounded-xl object-contain"
          />
        </div>
      )
    }
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-center gap-4 p-8 text-center',
          className,
        )}
      >
        <FileText className="h-10 w-10 text-violet-500" />
        <p className="text-sm font-bold">{material.file}</p>
        <p className="text-xs text-muted-foreground">
          Este formato (DOCX/XLSX/PPTX) não é exibido inline — baixe ou abra em nova aba.
        </p>
        <Button asChild size="sm" className="gradient-button rounded-full text-xs font-black">
          <a href={material.fileUrl} target="_blank" rel="noreferrer">
            <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Abrir / Baixar
          </a>
        </Button>
      </div>
    )
  }

  if (embedSrc) {
    return (
      <div className={cn('h-full w-full', className)}>
        <EmbedFrame src={embedSrc} title={material.title} />
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-center',
        className,
      )}
    >
      <Globe className="h-10 w-10 text-violet-400" />
      <p className="text-sm font-bold">Sem conteúdo embutido</p>
      <p className="text-xs text-muted-foreground">
        Este material ainda não tem arquivo, embed ou HTML associado.
      </p>
    </div>
  )
}
