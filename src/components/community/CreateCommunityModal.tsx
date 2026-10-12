import { useState, type FormEvent } from 'react'
import { Plus, Users, Sparkles, Hash, Palette, FileText, Check, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { createCommunity } from '@/services/community'
import type { CommunityRecord } from '@/types/community'
import { cn } from '@/lib/utils'

export interface CreateCommunityModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (community: CommunityRecord) => void
}

const THEME_COLORS = [
  { name: 'Roxo Mudar (Padrão)', hex: '#8b5cf6' },
  { name: 'Rosa Vibrante', hex: '#ec4899' },
  { name: 'Azul Concursos', hex: '#0ea5e9' },
  { name: 'Verde Carreira', hex: '#10b981' },
  { name: 'Laranja Redação', hex: '#f59e0b' },
  { name: 'Índigo Tech', hex: '#6366f1' },
]

export function CreateCommunityModal({ open, onOpenChange, onCreated }: CreateCommunityModalProps) {
  const [name, setName] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugAuto, setSlugAuto] = useState(true)
  const [description, setDescription] = useState('')
  const [themeColor, setThemeColor] = useState('#8b5cf6')
  const [icon, setIcon] = useState('💬')
  const [bannerFile, setBannerFile] = useState<File | undefined>()
  const [saving, setSaving] = useState(false)

  const handleNameChange = (val: string) => {
    setName(val)
    if (slugAuto) {
      const generated = val
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 30)
      setSlug(generated)
      setDisplayName(`r/${generated || 'comunidade'}`)
    }
  }

  const handleSlugChange = (val: string) => {
    setSlugAuto(false)
    const clean = val
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 30)
    setSlug(clean)
    setDisplayName(`r/${clean || 'comunidade'}`)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Informe o nome da comunidade.')
      return
    }
    if (!slug.trim()) {
      toast.error('Informe o slug/endereço da comunidade.')
      return
    }

    setSaving(true)
    try {
      const created = await createCommunity({
        name: name.trim(),
        display_name: displayName.trim() || `r/${slug.trim()}`,
        slug: slug.trim(),
        description: description.trim(),
        theme_color: themeColor,
        icon: icon.trim() || '💬',
        bannerFile,
      })

      toast.success(`Comunidade ${created.display_name || created.name} criada com sucesso! 🎉`)
      onCreated(created)
      onOpenChange(false)

      // Limpar formulário
      setName('')
      setSlug('')
      setSlugAuto(true)
      setDisplayName('')
      setDescription('')
      setThemeColor('#8b5cf6')
      setIcon('💬')
      setBannerFile(undefined)
    } catch (err: any) {
      console.error('Erro ao criar comunidade:', err)
      toast.error(err?.message || 'Erro ao criar comunidade. Verifique se o slug já existe.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-3xl border border-violet-100 bg-card p-6 shadow-2xl dark:border-[#2e285d] dark:bg-[#1E1B4B]">
        <DialogHeader className="border-b border-violet-100 pb-4 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-xs font-black text-base"
              style={{ backgroundColor: themeColor }}
            >
              {icon || '💬'}
            </span>
            <div>
              <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
                Criar Nova Comunidade
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  Estilo Reddit
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Crie um espaço de debate exclusivo com feed, regras e membros dedicados.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5">
              Nome da Comunidade *
            </label>
            <Input
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Ex.: Carreiras Bancárias & SERPRÓ"
              maxLength={80}
              className="h-11 rounded-xl border-violet-100 bg-white/70 font-semibold focus-visible:ring-violet-500 dark:border-white/10 dark:bg-black/20"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
                <Hash className="h-3 w-3 text-violet-500" />
                Endereço / Slug *
              </label>
              <Input
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="carreiras-bancarias"
                className="h-10 rounded-xl font-mono text-xs font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-pink-500" />
                Nome de exibição
              </label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="r/carreiras-bancarias"
                className="h-10 rounded-xl text-xs font-bold text-violet-700 dark:text-violet-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
              <FileText className="h-3 w-3 text-violet-500" />
              Descrição / Propósito
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o foco, temas debatidos e objetivos desta comunidade..."
              rows={3}
              maxLength={300}
              className="resize-none rounded-xl border-violet-100 bg-white/70 font-normal focus-visible:ring-violet-500 dark:border-white/10 dark:bg-black/20"
            />
          </div>

          {/* Escolha de Cor/Tema */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
              <Palette className="h-3 w-3 text-violet-500" />
              Cor do Tema & Identidade
            </label>
            <div className="flex items-center gap-2.5 flex-wrap">
              {THEME_COLORS.map((col) => (
                <button
                  key={col.hex}
                  type="button"
                  onClick={() => setThemeColor(col.hex)}
                  title={col.name}
                  className={cn(
                    'h-7 w-7 rounded-full transition-transform flex items-center justify-center text-white shadow-xs',
                    themeColor === col.hex
                      ? 'scale-110 ring-2 ring-violet-500 ring-offset-2'
                      : 'hover:scale-105',
                  )}
                  style={{ backgroundColor: col.hex }}
                >
                  {themeColor === col.hex && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </button>
              ))}

              <div className="flex items-center gap-1 ml-auto">
                <span className="text-[11px] font-bold text-muted-foreground">Ícone:</span>
                <input
                  type="text"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  maxLength={4}
                  className="h-7 w-12 text-center rounded-lg border text-sm font-bold bg-background"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl font-bold"
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || !name.trim() || !slug.trim()}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 px-5 font-black text-white shadow-md hover:opacity-95"
            >
              {saving ? (
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              Criar Comunidade
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
