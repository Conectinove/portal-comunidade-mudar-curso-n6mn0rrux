import React, { useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Check, Eye, FileUp, ImageIcon, Loader2, RotateCcw, Trash2, Upload } from 'lucide-react'
import { MAX_LOGO_GALLERY_ITEMS, type PortalLogoGalleryItem } from '@/services/portalConfigService'

/** Tamanho máximo por imagem enviada (500 KB em base64 — value_text do app_settings) */
const MAX_FILE_BYTES = 500 * 1024

const MAX_DIMENSION = 512

interface PortalLogoGalleryPanelProps {
  gallery: PortalLogoGalleryItem[]
  activeLogoId: string | null
  onChange: (gallery: PortalLogoGalleryItem[], activeLogoId: string | null) => void
  disabled?: boolean
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'logo_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

/** Card padrão dos painéis internos: ícone + título + descrição no topo (mesmo layout do EdicaoAvancadaPortalModal) */
const PanelCard: React.FC<{
  icon: React.ReactNode
  title: string
  description?: React.ReactNode
  badge?: React.ReactNode
  children: React.ReactNode
  className?: string
}> = ({ icon, title, description, badge, children, className }) => (
  <div className={`rounded-xl border bg-card p-4 space-y-3 ${className || ''}`}>
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 shrink-0 [&>svg]:h-4 [&>svg]:w-4 text-purple-600 dark:text-purple-400">
          {icon}
        </div>
        <div>
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{description}</p>
          )}
        </div>
      </div>
      {badge}
    </div>
    <div className="border-t pt-3">{children}</div>
  </div>
)

/** Lê um arquivo de imagem e devolve um dataUrl base64 redimensionado (max 512px) */
function fileToResizedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo'))
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      const img = new Image()
      img.onerror = () => resolve(dataUrl) // SVGs sem dimensão: usa o original
      img.onload = () => {
        try {
          const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height))
          if (scale >= 1) {
            resolve(dataUrl)
            return
          }
          const canvas = document.createElement('canvas')
          canvas.width = Math.round(img.width * scale)
          canvas.height = Math.round(img.height * scale)
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            resolve(dataUrl)
            return
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          resolve(canvas.toDataURL('image/png'))
        } catch {
          resolve(dataUrl)
        }
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

