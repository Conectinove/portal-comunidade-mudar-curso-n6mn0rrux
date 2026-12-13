import React, { useEffect, useState } from 'react'
import { GripVertical, ArrowUp, ArrowDown, MonitorPlay, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
      setFeedback({ kind: 'ok', text: 'Ordem das abas salva.' })
    } catch (err) {
      console.error('[AbasTab] Falha ao salvar ordem das abas:', err)
      setFeedback({ kind: 'error', text: 'Não foi possível salvar a ordem das abas.' })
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
            Arraste pelo ícone ⠿ (ou use as setas) para reordenar as abas do portal.
          </p>
          <Button size="sm" onClick={handleSave} disabled={isSaving || navigation.length === 0}>
            {isSaving ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Salvando…
              </>
            ) : (
              'Salvar ordem'
            )}
          </Button>
        </div>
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
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.label}</span>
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
