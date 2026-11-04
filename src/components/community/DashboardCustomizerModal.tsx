import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  ArrowDown,
  ArrowUp,
  RotateCcw,
  Sliders,
  Check,
  Eye,
  EyeOff,
  GripVertical,
} from 'lucide-react'
import {
  DashboardBlockConfig,
  saveDashboardLayout,
  resetDashboardLayout,
} from '@/services/dashboardCustomizationService'
import { toast } from 'sonner'

export interface DashboardCustomizerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  blocks: DashboardBlockConfig[]
  onSave: (updatedBlocks: DashboardBlockConfig[]) => void
}

export function DashboardCustomizerModal({
  open,
  onOpenChange,
  blocks,
  onSave,
}: DashboardCustomizerModalProps) {
  const [items, setItems] = useState<DashboardBlockConfig[]>(blocks)
  const [saving, setSaving] = useState(false)

  // Atualiza itens locais ao abrir
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setItems([...blocks].sort((a, b) => a.order - b.order))
    }
    onOpenChange(isOpen)
  }

  const toggleVisibility = (id: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, visible: !it.visible } : it)))
  }

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= items.length) return

    const newItems = [...items]
    const temp = newItems[index]
    newItems[index] = newItems[targetIndex]
    newItems[targetIndex] = temp

    // Reatribui order sequencialmente
    const reordered = newItems.map((it, idx) => ({
      ...it,
      order: idx + 1,
    }))
    setItems(reordered)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveDashboardLayout(items)
      onSave(items)
      toast.success('Layout do dashboard salvo com sucesso!')
      onOpenChange(false)
    } catch {
      toast.error('Erro ao salvar layout.')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    setSaving(true)
    try {
      const defaults = await resetDashboardLayout()
      setItems(defaults)
      onSave(defaults)
      toast.success('Layout restaurado para o padrão!')
      onOpenChange(false)
    } catch {
      toast.error('Erro ao restaurar padrão.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] flex flex-col p-6">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2 text-primary">
            <Sliders className="h-5 w-5" />
            <DialogTitle className="text-lg font-bold">Personalizar Dashboard</DialogTitle>
          </div>
          <DialogDescription className="text-xs">
            Ative ou oculte blocos analíticos e ajuste a ordem de visualização no painel. Suas
            escolhas ficam salvas na sua conta.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-3 space-y-2 pr-1">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                item.visible
                  ? 'bg-card border-border/80 shadow-2xs'
                  : 'bg-muted/40 border-dashed border-border/60 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-2">
                <GripVertical className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-muted text-[10px] font-black text-muted-foreground">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <span className="font-semibold text-xs text-foreground block truncate">
                    {item.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {item.visible ? 'Visível no painel' : 'Oculto'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center gap-0.5 mr-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-md"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, 'up')}
                    title="Mover para cima"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-md"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 'down')}
                    title="Mover para baixo"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="flex items-center gap-1.5 pl-2 border-l border-border/60">
                  <Switch
                    checked={item.visible}
                    onCheckedChange={() => toggleVisibility(item.id)}
                    className="data-[state=checked]:bg-emerald-600"
                  />
                  {item.visible ? (
                    <Eye className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <DialogFooter className="pt-3 border-t border-border/50 flex sm:items-center sm:justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={saving}
            className="text-xs font-semibold gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar Padrão
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="text-xs font-bold gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Check className="h-3.5 w-3.5" />
              Salvar Preferências
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