export function PortalLogoGalleryPanel({
  gallery,
  activeLogoId,
  onChange,
  disabled,
}: PortalLogoGalleryPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null)

  const previewItem = useMemo(
    () => gallery.find((l) => l.id === previewId) || null,
    [gallery, previewId],
  )
  const activeItem = useMemo(
    () => gallery.find((l) => l.id === activeLogoId) || null,
    [gallery, activeLogoId],
  )
  const canAddMore = gallery.length < MAX_LOGO_GALLERY_ITEMS

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    setError('')
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) {
      setError('Selecione apenas arquivos de imagem (PNG, JPG, SVG, WEBP).')
      return
    }
    const slotsLeft = MAX_LOGO_GALLERY_ITEMS - gallery.length
    const selected = files.slice(0, slotsLeft)
    setBusy(true)
    try {
      const newItems: PortalLogoGalleryItem[] = []
      for (const file of selected) {
        if (file.size > MAX_FILE_BYTES * 4) {
          setError(`"${file.name}" é maior que 2 MB e foi ignorado.`)
          continue
        }
        const url = await fileToResizedDataUrl(file)
        newItems.push({
          id: makeId(),
          url,
          name: file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Logo',
          createdAt: new Date().toISOString(),
        })
      }
      if (newItems.length > 0) {
        // Primeiro upload da galeria já ativa o logo enviado
        const nextGallery = [...gallery, ...newItems]
        const nextActive = activeLogoId ?? newItems[0].id
        onChange(nextGallery, nextActive)
      }
    } catch (err) {
      console.error('[PortalLogoGalleryPanel] Falha ao processar imagens:', err)
      setError('Não foi possível processar uma das imagens. Tente outro arquivo.')
    } finally {
      setBusy(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handleActivate(id: string) {
    setError('')
    onChange(gallery, id)
  }

  function handleRemove(id: string) {
    const next = gallery.filter((l) => l.id !== id)
    const nextActive = activeLogoId === id ? (next[0]?.id ?? null) : activeLogoId
    onChange(next, nextActive)
    setPendingRemoveId(null)
  }

  function handleTestPreview() {
    if (!activeItem) return
    try {
      const win = window.open(activeItem.url, '_blank', 'noopener,noreferrer')
      if (!win) setError('O navegador bloqueou a prévia em nova aba.')
    } catch {
      setError('Não foi possível abrir a prévia da imagem.')
    }
  }

  return (
    <PanelCard
      icon={<ImageIcon className="w-4 h-4" />}
      title={`Galeria de Logos do Portal (${gallery.length}/${MAX_LOGO_GALLERY_ITEMS})`}
      description={
        <>
          Envie múltiplas versões da marca e escolha qual está <strong>ativa</strong>. O logo ativo
          alimenta o cabeçalho, rodapé, favicon e materiais impressos. Recomendado: PNG transparente
          ou SVG, até 2 MB.
        </>
      }
      badge={
        activeItem ? (
          <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-300">
            Ativa: {activeItem.name || 'Logo'}
          </Badge>
        ) : (
          <Badge variant="outline" className="text-[10px]">
            Nenhum logo da galeria ativo
          </Badge>
        )
      }
    >
      <div className="space-y-3">
        <input
          ref={fileInputRef}
          id="portal-logo-gallery-upload"
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs"
            disabled={disabled || busy || !canAddMore}
            onClick={() => fileInputRef.current?.click()}
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5 mr-1.5" />
            )}
            {canAddMore ? 'Enviar Logos' : 'Limite atingido'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            disabled={disabled || !activeItem}
            onClick={handleTestPreview}
          >
            <Eye className="w-3.5 h-3.5 mr-1.5" /> Abrir logo ativa em nova aba
          </Button>
        </div>
        {error && (
          <p className="text-[11px] text-destructive" role="alert">
            {error}
          </p>
        )}

        {gallery.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-center bg-muted/20">
            <FileUp className="w-8 h-8 mx-auto text-muted-foreground/60" aria-hidden="true" />
            <p className="text-xs text-muted-foreground mt-2">
              Nenhum logo na galeria ainda. Envie a primeira imagem acima.
            </p>
          </div>
        ) : (
          <ul
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
            aria-label="Logos enviados"
          >
            {gallery.map((item) => {
              const isActive = item.id === activeLogoId
              return (
                <li
                  key={item.id}
                  className={`group relative rounded-xl border p-2 bg-background transition-all ${
                    isActive
                      ? 'border-emerald-500 ring-1 ring-emerald-500 bg-emerald-500/5'
                      : 'hover:bg-muted/40'
                  }`}
                >
                  <div className="aspect-square rounded-lg border bg-white dark:bg-zinc-950 flex items-center justify-center overflow-hidden">
                    <img
                      src={item.url}
                      alt={`Logo enviada: ${item.name || item.id}`}
                      className="max-h-full max-w-full object-contain"
                      width={96}
                      height={96}
                      loading="lazy"
                    />
                  </div>
                  <div className="mt-1.5 px-0.5">
                    <p className="text-[11px] font-medium truncate" title={item.name}>
                      {item.name || 'Logo'}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {isActive ? 'Logo ativa do portal' : 'Na galeria'}
                    </p>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1">
                    {!isActive && (
                      <Button
                        type="button"
                        size="sm"
                        className="h-6 px-2 text-[10px] flex-1 text-white"
                        disabled={disabled}
                        onClick={() => handleActivate(item.id)}
                      >
                        <Check className="w-3 h-3 mr-0.5" /> Ativar
                      </Button>
                    )}
                    {isActive && (
                      <span className="flex-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1">
                        <Check className="w-3 h-3" /> Ativa
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                      aria-label={`Pré-visualizar ${item.name || 'logo'}`}
                      onClick={() => setPreviewId(item.id)}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                      aria-label={`Remover ${item.name || 'logo'} da galeria`}
                      disabled={disabled}
                      onClick={() => setPendingRemoveId(item.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        <p className="text-[11px] text-muted-foreground">
          Dica: use <strong>Ativar</strong> para trocar a logo do portal inteiro e{' '}
          <strong>Remover</strong> para apagar uma versão que não usa mais. A logo oficial
          MudarCurso continua disponível no botão "Restaurar Imagem Oficial" abaixo.
        </p>
      </div>

      {/* Prévia ampliada */}
      <AlertDialog open={previewId !== null} onOpenChange={(open) => !open && setPreviewId(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-sm">
              <ImageIcon className="w-4 h-4 text-purple-600" />
              {previewItem?.name || 'Logo'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div>
                <div className="mt-2 p-6 rounded-xl border bg-white dark:bg-zinc-950 flex items-center justify-center">
                  {previewItem && (
                    <img
                      src={previewItem.url}
                      alt={`Pré-visualização ampliada de ${previewItem.name || 'logo'}`}
                      className="max-h-64 w-auto object-contain"
                    />
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <Label
                    htmlFor="logo-gallery-preview-name"
                    className="text-[11px] text-muted-foreground shrink-0"
                  >
                    Nome na galeria
                  </Label>
                  <Input
                    id="logo-gallery-preview-name"
                    value={previewItem?.name || ''}
                    maxLength={40}
                    disabled={disabled}
                    onChange={(e) => {
                      if (!previewItem) return
                      onChange(
                        gallery.map((l) =>
                          l.id === previewItem.id ? { ...l, name: e.target.value } : l,
                        ),
                        activeLogoId,
                      )
                    }}
                    className="h-7 text-xs flex-1"
                    autoComplete="off"
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => {
                if (previewItem && previewItem.id !== activeLogoId) {
                  handleActivate(previewItem.id)
                }
                setPreviewId(null)
              }}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Usar esta logo
            </Button>
            <AlertDialogAction className="text-xs">Fechar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de remoção */}
      <AlertDialog
        open={pendingRemoveId !== null}
        onOpenChange={(open) => !open && setPendingRemoveId(null)}
      >
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-sm">Remover logo da galeria?</AlertDialogTitle>
            <AlertDialogDescription>
              A versão "{gallery.find((l) => l.id === pendingRemoveId)?.name || 'sem nome'}" será
              apagada permanentemente.{' '}
              {pendingRemoveId === activeLogoId
                ? 'Como ela é a logo ativa, a primeira restante da galeria assume automaticamente.'
                : 'As demais logos não são afetadas.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90 text-xs"
              onClick={() => pendingRemoveId && handleRemove(pendingRemoveId)}
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" /> Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PanelCard>
  )
}

/** Atalho usado no título do modal para indicar a fonte da logo em uso */
export function gallerySourceLabel(
  gallery: PortalLogoGalleryItem[],
  activeLogoId: string | null,
  fallbackUrl: string | undefined,
): string {
  const active = gallery.find((l) => l.id === activeLogoId)
  if (active) return `Galeria: ${active.name || 'Logo'}`
  if (fallbackUrl) return 'Imagem clássica do portal'
  return 'Monograma'
}

export default PortalLogoGalleryPanel
