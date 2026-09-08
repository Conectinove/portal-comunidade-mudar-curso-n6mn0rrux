import React, { useState } from 'react'
import { Settings, Sparkles, BookOpen, CheckCircle2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { CourseModuleRecord } from '@/types/community'
import { toast } from 'sonner'

interface ConectinoveEditModalProps {
  open: boolean
  onClose: () => void
  module: CourseModuleRecord | null
  onSave: (moduleId: string, data: Partial<CourseModuleRecord>) => Promise<void>
}

export function ConectinoveEditModal({ open, onClose, module, onSave }: ConectinoveEditModalProps) {
  const [tecnica, setTecnica] = useState(module?.tecnica_text || '')
  const [mercado, setMercado] = useState(module?.mercado_text || '')
  const [portfolio, setPortfolio] = useState(module?.portfolio_text || '')
  const [saving, setSaving] = useState(false)

  React.useEffect(() => {
    if (module) {
      setTecnica(module.tecnica_text || '')
      setMercado(module.mercado_text || '')
      setPortfolio(module.portfolio_text || '')
    }
  }, [module])

  if (!module) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave(module.id, {
        tecnica_text: tecnica,
        mercado_text: mercado,
        portfolio_text: portfolio,
      })
      toast.success('Método Conectinove atualizado com sucesso!')
      onClose()
    } catch {
      toast.error('Erro ao atualizar Método Conectinove.')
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
            Editar Método Conectinove — {module.title}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Ajuste os três pilares metodológicos que preparam o aluno com segurança: Técnica,
            Mercado e Portfólio.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-bold text-violet-700 dark:text-violet-300 block mb-1">
              🥪 TÉCNICA (Prática guiada + protocolos)
            </label>
            <Textarea
              value={tecnica}
              onChange={(e) => setTecnica(e.target.value)}
              className="min-h-[70px] rounded-xl text-xs"
              placeholder="Ex: Prints protocolos + checklist diário."
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block mb-1">
              💼 MERCADO (Material para divulgação e captação)
            </label>
            <Textarea
              value={mercado}
              onChange={(e) => setMercado(e.target.value)}
              className="min-h-[70px] rounded-xl text-xs"
              placeholder="Ex: PDF-isca '10 Cuidados Essenciais' (3 grupos FB)."
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-purple-700 dark:text-purple-300 block mb-1">
              📋 PORTFÓLIO (Apresentação prática final em PDF)
            </label>
            <Textarea
              value={portfolio}
              onChange={(e) => setPortfolio(e.target.value)}
              className="min-h-[70px] rounded-xl text-xs"
              placeholder="Ex: Apresentação 'Confiança no Cuidado' (PDF + mockup)."
              required
            />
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
