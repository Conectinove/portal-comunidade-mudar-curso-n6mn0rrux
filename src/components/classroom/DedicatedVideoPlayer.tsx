import React, { useState, useMemo } from 'react'
import { ExternalLink, RefreshCw, AlertCircle, Subtitles, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DedicatedVideoPlayerProps {
  embedUrl: string
  title: string
  rawUrl?: string
  provider?: 'youtube' | 'vimeo' | 'external'
  className?: string
  captionUrl?: string
  hasCaptionsConfigured?: boolean
}

/**
 * Player dedicado de vídeo externo (YouTube / Vimeo / Outros)
 * Renderiza com aspect ratio 16:9, moldura imersiva, controles do player,
 * botão de recarregar e fallback amigável caso haja falha ou bloqueio de cookies/embed.
 */
export const DedicatedVideoPlayer: React.FC<DedicatedVideoPlayerProps> = ({
  embedUrl,
  title,
  rawUrl,
  provider = 'external',
  className = '',
  captionUrl,
  hasCaptionsConfigured = false,
}) => {
  const [hasError, setHasError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false)

  const handleReload = () => {
    setHasError(false)
    setIsLoading(true)
    setReloadKey((prev) => prev + 1)
  }

  // Se houver captionUrl explícita ou for YouTube e o usuário tiver ativado ou configurado
  const showCaptionsToggle = Boolean(captionUrl || hasCaptionsConfigured || provider === 'youtube')

  // URL final enriquecida com parâmetros de legenda (cc_load_policy=1 para YouTube)
  const finalEmbedUrl = useMemo(() => {
    if (!embedUrl) return embedUrl
    if (provider === 'youtube') {
      try {
        const urlObj = new URL(embedUrl)
        if (subtitlesEnabled) {
          urlObj.searchParams.set('cc_load_policy', '1')
          urlObj.searchParams.set('cc_lang_pref', 'pt')
        } else {
          urlObj.searchParams.delete('cc_load_policy')
          urlObj.searchParams.delete('cc_lang_pref')
        }
        return urlObj.toString()
      } catch {
        return embedUrl
      }
    }
    return embedUrl
  }, [embedUrl, provider, subtitlesEnabled])

  const providerLabel =
    provider === 'youtube' ? 'YouTube' : provider === 'vimeo' ? 'Vimeo' : 'Vídeo Externo'

  const providerBadgeColor =
    provider === 'youtube'
      ? 'bg-red-600 text-white'
      : provider === 'vimeo'
        ? 'bg-sky-500 text-white'
        : 'bg-violet-600 text-white'

  return (
    <div
      className={`group relative aspect-video w-full overflow-hidden rounded-2xl bg-neutral-950 shadow-xl border border-neutral-800 ${className}`}
    >
      {/* Barra de identificação do player com indicador e ações rápidas */}
      <div className="absolute top-2 left-2 right-2 z-20 flex items-center justify-between pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <div className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md text-[11px] font-bold text-white border border-white/10 shadow-xs">
          <span className={`w-2 h-2 rounded-full ${providerBadgeColor}`} />
          <span>{providerLabel}</span>
          <span className="text-white/40">•</span>
          <span className="max-w-[200px] sm:max-w-xs truncate font-medium text-neutral-200">
            {title}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {showCaptionsToggle && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setSubtitlesEnabled((prev) => !prev)
                setIsLoading(true)
                setReloadKey((k) => k + 1)
              }}
              title={
                subtitlesEnabled ? 'Desativar legendas (CC)' : 'Ativar legendas em português (CC)'
              }
              className={`h-7 px-2 rounded-full backdrop-blur-md text-[11px] font-bold border transition ${
                subtitlesEnabled
                  ? 'bg-violet-600 text-white border-violet-400'
                  : 'bg-black/75 text-white hover:bg-black/90 border-white/10'
              }`}
            >
              <Subtitles className="h-3 w-3 mr-1" />
              <span>CC {subtitlesEnabled ? 'ON' : 'OFF'}</span>
            </Button>
          )}

          {/* Botão de baixar legenda VTT caso captionUrl exista */}
          {captionUrl && (
            <a
              href={captionUrl}
              download={`${title.toLowerCase().replace(/[^a-z0-9]/g, '-')}-legenda.vtt`}
              target="_blank"
              rel="noreferrer"
              className="h-7 px-2.5 rounded-full bg-black/75 backdrop-blur-md text-white hover:bg-violet-600 text-[11px] font-bold inline-flex items-center gap-1 border border-white/10 transition shadow-2xs"
              title="Baixar arquivo de legenda (.vtt)"
            >
              <Download className="h-3 w-3 text-violet-300" />
              <span>Baixar Legenda</span>
            </a>
          )}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleReload}
            title="Recarregar player de vídeo"
            className="h-7 w-7 p-0 rounded-full bg-black/75 backdrop-blur-md text-white hover:bg-black/90 hover:text-white border border-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>

          {rawUrl && (
            <a
              href={rawUrl}
              target="_blank"
              rel="noreferrer"
              title="Abrir no site oficial"
              className="h-7 px-2.5 rounded-full bg-black/75 backdrop-blur-md text-white hover:bg-black/90 text-[11px] font-bold inline-flex items-center gap-1 border border-white/10"
            >
              <span>Abrir</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* Loading placeholder enquanto o iframe inicializa */}
      {isLoading && !hasError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-neutral-950 text-neutral-400 gap-2 pointer-events-none">
          <div className="w-10 h-10 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
          <span className="text-xs font-medium text-neutral-400">
            Carregando player {providerLabel}...
          </span>
        </div>
      )}

      {/* Fallback amigável de erro */}
      {hasError ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-neutral-900/95 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md">
            <h4 className="text-sm font-bold text-white">
              Não foi possível carregar o vídeo inline
            </h4>
            <p className="text-xs text-neutral-400 leading-relaxed">
              O provedor ({providerLabel}) pode restringir a reprodução incorporada ou exigir
              permissão de cookies. Você pode recarregar ou abrir diretamente na plataforma.
            </p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleReload}
              className="h-8 px-3 rounded-xl border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700 text-xs font-bold gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tentar Novamente</span>
            </Button>
            {rawUrl && (
              <a
                href={rawUrl}
                target="_blank"
                rel="noreferrer"
                className="h-8 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                <span>Assistir no {providerLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      ) : (
        <iframe
          key={reloadKey}
          src={finalEmbedUrl}
          title={title}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false)
            setHasError(true)
          }}
        />
      )}
    </div>
  )
}
