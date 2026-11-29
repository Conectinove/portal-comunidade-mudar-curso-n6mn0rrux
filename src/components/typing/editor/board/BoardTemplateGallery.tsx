// src/components/typing/editor/board/BoardTemplateGallery.tsx
// Galeria de templates do quadro infinito: busca no topo, categorias na lateral e
// "Meus templates". Reusa as bibliotecas REAIS do projeto — BOARD_TEMPLATES
// (boardTemplates.ts), MIND_MAP_LIBRARY (spaceModelPresets.ts) e CANVAS_TEMPLATES +
// TEMPLATE_CATEGORIES + countTemplatesByCategory (labCanvasTemplates.ts) — sem duplicar catálogo.
import { useEffect, useMemo, useState } from 'react'
import { LayoutTemplate, Plus, Search, Sparkles, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/design/PortalPrimitives'
import {
  InfiniteBoard,
  elementsFromHtml,
  type BoardConnector,
  type BoardElement,
} from './InfiniteBoard'
import { BOARD_TEMPLATES, type BoardTemplateCategory } from '../boardTemplates'
import { MIND_MAP_LIBRARY } from '../lib/spaceModelPresets'
import {
  TEMPLATE_CATEGORIES,
  countTemplatesByCategory,
  type CanvasTemplateCategory,
} from '@/services/labCanvasTemplates'

const CARD_COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fae8ff', '#ffe4e6', '#e0e7ff']
const USER_TEMPLATES_KEY = 'board-user-templates-v1'

export interface GalleryPayload {
  elements: BoardElement[]
  connectors: BoardConnector[]
}

interface GalleryItem {
  id: string
  title: string
  icon: string
  source: string
  boardCategory?: BoardTemplateCategory
  canvasCategory?: CanvasTemplateCategory
  build: () => GalleryPayload
}

export interface UserBoardTemplate {
  id: string
  title: string
  elements: BoardElement[]
  createdAt: string
}

// ══ Conversões das bibliotecas reais → cards do quadro ══════════════════════

/** BOARD_TEMPLATES (cards nativos do quadro) → cards posicionados + conectores. */
function boardCardsToPayload(
  id: string,
  category: BoardTemplateCategory,
  cards: ReadonlyArray<{ title: string; text: string }>,
): GalleryPayload {
  const elements: BoardElement[] = cards.map((c, i) => ({
    id: `${id}-card-${i}`,
    type: (i === 0 ? 'heading' : 'card') as BoardElement['type'],
    title: c.title,
    content: c.text,
    x: i === 0 ? 420 : 80 + ((i - 1) % 3) * 320,
    y: i === 0 ? 60 : 300 + Math.floor((i - 1) / 3) * 230,
    width: 280,
    height: 170,
    color: CARD_COLORS[i % CARD_COLORS.length],
  }))
  const connectors: BoardConnector[] =
    category === 'mapas'
      ? elements
          .slice(1)
          .map((el, i) => ({ id: `${id}-con-${i}`, from: elements[0].id, to: el.id }))
      : category === 'diagramas'
        ? elements
            .slice(1)
            .map((el, i) => ({ id: `${id}-con-${i}`, from: elements[i].id, to: el.id }))
        : []
  return { elements, connectors }
}

/** MIND_MAP_LIBRARY (presets html dos mapas mentais) → cards via elementsFromHtml. */
function mindMapToPayload(idx: number, preset: { title: string; html: string }): GalleryPayload {
  const elements = elementsFromHtml(preset.html)
  const connectors: BoardConnector[] = elements
    .slice(1)
    .map((el, i) => ({ id: `mind-${idx}-con-${i}`, from: elements[0]?.id ?? '', to: el.id }))
  return { elements, connectors }
}

/** CANVAS_TEMPLATES (elementos SVG do Studio de Artes) → cards de texto do quadro. */
function canvasTemplateToPayload(
  tplId: string,
  raw: ReadonlyArray<{ name?: string; text?: string; x: number; y: number }>,
): GalleryPayload {
  const elements: BoardElement[] = []
  raw.forEach((e) => {
    const text = typeof e.text === 'string' ? e.text : ''
    if (!text.trim() || elements.length >= 12) return
    elements.push({
      id: `${tplId}-el-${elements.length}`,
      type: 'card',
      title: e.name,
      content: text,
      x: 80 + (e.x % 900) * 0.45,
      y: 80 + (e.y % 1200) * 0.35,
      width: 260,
      height: 150,
      color: CARD_COLORS[elements.length % CARD_COLORS.length],
    })
  })
  return { elements, connectors: [] }
}

// ══ Catálogo unificado (sem duplicar as bibliotecas) ═════════════════════════

const ITEMS: GalleryItem[] = [
  ...BOARD_TEMPLATES.map<GalleryItem>((t) => ({
    id: t.id,
    title: t.label,
    icon: t.icon,
    source: 'Quadro',
    boardCategory: t.category,
    build: () => boardCardsToPayload(t.id, t.category, t.cards),
  })),
  ...MIND_MAP_LIBRARY.map<GalleryItem>((p, i) => ({
    id: `mind-${i}`,
    title: p.title,
    icon: '🧠',
    source: 'Mapas mentais',
    boardCategory: 'mapas',
    build: () => mindMapToPayload(i, p),
  })),
  ...CANVAS_TEMPLATES.map<GalleryItem>((t) => ({
    id: `canvas-${t.id}`,
    title: t.name,
    icon: '🎨',
    source: 'Studio de Artes',
    canvasCategory: t.category,
    build: () => canvasTemplateToPayload(t.id, t.elements),
  })),
]
// NOTA: CANVAS_TEMPLATES usa elementos SVG do Studio de Artes; aqui entram APENAS
// como navegação por categoria (TEMPLATE_CATEGORIES + countTemplatesByCategory).
// A conversão para cards de texto (canvasTemplateToPayload) é best-effort e não
// substitui o motor SVG — o Studio continua renderizando seus próprios templates.

const boardCount = (cat: BoardTemplateCategory) =>
  ITEMS.filter((i) => i.boardCategory === cat).length

type TabId = 'sugeridos' | 'todos' | BoardTemplateCategory | `canvas-${CanvasTemplateCategory}`

const CATEGORY_TABS: { id: TabId; label: string; icon: React.ReactNode; count?: number }[] = [
  { id: 'sugeridos', label: 'Sugeridos', icon: <Sparkles className="w-4 h-4" /> },
  {
    id: 'mapas',
    label: 'Mapas',
    icon: <Sparkles className="w-4 h-4" />,
    count: boardCount('mapas'),
  },
  {
    id: 'diagramas',
    label: 'Diagramas',
    icon: <LayoutTemplate className="w-4 h-4" />,
    count: boardCount('diagramas'),
  },
  {
    id: 'quadros',
    label: 'Quadros brancos',
    icon: <LayoutTemplate className="w-4 h-4" />,
    count: boardCount('quadros'),
  },
  {
    id: 'wireframes',
    label: 'Wireframes',
    icon: <LayoutTemplate className="w-4 h-4" />,
    count: boardCount('wireframes'),
  },
  ...TEMPLATE_CATEGORIES.filter((c) => c.id !== 'all').map((c) => ({
    id: `canvas-${c.id}` as TabId,
    label: c.label,
    icon: <LayoutTemplate className="w-4 h-4" />,
    count: countTemplatesByCategory(c.id),
  })),
  { id: 'todos', label: 'Todos', icon: <LayoutTemplate className="w-4 h-4" /> },
]

interface BoardTemplateGalleryProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onApply: (elements: BoardElement[], connectors: BoardConnector[], title: string) => void
  currentElements?: BoardElement[]
}

