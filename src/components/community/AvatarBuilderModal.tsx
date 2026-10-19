import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Image as ImageIcon,
  LoaderCircle,
  Palette,
  Shapes,
  Smile,
  Trash2,
  Upload,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { initials } from '@/components/community/CommunityUI'
import { updateUserProfile } from '@/services/community'
import type { CustomAvatarConfig, UserRecord } from '@/types/community'

const PALETTE: { name: string; solid: string; gradient: string }[] = [
  {
    name: 'Violeta',
    solid: '#6B03ED',
    gradient: 'linear-gradient(135deg,#6B03ED 0%,#a855f7 100%)',
  },
  { name: 'Roxo', solid: '#8b5cf6', gradient: 'linear-gradient(135deg,#8b5cf6 0%,#6366f1 100%)' },
  {
    name: 'Magenta',
    solid: '#ec4899',
    gradient: 'linear-gradient(135deg,#ec4899 0%,#f43f5e 100%)',
  },
  { name: 'Âmbar', solid: '#f59e0b', gradient: 'linear-gradient(135deg,#f59e0b 0%,#f97316 100%)' },
  {
    name: 'Esmeralda',
    solid: '#10b981',
    gradient: 'linear-gradient(135deg,#10b981 0%,#06b6d4 100%)',
  },
  { name: 'Azul', solid: '#0ea5e9', gradient: 'linear-gradient(135deg,#0ea5e9 0%,#6366f1 100%)' },
  { name: 'Índigo', solid: '#6366f1', gradient: 'linear-gradient(135deg,#6366f1 0%,#3b82f6 100%)' },
  { name: 'Zinco', solid: '#3f3f46', gradient: 'linear-gradient(135deg,#3f3f46 0%,#71717a 100%)' },
]

const SHAPES: { key: 'circle' | 'rounded'; label: string }[] = [
  { key: 'circle', label: 'Círculo' },
  { key: 'rounded', label: 'Quadrado arredondado' },
]

const ICONS: string[] = ['🎓', '🚀', '🔥', '💡', '⭐', '🎨', '💻', '🦊', '🌱', '📚', '🎯', '🧠']

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: Partial<UserRecord> | null
  onSaved?: (updated: UserRecord) => void
}

