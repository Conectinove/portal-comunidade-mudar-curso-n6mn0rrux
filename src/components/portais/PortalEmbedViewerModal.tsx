import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ExternalLink,
  RotateCw,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Globe,
  ShieldAlert,
  X,
  Copy,
  Check,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

interface PortalEmbedViewerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  url: string
  badge?: string
  description?: string
}

export const PortalEmbedViewerModal: React.FC<PortalEmbedViewerModalProps> = ({
  open,
  onOpenChange,
  title,
  url,
  badge = 'Página Incorporada',
  description,
}) => {
  const [iframeKey, setIframeKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isCopied, setIsCopied] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [hasLoadTimeout, setHasLoadTimeout] = useState(false)

  // Reseta estado quando abre ou muda a URL
  useEffect(() => {
    if (open) {
      setIsLoading(true)
      setHasLoadTimeout(false)
      setIframeKey((prev) => prev + 1)

      // Timeout preventivo caso o site bloqueie silenciosamente
      const timer = setTimeout(() => {
        setHasLoadTimeout(true)
      }, 7000)

      return () => clearTimeout(timer)
    }
  }, [open, url])

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setIsCopied(true)
      toast({
        title: 'URL copiada!',
        description: 'Link copiado para a área de transferência.',
      })
      setTimeout(() => setIsCopied(false), 2000)
    } catch {
      toast({
        title: 'Erro ao copiar',
        description: 'Não foi possível copiar o link.',
        variant: 'destructive',
      })
    }
  }

  const handleOpenExternal = () => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleReload = () => {
    setIsLoading(true)
    setHasLoadTimeout(false)
    setIframeKey((prev) => prev + 1)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`p-0 overflow-hidden flex flex-col bg-zinc-950 border-zinc-800 text-white transition-all duration-200 ${
          isFullscreen
            ? 'w-screen h-screen max-w-none max-h-none rounded-none'
            : 'max-w-6xl w-[96vw] h-[90vh] max-h-[92vh] rounded-2xl'
        }`}
      >
        {/* Barra Superior do Navegador / Header do Embed */}
        <DialogHeader className="p-3 sm:p-4 bg-zinc-900/90 border-b border-zinc-800/80 flex flex-row items-center justify-between gap-3 space-y-0 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-400 flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-sm sm:text-base font-bold text-white truncate">
                  {title}
                </DialogTitle>
                <Badge className="bg-violet-600/30 text-violet-300 border border-violet-500/40 text-[10px] font-semibold">
                  {badge}
                </Badge>
              </div>
              <DialogDescription className="text-xs text-zinc-400 truncate flex items-center gap-1.5 mt-0.5">
                <span className="font-mono text-[11px] text-zinc-400 truncate max-w-[280px] sm:max-w-md">
                  {url}
                </span>
              </DialogDescription>
            </div>
          </div>

          {/* Ações da Barra */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopyUrl}
              className="h-8 px-2 sm:px-2.5 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800"
              title="Copiar URL"
            >
              {isCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline ml-1.5">Copiar</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReload}
              className="h-8 px-2 sm:px-2.5 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800"
              title="Recarregar página"
            >
              <RotateCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-violet-400' : ''}`}
              />
              <span className="hidden sm:inline ml-1.5">Recarregar</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="h-8 px-2 sm:px-2.5 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800"
              title={isFullscreen ? 'Restaurar janela' : 'Tela cheia'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline ml-1.5">
                {isFullscreen ? 'Janela' : 'Maximizar'}
              </span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleOpenExternal}
              className="h-8 px-3 text-xs bg-violet-600 hover:bg-violet-700 text-white font-medium gap-1.5 shadow-sm"
              title="Abrir em nova aba"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir em Nova Aba</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 p-0 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg ml-1"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Faixa de Aviso sobre Bloqueio por X-Frame-Options */}
        <div className="bg-amber-950/40 border-b border-amber-900/50 px-4 py-2 text-[11px] text-amber-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 truncate">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              Caso o site externo bloqueie a exibição incorporada (política X-Frame-Options/CSP),
              clique em <strong className="text-amber-100">&quot;Abrir em Nova Aba&quot;</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={handleOpenExternal}
            className="underline font-semibold text-amber-300 hover:text-amber-100 shrink-0"
          >
            Abrir direto &rarr;
          </button>
        </div>

        {/* Área Central: Iframe + Loading + Fallback */}
        <div className="relative flex-1 w-full h-full bg-zinc-900 overflow-hidden">
          {isLoading && (
            <div className="absolute inset-0 z-10 bg-zinc-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
              <div className="w-10 h-10 rounded-2xl border-2 border-violet-500 border-t-transparent animate-spin mb-3" />
              <p className="text-sm font-semibold text-zinc-200">
                Carregando página incorporada...
              </p>
              <p className="text-xs text-zinc-400 mt-1 max-w-sm font-mono truncate">{url}</p>
            </div>
          )}

          {/* Iframe Real */}
          <iframe
            key={iframeKey}
            src={url}
            title={title}
            className="w-full h-full border-0 bg-white"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-modals allow-downloads"
            onLoad={() => setIsLoading(false)}
          />

          {/* Alerta de fallback caso demore muito para carregar (possível bloqueio) */}
          {hasLoadTimeout && (
            <div className="absolute bottom-4 left-4 right-4 z-20 pointer-events-none flex justify-center">
              <div className="pointer-events-auto max-w-lg bg-zinc-900/95 border border-zinc-700/80 rounded-xl p-3 shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-zinc-300">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    A página está demorando ou em branco? Alguns sites restringem iframes.
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleOpenExternal}
                  className="h-7 px-2.5 text-xs bg-amber-600 hover:bg-amber-700 text-white shrink-0 font-bold"
                >
                  Abrir fora
                </Button>
              </div>
            </div>
          )}
        </div>

        {description && (
          <div className="p-2.5 px-4 bg-zinc-950 border-t border-zinc-900 text-xs text-zinc-400 shrink-0 flex items-center justify-between">
            <span className="truncate">{description}</span>
            <span className="text-[10px] text-zinc-400 shrink-0">Pressione ESC para fechar</span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
