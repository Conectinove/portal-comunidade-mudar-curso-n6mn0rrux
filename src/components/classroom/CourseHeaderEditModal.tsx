import React, { useState } from 'react'
import { X, Settings, Sparkles, Flame, Award, Layers, BookOpen, CheckCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { CourseHeaderSettings } from '@/types/community'
import { toast } from 'sonner'

interface CourseHeaderEditModalProps {
  open: boolean
  onClose: () => void
  settings: CourseHeaderSettings
  onSave: (newSettings: CourseHeaderSettings) => Promise<void>
}

export function CourseHeaderEditModal({
  open,
  onClose,
  settings,
  onSave,
}: CourseHeaderEditModalProps) {
  const [formData, setFormData] = useState<CourseHeaderSettings>({ ...settings })
  const [saving, setSaving] = useState(false)

  // Sincronizar ao abrir
  React.useEffect(() => {
    if (open) {
      setFormData({
        ...settings,
        modulesCount: settings.modulesCount || 11,
        lessonsCount: settings.lessonsCount || 24,
        turboBadge:
          settings.turboBadge && settings.turboBadge !== 'DEMO'
            ? settings.turboBadge
            : 'IA OFICIAL',
      })
    }
  }, [open, settings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave(formData)
      toast.success('Cabeçalho do curso atualizado com sucesso!')
      onClose()
    } catch {
      toast.error('Erro ao salvar cabeçalho do curso.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-xl rounded-3xl border border-violet-100 bg-background/95 backdrop-blur-md p-6 shadow-2xl dark:border-violet-900/40">
        <DialogHeader>
          <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2">
            <Settings className="h-5 w-5 text-violet-600" />
            Editar Cabeçalho & Metadados do Curso
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Personalize os títulos, frase de destaque, badges e carga horária visíveis na Sala de
            Aula.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Título do Curso
              </label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="h-10 rounded-xl"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Badge Superior Esquerdo
              </label>
              <Input
                value={formData.badgeProgram}
                onChange={(e) => setFormData({ ...formData, badgeProgram: e.target.value })}
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Badge Categoria / Trilha
              </label>
              <Input
                value={formData.badgeTrack}
                onChange={(e) => setFormData({ ...formData, badgeTrack: e.target.value })}
                className="h-10 rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Selo do Gerador Turbo
              </label>
              <Input
                value={formData.turboBadge}
                onChange={(e) => setFormData({ ...formData, turboBadge: e.target.value })}
                placeholder="Ex: IA OFICIAL, PRO, NOVO"
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-muted-foreground block mb-1">
              Descrição Curta / Subtítulo
            </label>
            <Input
              value={formData.tagline}
              onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
              className="h-10 rounded-xl"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-muted-foreground block mb-1">
              Frase de Destaque Abaixo do Header
            </label>
            <Input
              value={formData.highlightQuote}
              onChange={(e) => setFormData({ ...formData, highlightQuote: e.target.value })}
              className="h-10 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Qtd Módulos
              </label>
              <Input
                type="number"
                value={formData.modulesCount}
                onChange={(e) =>
                  setFormData({ ...formData, modulesCount: Number(e.target.value) || 6 })
                }
                className="h-10 rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Qtd Aulas
              </label>
              <Input
                type="number"
                value={formData.lessonsCount}
                onChange={(e) =>
                  setFormData({ ...formData, lessonsCount: Number(e.target.value) || 24 })
                }
                className="h-10 rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Duração Total
              </label>
              <Input
                value={formData.totalHours}
                onChange={(e) => setFormData({ ...formData, totalHours: e.target.value })}
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <DialogFooter className="pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl h-10 text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="gradient-button rounded-xl h-10 text-xs font-black shadow-md px-5"
            >
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