function TemplatePreview({ elements }: { elements: BoardElement[] }) {
  return (
    <div className="aspect-[4/3] bg-neutral-50 dark:bg-neutral-950 border-t border-neutral-100 dark:border-neutral-800 pointer-events-none overflow-hidden">
      {elements.length ? (
        <div className="w-[182%] h-[182%] origin-top-left scale-[0.55]">
          <InfiniteBoard elements={elements} readOnly hideToolbar className="w-full h-full" />
        </div>
      ) : null}
    </div>
  )
}

function loadUserTemplates(): UserBoardTemplate[] {
  try {
    const raw = localStorage.getItem(USER_TEMPLATES_KEY)
    return raw ? (JSON.parse(raw) as UserBoardTemplate[]) : []
  } catch {
    return []
  }
}

export function BoardTemplateGallery({
  open,
  onOpenChange,
  onApply,
  currentElements = [],
}: BoardTemplateGalleryProps) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<TabId>('sugeridos')
  const [showMeus, setShowMeus] = useState(false)
  const [userTemplates, setUserTemplates] = useState<UserBoardTemplate[]>(loadUserTemplates)

  useEffect(() => {
    try {
      localStorage.setItem(USER_TEMPLATES_KEY, JSON.stringify(userTemplates))
    } catch {
      /* storage indisponível — segue sem persistir */
    }
  }, [userTemplates])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ITEMS.filter((item) => {
      if (q && !`${item.title} ${item.source}`.toLowerCase().includes(q)) return false
      if (tab === 'sugeridos') return Boolean(item.boardCategory)
      if (tab === 'todos') return true
      if (tab.startsWith('canvas-')) return item.canvasCategory === tab.slice(7)
      return item.boardCategory === tab
    })
  }, [query, tab])

  const filteredUser = useMemo(() => {
    const q = query.trim().toLowerCase()
    return userTemplates.filter((t) => !q || t.title.toLowerCase().includes(q))
  }, [query, userTemplates])

  const applyItem = (item: GalleryItem) => {
    const payload = item.build()
    onApply(payload.elements, payload.connectors, item.title)
    onOpenChange(false)
  }

  const applyUser = (t: UserBoardTemplate) => {
    onApply(t.elements, [], t.title)
    onOpenChange(false)
  }

  const saveCurrentAsTemplate = () => {
    if (!currentElements.length) return
    const item: UserBoardTemplate = {
      id: `user-${Date.now().toString(36)}`,
      title: `Meu quadro ${userTemplates.length + 1}`,
      elements: currentElements,
      createdAt: new Date().toISOString(),
    }
    setUserTemplates((prev) => [item, ...prev])
    setShowMeus(true)
    setQuery('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[80dvh] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="px-6 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <DialogTitle className="text-xl font-black tracking-tight">
            Templates <span className="text-neutral-400 font-bold">para quadros</span>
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
                  setShowMeus(false)
                }}
                aria-pressed={tab === c.id && !showMeus}
                className={cn(
                  'min-h-[44px] px-3 rounded-lg flex items-center gap-2 text-sm font-semibold transition-colors',
                  tab === c.id && !showMeus
                    ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-200'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
                )}
              >
                {c.icon}
                <span className="truncate">{c.label}</span>
                {typeof c.count === 'number' && (
                  <span className="ml-auto text-xs font-bold text-neutral-400">{c.count}</span>
                )}
              </button>
            ))}
            <div className="mt-auto pt-3 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setShowMeus(true)
                  setQuery('')
                }}
                aria-pressed={showMeus}
                className={cn(
                  'min-h-[44px] w-full px-3 rounded-lg flex items-center gap-2 text-sm font-semibold',
                  showMeus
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
              {showMeus ? (
                filteredUser.length ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredUser.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden bg-white dark:bg-neutral-900 shadow-sm hover:shadow-md transition-shadow"
                      >
                        <TemplatePreview elements={t.elements} />
                        <div className="flex items-center justify-between gap-2 p-3">
                          <p className="text-sm font-bold truncate">{t.title}</p>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button size="sm" onClick={() => applyUser(t)}>
                              Aplicar
                            </Button>
                            <button
                              type="button"
                              aria-label={`Excluir template ${t.title}`}
                              onClick={() =>
                                setUserTemplates((prev) => prev.filter((u) => u.id !== t.id))
                              }
                              className="min-w-[44px] h-[44px] grid place-items-center rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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
                  {filtered.map((item) => {
                    const preview = item.build()
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => applyItem(item)}
                        className="text-left rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden bg-white dark:bg-neutral-900 shadow-sm hover:shadow-md hover:border-violet-300 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                      >
                        <div className="flex items-center gap-2 px-4 py-3">
                          <span className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-900/40 grid place-items-center text-sm">
                            {item.icon}
                          </span>
                          <p className="text-sm font-bold truncate">{item.title}</p>
                        </div>
                        <TemplatePreview elements={preview.elements} />
                      </button>
                    )
                  })}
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

            {currentElements.length > 0 && (
              <div className="border-t border-neutral-100 dark:border-neutral-800 p-3 flex justify-end">
                <Button variant="outline" onClick={saveCurrentAsTemplate}>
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
