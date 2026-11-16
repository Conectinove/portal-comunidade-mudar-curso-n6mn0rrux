import { useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EMBED_SIZE_MIN, EMBED_SIZE_PRESETS, clampEmbedSize } from '@/lib/embedPermissions'
import { resolveEmbedSource } from '@/lib/embedResolver'
import { EmbedNativeRenderer } from './EmbedNativeRenderer'

export interface EmbedInsertResult {
  url: string
  caption?: string
  width?: number
  height?: number
}

interface EmbedInsertModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onInsert: (embed: EmbedInsertResult) => void
}

type SizeMode = 'preset' | 'custom'

/**
 * Modal "Incorporar" reutilizável (mesma lógica/UX do painel de Incorporações
 * em /comunidade/configuracoes): URL ou código iframe sanitizado, presets
 * Desktop/Tablet/Mobile e largura/altura personalizadas.
 */
export function EmbedInsertModal({ open, onOpenChange, onInsert }: EmbedInsertModalProps) {
  const [rawInput, setRawInput] = useState('')
  const [caption, setCaption] = useState('')
  const [sizeMode, setSizeMode] = useState<SizeMode>('preset')
  const [presetId, setPresetId] = useState(EMBED_SIZE_PRESETS[0].id)
  const [width, setWidth] = useState('800')
  const [height, setHeight] = useState('450')
  const [previewKey, setPreviewKey] = useState(0)

  useEffect(() => {
    if (open) {
      setRawInput('')
      setCaption('')
      setSizeMode('preset')
      setPresetId(EMBED_SIZE_PRESETS[0].id)
      setWidth(String(EMBED_SIZE_PRESETS[0].size.width))
      setHeight(String(EMBED_SIZE_PRESETS[0].size.height))
    }
  }, [open])

  const resolved = useMemo(() => resolveEmbedSource(rawInput), [rawInput])

  const currentPreset = EMBED_SIZE_PRESETS.find((p) => p.id === presetId) ?? EMBED_SIZE_PRESETS[0]

  const customPreviewSize = useMemo(
    () =>
      clampEmbedSize({
        width: Number(width) || EMBED_SIZE_MIN.width,
        height: Number(height) || EMBED_SIZE_MIN.height,
      }),
    [width, height],
  )

  const applyPreset = (id: string) => {
    setPresetId(id)
    const preset = EMBED_SIZE_PRESETS.find((p) => p.id === id)
    if (preset) {
      setWidth(String(preset.size.width))
      setHeight(String(preset.size.height))
    }
  }

  const resetPreview = () => setPreviewKey((k) => k + 1)

  const handleInsert = () => {
    if (!rawInput.trim()) {
      toast.error('Cole uma URL ou código de incorporação (iframe).')
      return
    }
    if (!resolved) {
      toast.error(
        'Conteúdo não permitido. Use uma URL https ou um iframe simples de fonte confiável.',
      )
      return
    }
    const isFull = width.trim() === '100' || width.trim() === '100%'
    const customSize = clampEmbedSize({
      width: Number(width) || EMBED_SIZE_MIN.width,
      height: Number(height) || EMBED_SIZE_MIN.height,
    })
    onInsert({
      url: resolved.src,
      caption: caption.trim() || undefined,
      width: sizeMode === 'custom' && !isFull ? customSize.width : undefined,
      height:
        sizeMode === 'custom' ? customSize.height : isFull ? undefined : currentPreset.size.height,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-xl max-h-[92dvh] overflow-y-auto rounded-2xl border-border/70 p-5 sm:p-6 gap-0">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg font-bold tracking-tight">
            Incorporar conteúdo
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
            Cole uma URL (YouTube, Vimeo, Spotify, Forms, Slides) ou um código de incorporação
            (iframe). Defina o tamanho com presets ou valores próprios.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="embed-insert-input" className="text-xs font-semibold">
              URL ou código de incorporação
            </Label>
            <Textarea
              id="embed-insert-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={
                'https://www.youtube.com/watch?v=...\n\nou <iframe src="..." ...></iframe>'
              }
              rows={3}
              className="text-xs font-mono resize-none"
              autoFocus
            />
            {rawInput.trim() && !resolved && (
              <p className="text-[11px] font-medium text-destructive" role="alert">
                Conteúdo não permitido. Use uma URL https ou um iframe simples de fonte confiável.
              </p>
            )}
            {rawInput.trim() && resolved && (
              <p className="text-[11px] font-medium text-muted-foreground" role="status">
                {resolved.kind === 'url'
                  ? `URL do iframe: ${resolved.src.slice(0, 90)}`
                  : 'Código iframe sanitizado.'}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="embed-insert-caption" className="text-xs font-semibold">
              Legenda (opcional)
            </Label>
            <Input
              id="embed-insert-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Ex.: Aula demonstrativa em vídeo"
              className="h-9 text-xs"
            />
            <p className="text-[11px] text-muted-foreground">
              Aparece sob o conteúdo incorporado para leitores e leitores de tela.
            </p>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold">Tamanho</Label>
            <Tabs value={sizeMode} onValueChange={(v) => setSizeMode(v as SizeMode)}>
              <TabsList className="h-8 w-full">
                <TabsTrigger value="preset" className="text-xs h-7 flex-1">
                  Presets
                </TabsTrigger>
                <TabsTrigger value="custom" className="text-xs h-7 flex-1">
                  Personalizado
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {sizeMode === 'preset' ? (
              <div className="grid grid-cols-3 gap-2">
                {EMBED_SIZE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={presetId === p.id}
                    onClick={() => applyPreset(p.id)}
                    className={`rounded-xl border px-2 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                      presetId === p.id
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/40'
                    }`}
                  >
                    <span className="block text-xs font-bold text-foreground">{p.label}</span>
                    <span className="block text-[10px] text-muted-foreground mt-0.5">
                      {p.size.width} × {p.size.height}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="embed-insert-width" className="text-[11px] text-muted-foreground">
                    Largura (px)
                  </Label>
                  <Input
                    id="embed-insert-width"
                    value={width}
                    onChange={(e) => setWidth(e.target.value)}
                    inputMode="numeric"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="embed-insert-height"
                    className="text-[11px] text-muted-foreground"
                  >
                    Altura (px)
                  </Label>
                  <Input
                    id="embed-insert-height"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {resolved && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Pré-visualização</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetPreview}
                  className="h-7 text-[11px] gap-1 text-muted-foreground"
                >
                  <RefreshCw className="h-3 w-3" /> Recarregar
                </Button>
              </div>
              <div className="rounded-xl border border-border/70 overflow-hidden bg-muted/30">
                <EmbedNativeRenderer
                  key={previewKey}
                  url={resolved.src}
                  caption={caption.trim() || undefined}
                  width={sizeMode === 'custom' ? customPreviewSize.width : currentPreset.size.width}
                  height={
                    sizeMode === 'custom' ? customPreviewSize.height : currentPreset.size.height
                  }
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-5 flex-col-reverse gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleInsert}
            disabled={!rawInput.trim() || !resolved}
            className="h-10 gap-1.5 font-bold"
          >
            <CheckIcon className="h-4 w-4" /> Incorporar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Ícone inline para não importar dois Check do lucide no mesmo arquivo
function CheckIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}