export function AvatarBuilderModal({ open, onOpenChange, user, onSaved }: Props) {
  const [config, setConfig] = useState<CustomAvatarConfig>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (open) {
      setConfig((user as any)?.avatar_config || {})
      setError(null)
    }
  }, [open, user])

  const previewStyle = useMemo(
    () => ({ background: config.bg_gradient || config.bg_color || undefined }),
    [config],
  )

  const shapeClass = config.shape === 'rounded' ? 'rounded-2xl' : 'rounded-full'

  const pickIcon = (icon: string) =>
    setConfig((prev) => ({ ...prev, icon: prev.icon === icon ? undefined : icon }))

  const pickColor = (item: (typeof PALETTE)[number]) =>
    setConfig((prev) => ({ ...prev, bg_color: item.solid, bg_gradient: item.gradient }))

  const onFile = async (file?: File | null) => {
    if (!file) return
    setError(null)
    setUploading(true)
    try {
      // Reaproveita o upload oficial de avatar do usuário (campo avatar do users)
      await updateUserProfile({ avatar: file })
      const url = URL.createObjectURL(file)
      setConfig((prev) => ({ ...prev, image_url: url }))
    } catch (err: any) {
      setError(err?.message || 'Não foi possível enviar a imagem.')
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      const saved = await updateUserProfile({ avatar_config: config })
      onSaved?.(saved)
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message || 'Não foi possível salvar o avatar.')
    } finally {
      setSaving(false)
    }
  }

  const clearAvatar = async () => {
    setSaving(true)
    setError(null)
    try {
      await updateUserProfile({ avatar_config: {} as CustomAvatarConfig, removeAvatar: true })
      setConfig({})
      onSaved?.({ ...((user || {}) as UserRecord), avatar: '', avatar_config: {} } as UserRecord)
    } catch (err: any) {
      setError(err?.message || 'Não foi possível limpar o avatar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[28px] p-0 sm:max-w-lg">
        <div className="p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">Personalizar avatar</DialogTitle>
          </DialogHeader>

          <div className="mt-4 flex flex-col items-center gap-4">
            <div
              className={cn(
                'relative grid h-24 w-24 place-items-center overflow-hidden bg-gradient-to-br from-violet-500 to-fuchsia-500 text-3xl font-extrabold text-white shadow-lg ring-4 ring-white/60 dark:ring-white/10',
                shapeClass,
              )}
              style={previewStyle}
            >
              {config.image_url ? (
                <img
                  src={config.image_url}
                  alt="Pré-visualização do avatar"
                  className="h-full w-full object-cover"
                />
              ) : config.icon ? (
                <span className="scale-125 select-none">{config.icon}</span>
              ) : (
                <span>{initials(user?.name || 'Pessoa')}</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Pré-visualização ao vivo</p>
          </div>

          {/* Cor de fundo */}
          <section className="mt-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Palette className="h-4 w-4 text-violet-600" /> Cor de fundo
            </div>
            <div className="flex flex-wrap gap-2">
              {PALETTE.map((item) => {
                const selected = config.bg_color === item.solid
                return (
                  <button
                    key={item.name}
                    type="button"
                    title={item.name}
                    onClick={() => pickColor(item)}
                    className={cn(
                      'relative h-10 w-10 rounded-full border-2 transition-transform hover:scale-110',
                      selected
                        ? 'ring-2 ring-violet-600 ring-offset-2 dark:ring-offset-zinc-900'
                        : '',
                    )}
                    style={{ background: item.gradient }}
                  >
                    {selected && <Check className="absolute inset-0 m-auto h-4 w-4 text-white" />}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Forma */}
          <section className="mt-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Shapes className="h-4 w-4 text-violet-600" /> Forma
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SHAPES.map((shape) => {
                const active = (config.shape || 'circle') === shape.key
                return (
                  <button
                    key={shape.key}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, shape: shape.key }))}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-bold transition-colors',
                      active
                        ? 'border-violet-600 bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300',
                    )}
                  >
                    <span
                      className={cn(
                        'h-5 w-5 bg-violet-500',
                        shape.key === 'circle' ? 'rounded-full' : 'rounded-md',
                      )}
                    />
                    {shape.label}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Emoji / ícone central */}
          <section className="mt-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Smile className="h-4 w-4 text-violet-600" /> Emoji ou ícone central
            </div>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => pickIcon(icon)}
                  className={cn(
                    'grid h-11 w-11 place-items-center rounded-2xl border text-2xl transition-transform hover:scale-110',
                    config.icon === icon
                      ? 'border-violet-600 bg-violet-50 ring-2 ring-violet-600 ring-offset-2 dark:bg-violet-950/40 dark:ring-offset-zinc-900'
                      : 'border-zinc-200 bg-white dark:border-white/10 dark:bg-white/5',
                  )}
                >
                  {icon}
                </button>
              ))}
            </div>
          </section>

          {/* Upload de imagem própria */}
          <section className="mt-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <ImageIcon className="h-4 w-4 text-violet-600" /> Imagem própria
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void onFile(event.target.files?.[0])}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? (
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                Enviar imagem
              </Button>
              {(config.image_url || (user as any)?.avatar) && (
                <Button
                  type="button"
                  variant="ghost"
                  className="rounded-full text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  onClick={() => void clearAvatar()}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Remover imagem
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Dica: se preferir, envie sua própria foto — ela substitui o emoji central.
            </p>
          </section>

          {error && <p className="mt-4 text-sm font-semibold text-rose-600">{error}</p>}

          <div className="mt-6 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="rounded-full"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              className="gradient-button rounded-full"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              {saving && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
              Salvar avatar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
