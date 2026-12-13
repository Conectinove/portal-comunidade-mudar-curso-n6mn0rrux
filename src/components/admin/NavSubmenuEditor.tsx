import React, { useState } from 'react'
import { ChevronDown, Plus, X, ArrowUp, ArrowDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MOBILE_NAV_CANDIDATES, type PortalMobileNavSubItem } from '@/services/portalConfigService'

interface NavSubmenuEditorProps {
  /** Paths ativos na barra mobile (apenas estes recebem submenus) */
  paths: string[]
  /** Submenus salvos em config.mobileNavigation.submenus */
  submenus: Record<string, PortalMobileNavSubItem[]>
  /** Grava a lista de subitens de um item pai (lista vazia remove) */
  onSetSubitems: (parentPath: string, subitems: PortalMobileNavSubItem[]) => void
  /** Reordena um subitem (delta -1/+1) */
  onMove: (parentPath: string, index: number, delta: number) => void
}

/**
 * Editor de submenus hierárquicos do menu mobile (MDS 1.1): para cada item
 * ativo da barra, permite adicionar/remover/reordenar subitens (rótulo + rota).
 * Persistido junto do "Salvar Alterações" em portal_config (app_settings).
 */
export function NavSubmenuEditor({
  paths,
  submenus,
  onSetSubitems,
  onMove,
}: NavSubmenuEditorProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())

  const toggle = (path: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })

  if (paths.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Ative pelo menos um item na barra mobile para configurar submenus.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      <div>
        <div className="text-sm font-semibold text-foreground">Submenus (itens expansíveis)</div>
        <div className="text-xs text-muted-foreground mt-0.5">
          Itens filhos exibidos no menu lateral/gaveta (MDS 1.1). Subitens sem rótulo e rota são
          descartados ao salvar.
        </div>
      </div>
      {paths.map((parentPath) => {
        const candidate = MOBILE_NAV_CANDIDATES.find((c) => c.path === parentPath)
        const items = submenus[parentPath] ?? []
        const isOpen = expanded.has(parentPath)
        return (
          <div key={parentPath} className="rounded-xl border bg-muted/10 overflow-hidden">
            <button
              type="button"
              onClick={() => toggle(parentPath)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-muted/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <span className="min-w-0">
                <span className="text-xs font-bold text-foreground">
                  {candidate?.label || parentPath}
                </span>
                <span className="ml-2 text-[10px] text-muted-foreground">
                  {items.length} {items.length === 1 ? 'subitem' : 'subitens'}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {isOpen && (
              <div className="border-t px-3 py-2.5 space-y-2">
                {items.length === 0 && (
                  <p className="text-[11px] text-muted-foreground">
                    Nenhum subitem ainda — este item navega direto para a rota.
                  </p>
                )}
                {items.map((sub, index) => (
                  <div key={index} className="flex flex-wrap items-center gap-1.5">
                    <Input
                      aria-label={`Rótulo do subitem ${index + 1} de ${candidate?.label || parentPath}`}
                      value={sub.label}
                      onChange={(e) => {
                        const next = items.map((it, i) =>
                          i === index ? { ...it, label: e.target.value } : it,
                        )
                        onSetSubitems(parentPath, next)
                      }}
                      placeholder="Rótulo"
                      className="h-8 flex-1 min-w-[120px] text-xs"
                    />
                    <Input
                      aria-label={`Rota do subitem ${index + 1} de ${candidate?.label || parentPath}`}
                      value={sub.path}
                      onChange={(e) => {
                        const next = items.map((it, i) =>
                          i === index ? { ...it, path: e.target.value } : it,
                        )
                        onSetSubitems(parentPath, next)
                      }}
                      placeholder="/rota"
                      className="h-8 flex-1 min-w-[120px] text-xs font-mono"
                    />
                    <div className="flex items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Mover subitem ${index + 1} para cima`}
                        disabled={index === 0}
                        onClick={() => onMove(parentPath, index, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Mover subitem ${index + 1} para baixo`}
                        disabled={index === items.length - 1}
                        onClick={() => onMove(parentPath, index, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        aria-label={`Remover subitem ${index + 1}`}
                        onClick={() =>
                          onSetSubitems(
                            parentPath,
                            items.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => onSetSubitems(parentPath, [...items, { label: '', path: '' }])}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar subitem
                </Button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default NavSubmenuEditor
