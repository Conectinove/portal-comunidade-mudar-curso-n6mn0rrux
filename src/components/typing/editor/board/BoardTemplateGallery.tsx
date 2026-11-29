// src/components/typing/editor/board/boardTemplateGallery.tsx
// Galeria de templates estilo quadro branco: busca no topo, categorias na lateral
// (Sugeridos, Mapas, Diagramas, Quadros brancos, Wireframes, Todos) e "Meus templates".
// Reusa a biblioteca existente CANVAS_TEMPLATES + TEMPLATE_CATEGORIES (não duplica).
import { useMemo, useState } from 'react'
import { LayoutTemplate, Plus, Search, Sparkles, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { InfiniteBoard, elementsFromHtml, type BoardElement } from './InfiniteBoard'
import {
  CANVAS_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type CanvasTemplateCategory,
} from '@/services/labCanvasTemplates'

export interface UserBoardTemplate {
  id: string
  title: string
  html: string
  createdAt: string
}

type CategoryId = 'sugeridos' | CanvasTemplateCategory | 'todos'

/** Categorias do quadro → ids da biblioteca existente (TEMPLATE_CATEGORIES). */
const CATEGORY_TABS: { id: CategoryId; label: string; icon: React.ReactNode }[] = [
  { id: 'sugeridos', label: 'Sugeridos', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'educacional', label: 'Educacionais', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'marketing', label: 'Marketing', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'redes-sociais', label: 'Redes sociais', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'apresentacao', label: 'Apresentações', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'dados', label: 'Dados', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'email', label: 'E-mail', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'documento', label: 'Documento', icon: <LayoutTemplate className="w-4 h-4" /> },
  { id: 'todos', label: 'Todos', icon: <LayoutTemplate className="w-4 h-4" /> },
]

function matchCategory(templateCategory: string, tab: CategoryId) {
  if (tab === 'todos' || tab === 'sugeridos') return true
  return templateCategory === tab
}

interface BoardTemplateGalleryProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onApply: (elements: BoardElement[], templateTitle: string) => void
  userTemplates?: UserBoardTemplate[]
  onSaveAsTemplate?: (elements: BoardElement[]) => void
  currentElements?: BoardElement[]
}

function TemplatePreview({ html }: { html: string }) {
  const elements = useMemo(() => elementsFromHtml(html), [html])
  return (
    <div className="aspect-[4/3] bg-neutral-50 dark:bg-neutral-950 border-t border-neutral-100 dark:border-neutral-800 pointer-events-none overflow-hidden">
      {elements.length ? (
        <div className="w-[182%] h-[182%] origin-top-left scale-[0.55]">
          <InfiniteBoard elements={elements} readOnly className="w-full h-full" />
        </div>
      ) : null}
    </div>
  )
}

export function BoardTemplateGallery({
  open,
  onOpenChange,
  onApply,
  userTemplates = [],
  onSaveAsTemplate,
  currentElements = [],
}: BoardTemplateGalleryProps) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<CategoryId>('sugeridos')
  const [tabMeus, setTabMeus] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CANVAS_TEMPLATES.filter((t) => {
      if (q && !`${t.name} ${t.category}`.toLowerCase().includes(q)) return false
      return matchCategory(t.category, tab)
    })
  }, [query, tab])

  const filteredUser = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!tabMeus) return []
    return userTemplates.filter((t) => !q || t.title.toLowerCase().includes(q))
  }, [query, tabMeus, userTemplates])

  const applyTemplate = (title: string, html: string) => {
    onApply(elementsFromHtml(html), title)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[80dvh] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <DialogTitle className="text-xl font-black tracking-tight">
            Templates sugeridos <span className="text-neutral-400 font-bold">para quadros</span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex min-h-0">
          {/* ══ CATEGORIAS NA LATERAL ═══════════════════════════════════ */}
          <nav
            aria-label="Categorias de templates"
            className="w-52 shrink-0 border-r border-neutral-100 dark:border-neutral-800 p-3 flex flex-col gap-1 overflow-y-auto"
          >
            {CATEGORY_TABS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setTab(c.id)
                  setTabMeus(false)
                }}
                aria-pressed={tab === c.id && !tabMeus}
                className={cn(
                  'min-h-[44px] px-3 rounded-lg flex items-center gap-2 text-sm font-semibold transition-colors',
                  tab === c.id && !tabMeus
                    ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-200'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
                )}
              >
                {c.icon}
                {c.label}
              </button>
            ))}
            <div className="mt-auto pt-3 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setTabMeus(true)}
                aria-pressed={tabMeus}
                className={cn(
                  'min-h-[44px] w-full px-3 rounded-lg flex items-center gap-2 text-sm font-semibold',
                  tabMeus
                    ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-200'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
                )}
              >
                <LayoutTemplate className="w-4 h-4" />
                Meus templates
              </button>
            </div>
          </nav>

          {/* ══ BUSCA + CARDS COM PREVIEW ═══════════════════════════════ */}
          <div className="flex-1 flex flex-col min-w-0">
            <div className="p-4 pb-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Pesquisar templates"
                  aria-label="Pesquisar templates"
                  className="pl-9 min-h-[44px] rounded-xl"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Limpar busca"
                    onClick={() => setQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-4">
              {tabMeus ? (
                filteredUser.length ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredUser.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden bg-white dark:bg-neutral-900 shadow-sm hover:shadow-md transition-shadow"
                      >
                        <TemplatePreview html={t.html} />
                        <div className="flex items-center justify-between gap-2 p-3">
                          <p className="text-sm font-bold truncate">{t.title}</p>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button size="sm" onClick={() => applyTemplate(t.title, t.html)}>
                              Aplicar
                            </Button>
                            {onSaveAsTemplate && (
                              <button
                                type="button"
                                aria-label={`Excluir template ${t.title}`}
                                onClick={() => onSaveAsTemplate([])}
                                className="min-w-[44px] h-[44px] grid place-items-center rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/40"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={<LayoutTemplate className="w-8 h-8 text-violet-500" />}
                    title="Nenhum template salvo ainda"
                    desc="Monte um quadro e salve como template para reutilizar depois."
                    className="mt-8"
                  />
                )
              ) : filtered.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filtered.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => applyTemplate(t.name, t.html)}
                      className="text-left rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden bg-white dark:bg-neutral-900 shadow-sm hover:shadow-md hover:border-violet-300 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                    >
                      <div className="flex items-center gap-2 px-4 py-3">
                        <span className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-900/40 grid place-items-center text-sm">
                          {t.icon}
                        </span>
                        <p className="text-sm font-bold truncate">{t.name}</p>
                      </div>
                      <TemplatePreview html={t.html} />
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<Search className="w-8 h-8 text-neutral-400" />}
                  title="Nada encontrado"
                  desc={`Nenhum template para "${query}" nesta categoria.`}
                  className="mt-8"
                />
              )}
            </div>

            {onSaveAsTemplate && currentElements.length > 0 && (
              <div className="border-t border-neutral-100 dark:border-neutral-800 p-3 flex justify-end">
                <Button variant="outline" onClick={() => onSaveAsTemplate(currentElements)}>
                  <Plus className="w-4 h-4 mr-1.5" />
                  Salvar quadro atual como template
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
