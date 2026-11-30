import React, { useState, useEffect } from 'react'
import { Globe, X, Loader2, ExternalLink, ShieldAlert } from 'lucide-react'

interface PortalEmbedViewerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  url: string
  badge?: string
  description?: string
}

/**
 * Modal de tela cheia para visualizar páginas externas incorporadas via iframe.
 * Se o site externo bloquear a incorporação (X-Frame-Options), exibe fallback
 * com botão para abrir em nova aba.
 */
export const PortalEmbedViewerModal: React.FC<PortalEmbedViewerModalProps> = ({
  open,
  onOpenChange,
  title,
  url,
  badge,
  description,
}) => {
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    if (open) {
      setIsLoading(true)
      setHasError(false)
    }
  }, [open, url])

  if (!open) return null

  const isSecure = url.startsWith('https://') || url.startsWith('/')

  return (
    <div
      className="fixed inset-0 z-[100] bg-zinc-950/95 backdrop-blur-sm flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Visualizar página incorporada'}
    >
      {/* Barra superior */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 bg-zinc-900 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-violet-600 to-fuchsia-600 text-white shadow-md shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-white truncate">{title}</h2>
              {badge && (
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 text-[10px] font-bold uppercase tracking-wider border border-violet-500/40">
                  {badge}
                </span>
              )}
            </div>
            {description && (
              <p className="text-[11px] text-zinc-400 truncate max-w-xl">{description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 h-8 rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white text-xs font-bold transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Nova Aba
          </a>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Fechar visualização"
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Conteúdo do iframe */}
      <div className="flex-1 relative bg-white dark:bg-zinc-950 overflow-hidden">
        {isLoading && !hasError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-950 text-zinc-300">
            <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
            <p className="text-xs font-bold">Carregando página incorporada...</p>
          </div>
        )}

        {hasError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 p-8 bg-zinc-950 text-center">
            <ShieldAlert className="w-12 h-12 text-amber-400" />
            <div className="space-y-1 max-w-md">
              <p className="text-base font-black text-white">Site bloqueou a incorporação</p>
              <p className="text-xs text-zinc-400">
                O site de origem definiu uma política que impede a exibição dentro de iframes. Use o
                botão abaixo para abrir a página diretamente em nova aba.
              </p>
            </div>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir em Nova Aba
            </a>
          </div>
        )}

        {isSecure && url ? (
          <iframe
            src={url}
            title={title || 'Página incorporada'}
            className="w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false)
              setHasError(true)
            }}
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          !isLoading &&
          !hasError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center bg-zinc-950">
              <ShieldAlert className="w-10 h-10 text-amber-400" />
              <p className="text-sm font-bold text-white">
                Endereço inseguro: apenas links HTTPS são incorporados.
              </p>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-violet-300 hover:underline"
              >
                Abrir em nova aba mesmo assim
              </a>
            </div>
          )
        )}

        {/* Fallback por timeout: alguns sites respondem, mas negam o frame silenciosamente */}
        {isLoading && (
          <TimeoutProbe
            onTimeout={() => {
              setIsLoading(false)
              setHasError(true)
            }}
          />
        )}
      </div>
    </div>
  )
}

/**
 * Probe simples: se o iframe não disparar onLoad em 12 segundos,
 * assume bloqueio do site externo.
 */
const TimeoutProbe: React.FC<{ onTimeout: () => void }> = ({ onTimeout }) => {
  const [triggered, setTriggered] = useState(false)
  React.useEffect(() => {
    const t = setTimeout(() => {
      if (!triggered) {
        setTriggered(true)
        onTimeout()
      }
    }, 12_000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
