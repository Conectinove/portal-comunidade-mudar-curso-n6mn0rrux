import React, { useState } from 'react'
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
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { MessageSquare, Mail, Bell, Sparkles } from 'lucide-react'
import type { OnboardingStepRecord } from '@/types/community'
import { toast } from 'sonner'

interface OnboardingStepEditModalProps {
  open: boolean
  step: OnboardingStepRecord | null
  onClose: () => void
  onSave: (payload: {
    id: string
    title: string
    description: string
    weight: number
    weight_percentage: number
    message_template: string
    channel_whatsapp: boolean
    channel_email: boolean
    channel_site: boolean
    change_note: string
  }) => Promise<void>
}

export function OnboardingStepEditModal({
  open,
  step,
  onClose,
  onSave,
}: OnboardingStepEditModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [weight, setWeight] = useState(1)
  const [percentage, setPercentage] = useState(13)
  const [template, setTemplate] = useState('')
  const [chWhatsapp, setChWhatsapp] = useState(true)
  const [chEmail, setChEmail] = useState(true)
  const [chSite, setChSite] = useState(true)
  const [changeNote, setChangeNote] = useState('')
  const [saving, setSaving] = useState(false)

  React.useEffect(() => {
    if (step) {
      setTitle(step.title)
      setDescription(step.description || '')
      setWeight(step.weight || 1)
      setPercentage(step.weight_percentage || 13)
      setTemplate(step.message_template)
      setChWhatsapp(step.channel_whatsapp ?? true)
      setChEmail(step.channel_email ?? true)
      setChSite(step.channel_site ?? true)
      setChangeNote('')
    }
  }, [step])

  if (!step) return null

  // Preview com variável substituída
  const previewText = template.replace(/\{\{\s*name\s*\}\}/gi, 'Donna Importa')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !template.trim()) {
      toast.error('Preencha o título e o template da mensagem.')
      return
    }

    try {
      setSaving(true)
      await onSave({
        id: step.id,
        title: title.trim(),
        description: description.trim(),
        weight: Number(weight),
        weight_percentage: Number(percentage),
        message_template: template.trim(),
        channel_whatsapp: chWhatsapp,
        channel_email: chEmail,
        channel_site: chSite,
        change_note: changeNote.trim() || 'Atualização via editor de templates',
      })
      toast.success('Etapa atualizada com versionamento auditável!')
      onClose()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar etapa.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300 font-black text-sm">
              {step.order}
            </span>
            <div>
              <DialogTitle className="text-xl font-black">
                Editar Etapa {step.order}: {step.title}
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Alterações criam uma nova versão automaticamente para auditoria.
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Título da Etapa</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-2xl"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Descrição Curta</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-2xl"
              placeholder="Ex: Mensagem de boas-vindas e credenciais"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Peso da Etapa</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="rounded-2xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Porcentagem Estimada (%)</Label>
              <Input
                type="number"
                min={1}
                max={100}
                value={percentage}
                onChange={(e) => setPercentage(Number(e.target.value))}
                className="rounded-2xl"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold">
                Template da Mensagem (use a variável{' '}
                <code className="bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 px-1 py-0.5 rounded text-[11px] font-mono">
                  {'{{name}}'}
                </code>
                )
              </Label>
              <Badge variant="outline" className="text-[10px] text-violet-600 border-violet-300">
                <Sparkles className="h-3 w-3 mr-1 text-pink-500" />
                Interpolação Ativa
              </Badge>
            </div>
            <Textarea
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="rounded-2xl min-h-[90px] text-sm"
              required
            />
          </div>

          {/* Preview da Mensagem */}
          <div className="rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-200/60 dark:border-violet-900/40 p-3 space-y-1">
            <span className="text-[11px] font-extrabold text-violet-700 dark:text-violet-300 uppercase tracking-wider block">
              Pré-visualização do Envio Real:
            </span>
            <p className="text-xs text-muted-foreground italic bg-white/70 dark:bg-black/30 p-2.5 rounded-xl border border-violet-100 dark:border-violet-900">
              "{previewText}"
            </p>
          </div>

          {/* Toggles de Canais */}
          <div className="space-y-2 pt-1">
            <Label className="text-xs font-bold text-muted-foreground block">
              Canais de Envio Habilitados:
            </Label>
            <div className="grid grid-cols-3 gap-2">
              <div className="flex items-center justify-between p-2.5 rounded-2xl border border-border bg-card">
                <span className="text-xs font-bold flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-500" /> WhatsApp
                </span>
                <Switch checked={chWhatsapp} onCheckedChange={setChWhatsapp} />
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-2xl border border-border bg-card">
                <span className="text-xs font-bold flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-blue-500" /> E-mail
                </span>
                <Switch checked={chEmail} onCheckedChange={setChEmail} />
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-2xl border border-border bg-card">
                <span className="text-xs font-bold flex items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5 text-pink-500" /> Site
                </span>
                <Switch checked={chSite} onCheckedChange={setChSite} />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold">
              Nota da Alteração (Opcional - para auditoria)
            </Label>
            <Input
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              placeholder="Ex: Ajuste de tom e novo gatilho de suporte"
              className="rounded-2xl text-xs"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-2xl"
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" className="gradient-button rounded-2xl" disabled={saving}>
              {saving ? 'Gravando Versão...' : 'Salvar Nova Versão'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
