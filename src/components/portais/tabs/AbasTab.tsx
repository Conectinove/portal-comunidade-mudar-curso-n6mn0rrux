import React, { useEffect, useState } from 'react'
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  MonitorPlay,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { getPortalConfig, savePortalConfig } from '@/services/portalConfigService'
import type { PortalNavItemConfig } from '@/services/portalConfigService'

interface AbasTabProps {
  portalId?: string
  navigation?: PortalNavItemConfig[]
  onChange?: (next: PortalNavItemConfig[]) => void
  onDirty?: () => void
}

/**
 * Aba "Abas" da edição avançada de portais — reordenar e mostrar/ocultar as
 * abas do portal. Suporta:
 *  - Drag & drop HTML5 nativo (além das setas subir/descer);
 *  - Preview ao vivo ao lado, na ordem/visibilidade/título ATUAIS (estado não
 *    salvo, atualiza enquanto arrasta), com o mesmo visual da navegação.
 */
export const AbasTab: React.FC<AbasTabProps> = ({
  portalId,
  navigation = [],
  onChange = () => {},
  onDirty = () => {},
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  // FRENTE 2: renomear / adicionar / remover abas
  const [renamingIndex, setRenamingIndex] = useState<number | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [adding, setAdding] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newPath, setNewPath] = useState('')

  const visibleCount = navigation.filter((item) => item.visible !== false).length

  const move = (from: number, to: number) => {
    if (to < 0 || to >= navigation.length || from === to) return
    const next = [...navigation]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
    onDirty()
    setFeedback(null)
  }

  const handleDrop = (targetIndex: number) => {
    if (dragIndex === null) return
    move(dragIndex, targetIndex)
    setDragIndex(null)
    setOverIndex(null)
  }

  const startRename = (index: number) => {
    setRenamingIndex(index)
    setRenameValue(navigation[index]?.label || '')
    setFeedback(null)
  }

  const commitRename = () => {
    const label = renameValue.trim()
    if (renamingIndex === null || !label) return
    const next = navigation.map((it, i) => (i === renamingIndex ? { ...it, label } : it))
    onChange(next)
    onDirty()
    setRenamingIndex(null)
    setRenameValue('')
    setFeedback(null)
  }

  const addTab = () => {
    const label = newLabel.trim()
    const path = newPath.trim() || '/'
    if (!label) return
    const next = [
      ...navigation,
      {
        id: `custom-${Date.now().toString(36)}`,
        originalLabel: label,
        label,
        path,
        visible: true,
        order: navigation.length + 1,
      },
    ]
    onChange(next)
    onDirty()
    setAdding(false)
    setNewLabel('')
    setNewPath('')
    setFeedback(null)
  }

  const removeTab = (index: number) => {
    const next = navigation.filter((_, i) => i !== index)
    onChange(next)
    onDirty()
    setFeedback(null)
  }

  const handleSave = async () => {
    setIsSaving(true)
    setFeedback(null)
    try {
      // order = i + 1 (1-based), igual ao padrão do portalConfigService
      const current = await getPortalConfig()
      await savePortalConfig({
        ...current,
        navigation: navigation.map((item, i) => ({ ...item, order: i + 1 })),
      })
      setFeedback({ kind: 'ok', text: 'Abas do portal salvas.' })
    } catch (err) {
      console.error('[AbasTab] Falha ao salvar abas do portal:', err)
      setFeedback({ kind: 'error', text: 'Não foi possível salvar as abas do portal.' })
    } finally {
      setIsSaving(false)
    }
  }

  // limpa o feedback após 3s
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 3000)
    return () => clearTimeout(timer)
  }, [feedback])

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {/* Lista editável */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-muted-foreground">
            Arraste pelo ícone ⠿ (ou use as setas) para reordenar; renomeie, adicione ou remova abas
            do portal.
          </p>
          <Button size="sm" onClick={handleSave} disabled={isSaving || navigation.length === 0}>
            {isSaving ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Salvando…
              </>
            ) : (
              'Salvar abas'
            )}
          </Button>
        </div>

        {/* FRENTE 2: adicionar nova aba */}
        {adding ? (
          <div className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-2.5">
            <label htmlFor="abas-nova-label" className="block text-xs font-bold">
              Título da nova aba
            </label>
            <Input
              id="abas-nova-label"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ex: Certificados"
              className="h-8 text-xs"
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTab()
              }}
            />
            <label htmlFor="abas-nova-path" className="block text-xs font-bold">
              Caminho (rota interna)
            </label>
            <Input
              id="abas-nova-path"
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder="/certificados"
              className="h-8 text-xs font-mono"
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTab()
              }}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={addTab} disabled={!newLabel.trim()}>
                <Check className="mr-1 h-3.5 w-3.5" /> Adicionar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setAdding(false)
                  setNewLabel('')
                  setNewPath('')
                }}
              >
                <X className="mr-1 h-3.5 w-3.5" /> Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)} className="w-full">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Adicionar nova aba
          </Button>
        )}
        {feedback && (
          <p
            role="status"
            className={cn(
              'text-xs font-bold',
              feedback.kind === 'ok' ? 'text-emerald-600' : 'text-destructive',
            )}
          >
            {feedback.text}
          </p>
        )}

        <ol className="space-y-1.5">
          {navigation.map((item, index) => {
            const isDragging = dragIndex === index
            const isOver = overIndex === index && dragIndex !== null && dragIndex !== index
            return (
              <li
                key={item.id || item.label || index}
                draggable
                onDragStart={(e) => {
                  setDragIndex(index)
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', String(index))
                }}
                onDragEnd={() => {
                  setDragIndex(null)
                  setOverIndex(null)
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  setOverIndex(index)
                }}
                onDragLeave={() => setOverIndex((cur) => (cur === index ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault()
                  handleDrop(index)
                }}
                className={cn(
                  'flex items-center gap-2 rounded-lg border bg-card px-2.5 py-2 transition-colors',
                  isDragging && 'opacity-40',
                  isOver && 'border-primary ring-1 ring-primary/40',
                )}
              >
                <span
                  className="cursor-grab text-muted-foreground/70 hover:text-foreground active:cursor-grabbing"
                  aria-hidden="true"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                {renamingIndex === index ? (
                  <Input
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename()
                      if (e.key === 'Escape') setRenamingIndex(null)
                    }}
                    aria-label={`Novo título da aba ${item.label}`}
                    className="h-7 flex-1 text-xs"
                    autoFocus
                  />
                ) : (
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                    {item.label}
                  </span>
                )}
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                  {index + 1}
                </span>
                <Switch
                  checked={item.visible !== false}
                  onCheckedChange={(checked) => {
                    const next = navigation.map((it, i) =>
                      i === index ? { ...it, visible: checked } : it,
                    )
                    onChange(next)
                    onDirty()
                  }}
                  aria-label={`Alternar visibilidade da aba ${item.label}`}
                />
                <div className="flex items-center gap-0.5">
                  {renamingIndex === index ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 text-emerald-600"
                        onClick={commitRename}
                        disabled={!renameValue.trim()}
                        aria-label={`Confirmar novo título da aba ${item.label}`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => setRenamingIndex(null)}
                        aria-label="Cancelar renomeação"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => startRename(index)}
                        aria-label={`Renomear aba ${item.label}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 text-destructive"
                        onClick={() => removeTab(index)}
                        aria-label={`Remover aba ${item.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                    aria-label={`Subir aba ${item.label}`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    disabled={index === navigation.length - 1}
                    onClick={() => move(index, index + 1)}
                    aria-label={`Descer aba ${item.label}`}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Preview ao vivo */}
      <aside className="space-y-2 lg:sticky lg:top-4 lg:self-start">
        <div className="flex items-center gap-1.5">
          <MonitorPlay className="h-4 w-4 text-muted-foreground" />
          <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">
            Preview ao vivo
          </p>
        </div>
        <div className="overflow-hidden rounded-xl border bg-zinc-950 text-white shadow-sm">
          <nav
            aria-label="Preview da navegação do portal"
            className="flex flex-row items-center gap-1 overflow-x-auto px-2 py-2"
          >
            {navigation
              .filter((item) => item.visible !== false)
              .map((item, i) => (
                <span
                  key={`${item.id || item.label}-preview-${i}`}
                  className={cn(
                    'shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold',
                    i === 0 ? 'bg-white text-zinc-950' : 'text-zinc-400 hover:text-white',
                  )}
                >
                  {item.label}
                </span>
              ))}
            {visibleCount === 0 && (
              <span className="px-2 py-1 text-xs text-zinc-500">Nenhuma aba visível</span>
            )}
          </nav>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Reflete a ordem/visibilidade atuais, antes de salvar.
        </p>
      </aside>
    </div>
  )
}

export default AbasTab
