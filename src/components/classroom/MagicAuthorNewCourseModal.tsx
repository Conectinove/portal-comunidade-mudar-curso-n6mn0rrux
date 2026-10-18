import { useState } from 'react'
import { Plus, Sparkles, Loader2, Check, Palette, Type } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { createCourse } from '@/services/community'
import type { CourseRecord } from '@/types/community'

export interface TrackVisualPreset {
  id: string
  name: string
  color: string
  font: string
  description: string
  tag: string
}

export const TRACK_PRESETS: TrackVisualPreset[] = [
  {
    id: 'informatica',
    name: 'Informática & Tecnologia',
    color: '#6366f1',
    font: 'Inter',
    description: 'Ferramentas digitais, digitação e rotinas',
    tag: 'Informática',
  },
  {
    id: 'marketing',
    name: 'Marketing Digital',
    color: '#ec4899',
    font: 'Poppins',
    description: 'Tráfego pago, SEO e lançamentos',
    tag: 'Marketing',
  },
  {
    id: 'redacao',
    name: 'Redação & Comunicação',
    color: '#f59e0b',
    font: 'Lato',
    description: 'Redação nota 1000 e método das 5 etapas',
    tag: 'Redação',
  },
  {
    id: 'concursos',
    name: 'Concursos Públicos',
    color: '#0ea5e9',
    font: 'Montserrat',
    description: 'Editais sintetizados, SERPRÓ e simulados',
    tag: 'Concursos',
  },
  {
    id: 'demais',
    name: 'Metodologia & Geral',
    color: '#8b5cf6',
    font: 'Quicksand',
    description: 'Planner 360, ofensiva e desenvolvimento pessoal',
    tag: 'Metodologia',
  },
]

interface MagicAuthorNewCourseModalProps {
  open: boolean
  onClose: () => void
  onCourseCreated: (course: CourseRecord) => void
}

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
}

export function MagicAuthorNewCourseModal({
  open,
  onClose,
  onCourseCreated,
}: MagicAuthorNewCourseModalProps) {
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [description, setDescription] = useState('')
  const [selectedPresetId, setSelectedPresetId] = useState<string>('marketing')
  const [customColor, setCustomColor] = useState('#ec4899')
  const [customFont, setCustomFont] = useState('Poppins')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleTitleChange = (val: string) => {
    setTitle(val)
    if (!slugTouched) {
      setSlug(slugify(val))
    }
  }

  const handlePresetSelect = (preset: TrackVisualPreset) => {
    setSelectedPresetId(preset.id)
    setCustomColor(preset.color)
    setCustomFont(preset.font)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanTitle = title.trim()
    const cleanSlug = (slug || slugify(cleanTitle)).trim()

    if (!cleanTitle) {
      toast.error('Informe o título do curso.')
      return
    }

    if (!cleanSlug) {
      toast.error('Informe o slug do curso.')
      return
    }

    setIsSubmitting(true)
    try {
      const created = await createCourse({
        title: cleanTitle,
        slug: cleanSlug,
        description: description.trim(),
        accent_color: customColor,
        font_family: customFont,
        workload_hours: 20,
      })

      toast.success(`Curso "${cleanTitle}" criado com sucesso! 🚀`, {
        description: 'Contexto do MagicAuthor atualizado para o novo curso.',
      })
      onCourseCreated(created)
      onClose()
      // Reset form
      setTitle('')
      setSlug('')
      setDescription('')
      setSlugTouched(false)
      setSelectedPresetId('marketing')
      setCustomColor('#ec4899')
      setCustomFont('Poppins')
    } catch (err: any) {
      const msg = err?.message || 'Não foi possível criar o curso no momento.'
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : undefined)}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border-violet-200 dark:border-violet-900/60 p-6 shadow-2xl">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 to-violet-600 text-white shadow-md shadow-pink-500/20">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <DialogTitle className="text-lg font-black tracking-tight text-foreground">
                Novo Curso no MagicAuthor
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Crie um novo curso oficial com identidade visual por trilha e grade pronta
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Título do Curso */}
          <div className="space-y-1.5">
            <Label htmlFor="course-title" className="text-xs font-bold">
              Título do Curso *
            </Label>
            <Input
              id="course-title"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Ex.: Marketing Digital Estratégico"
              required
              className="rounded-xl border-violet-200 focus-visible:ring-violet-500 text-sm"
            />
          </div>

          {/* Slug amigável */}
          <div className="space-y-1.5">
            <Label
              htmlFor="course-slug"
              className="text-xs font-bold flex items-center justify-between"
            >
              <span>Slug URL *</span>
              <span className="text-[10px] text-muted-foreground font-normal">
                Identificador único na URL
              </span>
            </Label>
            <Input
              id="course-slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(slugify(e.target.value))
              }}
              placeholder="ex: marketing-digital-estrategico"
              required
              className="rounded-xl border-violet-200 focus-visible:ring-violet-500 font-mono text-xs"
            />
          </div>

          {/* Descrição Curta */}
          <div className="space-y-1.5">
            <Label htmlFor="course-desc" className="text-xs font-bold">
              Descrição Curta (Tagline)
            </Label>
            <Textarea
              id="course-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Resumo em 1 ou 2 frases sobre a proposta pedagógica do curso..."
              rows={2}
              className="rounded-xl border-violet-200 focus-visible:ring-violet-500 text-xs resize-none"
            />
          </div>

          {/* Presets de Identidade Visual por Trilha */}
          <div className="space-y-2 pt-1">
            <Label className="text-xs font-bold flex items-center gap-1.5">
              <Palette className="h-3.5 w-3.5 text-pink-500" />
              <span>Identidade Visual por Trilha (Cores & Tipografia)</span>
            </Label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TRACK_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetSelect(preset)}
                    className={cn(
                      'p-2.5 rounded-2xl border text-left transition-all flex items-center gap-2.5 group relative',
                      isSelected
                        ? 'border-violet-500 bg-violet-50/60 dark:bg-violet-950/40 ring-2 ring-violet-500/30 shadow-xs'
                        : 'border-border/70 hover:border-violet-300 hover:bg-muted/40',
                    )}
                  >
                    <div
                      className="h-8 w-8 rounded-xl shrink-0 flex items-center justify-center text-white shadow-xs"
                      style={{ backgroundColor: preset.color }}
                    >
                      {isSelected ? (
                        <Check className="h-4 w-4 stroke-[3]" />
                      ) : (
                        <span className="text-[10px] font-black uppercase">
                          {preset.tag.slice(0, 2)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold truncate text-foreground">{preset.name}</p>
                      </div>
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono font-bold" style={{ color: preset.color }}>
                          {preset.color}
                        </span>
                        <span>·</span>
                        <span className="font-semibold">{preset.font}</span>
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Prévia dos valores selecionados */}
          <div className="rounded-2xl p-3 bg-muted/50 border border-border/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div
                className="h-5 w-5 rounded-lg border border-black/10 shadow-xs"
                style={{ backgroundColor: customColor }}
              />
              <span className="font-bold text-foreground">Cor de Destaque: {customColor}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Type className="h-3.5 w-3.5 text-violet-500" />
              <span>
                Fonte: <strong>{customFont}</strong>
              </span>
            </div>
          </div>

          <DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="bg-gradient-to-r from-pink-500 via-rose-500 to-violet-600 hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-pink-500/20"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Criando Curso...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Criar e Abrir no MagicAuthor
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default MagicAuthorNewCourseModal
