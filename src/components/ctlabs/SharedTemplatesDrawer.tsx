import { useEffect, useState } from 'react'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { LayoutTemplate, Loader2, RefreshCw, Save, Trash2, Wand2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  type PortalTemplateRecord,
  type SharedTemplateScope,
  usePortalTemplateApply,
  usePortalTemplates,
} from '@/hooks/usePortalTemplates'

interface SharedTemplatesDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  scope: SharedTemplateScope
  /** Aplica o config do tema no store correspondente do portal. */
  onApplyConfig: (config: Record<string, unknown>) => void
}

const SCOPE_LABEL: Record<SharedTemplateScope, string> = {
  ctlabs: 'CtLabs',
  'typing-lab': 'Lab de Digitação',
  'lab-aulas': 'Lab Aulas',
  shared: 'Compartilhado',
}

/**
 * Drawer "Modelos avançados" para /typing-lab e Lab Aulas (mesmo padrão do
 * CtLabs): reusa o hook usePortalTemplates (coleção ctlabs_portal_templates,
 * filtro por scope) e grava a preferência local via usePortalTemplateApply.
 */
export function SharedTemplatesDrawer({
  open,
  onOpenChange,
  scope,
  onApplyConfig,
}: SharedTemplatesDrawerProps) {
  const { shared, isLoading, error, refresh, saveTemplate, deleteTemplate } =
    usePortalTemplates(scope)
  const { applyTemplate, getStored } = usePortalTemplateApply(scope)
  const [name, setName] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [current, setCurrent] = useState<PortalTemplateRecord | null>(null)

  useEffect(() => {
    if (open) setCurrent(getStored())
  }, [open, getStored])

  const handleApply = (template: PortalTemplateRecord) => {
    applyTemplate(template, onApplyConfig)
    setCurrent(template)
  }

  const handleSaveCurrent = async () => {
    if (!name.trim()) {
      toast.error('Dê um nome ao modelo antes de salvar.')
      return
    }
    setIsSaving(true)
    try {
      // Salva o tema ATUAL do portal (capturado via onApplyConfig inverso: usamos o config atual do DOM/store)
      const themeConfig = collectPortalTheme()
      await saveTemplate({ name: name.trim(), scope, config: themeConfig })
      setName('')
      toast.success(`Modelo "${name.trim()}" salvo na galeria compartilhada!`)
    } catch {
      toast.error('Não foi possível salvar o modelo.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await deleteTemplate(deleteId)
      toast.success('Modelo removido da galeria.')
    } catch {
      toast.error('Não foi possível remover o modelo.')
    } finally {
      setDeleteId(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-black">
            <LayoutTemplate className="w-4 h-4 text-violet-600" />
            Modelos avançados — {SCOPE_LABEL[scope]}
          </DialogTitle>
          <DialogDescription>
            Galeria única sincronizada via backend (coleção ctlabs_portal_templates). Aplicar um
            modelo troca o tema do portal e a escolha fica salva neste dispositivo.
          </DialogDescription>
        </DialogHeader>

        {current && (
          <div className="rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50/60 dark:bg-violet-950/30 p-3 text-xs text-violet-800 dark:text-violet-200 flex items-center gap-2">
            <Wand2 className="w-4 h-4 shrink-0" />
            Modelo atual: <strong>{current.name}</strong>
            <Badge variant="outline" className="ml-auto">
              {SCOPE_LABEL[(current.scope as SharedTemplateScope) || scope] || current.scope}
            </Badge>
          </div>
        )}

        <ScrollArea className="max-h-[46vh] pr-2">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-neutral-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              Carregando modelos…
            </div>
          ) : error && shared.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200">
              {error}
            </div>
          ) : shared.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-6 text-center text-xs text-neutral-500">
              Nenhum modelo nesta galeria ainda. Salve o tema atual em um modelo para reutilizá-lo.
            </div>
          ) : (
            <ul className="space-y-2">
              {shared.map((tpl) => (
                <li
                  key={tpl.id}
                  className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                      {tpl.name}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {SCOPE_LABEL[(tpl.scope as SharedTemplateScope) || scope] || tpl.scope}
                    </p>
                  </div>
                  <Button type="button" size="sm" onClick={() => handleApply(tpl)}>
                    Aplicar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Excluir modelo ${tpl.name}`}
                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                    onClick={() => setDeleteId(tpl.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>

        <div className="flex items-end gap-2 pt-1">
          <div className="flex-1 grid gap-1.5">
            <Label htmlFor="shared-template-name">Salvar tema atual como modelo</Label>
            <Input
              id="shared-template-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Tema Violeta Elétrico"
              autoComplete="off"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Recarregar galeria"
            onClick={() => void refresh()}
            className="h-9 w-9 shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button type="button" onClick={() => void handleSaveCurrent()} disabled={isSaving}>
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar modelo
          </Button>
        </div>

        <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir modelo?</AlertDialogTitle>
              <AlertDialogDescription>
                O modelo sai da galeria compartilhada para todos os portais. Esta ação não pode ser
                desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={(e) => {
                  e.preventDefault()
                  void handleDelete()
                }}
              >
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  )
}

/** Coleta o tema visual atual do portal (accent + overrides de hero) para salvar como modelo. */
function collectPortalTheme(): Record<string, unknown> {
  try {
    const accent =
      getComputedStyle(document.documentElement).getPropertyValue('--lab-accent') ||
      getComputedStyle(document.body).getPropertyValue('--lab-accent') ||
      ''
    return {
      accent: accent.trim(),
      hero_title: localStorage.getItem('portal_hero_title') || undefined,
      hero_description: localStorage.getItem('portal_hero_description') || undefined,
      hero_badge: localStorage.getItem('portal_hero_badge') || undefined,
    }
  } catch {
    return {}
  }
}
