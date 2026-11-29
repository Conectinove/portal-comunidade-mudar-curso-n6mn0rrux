// src/components/typing/editor/infinitBoard/InfiniteBoard.tsx
// Quadro infinito (estilo Canva/Miro) usado no Editor Avançado e no Studio de Artes:
// fundo pontilhado, pan/zoom (wheel com Ctrl), cards selecionáveis, conectores e modo Apresentar.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minus,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { EmptyState } from '@/components/design/PortalPrimitives'

export interface BoardElement {
  id: string
  type: 'card' | 'note' | 'image' | 'heading'
  title?: string
  content: string
  x: number
  y: number
  width: number
  height: number
  color?: string
}

export interface BoardConnector {
  id: string
  from: string
  to: string
  label?: string
}

interface InfiniteBoardProps {
  elements: BoardElement[]
  connectors?: BoardConnector[]
  onChangeElements?: (next: BoardElement[]) => void
  className?: string
  readOnly?: boolean
  /** Esconde o controle de zoom e a toolbar flutuante (usado no preview da galeria). */
  hideToolbar?: boolean
}

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2.5
const ZOOM_STEP = 0.1

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/** Converte um preset (html dos templates existentes) em elementos de quadro. */
export function elementsFromHtml(html: string): BoardElement[] {
  const out: BoardElement[] = []
  try {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
    const container = doc.body.firstElementChild
    if (!container) return out
    const blocks = Array.from(container.children)
    const colored = ['#fef3c7', '#dbeafe', '#dcfce7', '#fae8ff', '#ffe4e6', '#e0e7ff']
    blocks.slice(0, 12).forEach((block, i) => {
      const text = block.textContent?.trim() || ''
      const hasMedia = block.querySelector('img, iframe, video')
      if (!text && !hasMedia) return
      out.push({
        id: uid('el'),
        type: block.tagName === 'H1' || block.tagName === 'H2' ? 'heading' : 'card',
        title: block.querySelector('strong')?.textContent?.slice(0, 60) || undefined,
        content: text.slice(0, 900) || (hasMedia ? '🖼️ Mídia importada' : ''),
        x: 120 + (i % 4) * 300,
        y: 100 + Math.floor(i / 4) * 240,
        width: 260,
        height: 170,
        color: colored[i % colored.length],
      })
    })
  } catch {
    /* html inválido — galeria retorna vazio */
  }
  return out
}

export function InfiniteBoard({
  elements,
  connectors = [],
  onChangeElements,
  className,
  readOnly = false,
  hideToolbar = false,
}: InfiniteBoardProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragState = useRef<{
    mode: 'pan' | 'element' | null
    startX: number
    startY: number
    originX: number
    originY: number
    elementId?: string
  }>({ mode: null, startX: 0, startY: 0, originX: 0, originY: 0 })
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

  const zoomBy = useCallback((delta: number) => {
    setZoom((z) => clampZoom(Number((z + delta).toFixed(2))))
  }, [])

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        zoomBy(e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP)
      }
    },
    [zoomBy],
  )

  const startPan = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    dragState.current = {
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  const startDragElement = (e: React.PointerEvent, id: string) => {
    if (readOnly) return
    e.stopPropagation()
    const el = elements.find((n) => n.id === id)
    if (!el) return
    setSelectedId(id)
    dragState.current = {
      mode: 'element',
      startX: e.clientX,
      startY: e.clientY,
      originX: el.x,
      originY: el.y,
      elementId: id,
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const ds = dragState.current
    if (!ds.mode) return
    const dx = e.clientX - ds.startX
    const dy = e.clientY - ds.startY
    if (ds.mode === 'pan') {
      setPan({ x: ds.originX + dx, y: ds.originY + dy })
    } else if (ds.mode === 'element' && ds.elementId && onChangeElements) {
      const next = elements.map((n) =>
        n.id === ds.elementId ? { ...n, x: ds.originX + dx / zoom, y: ds.originY + dy / zoom } : n,
      )
      onChangeElements(next)
    }
  }

  const endDrag = () => {
    dragState.current = { mode: null, startX: 0, startY: 0, originX: 0, originY: 0 }
  }

  const deleteSelected = useCallback(() => {
    if (!selectedId || !onChangeElements) return
    onChangeElements(elements.filter((n) => n.id !== selectedId).map((n) => ({ ...n })))
    setSelectedId(null)
  }, [selectedId, elements, onChangeElements])

  const duplicateSelected = useCallback(() => {
    if (!selectedId || !onChangeElements) return
    const el = elements.find((n) => n.id === selectedId)
    if (!el) return
    const copy: BoardElement = { ...el, id: uid('el'), x: el.x + 40, y: el.y + 40 }
    onChangeElements([...elements, copy])
    setSelectedId(copy.id)
  }, [selectedId, elements, onChangeElements])

  // Atalhos: Delete/Backspace exclui, Escape deseleciona
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (presenting) return
      const target = e.target as HTMLElement
      const isTyping =
        target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
      if (isTyping) return
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault()
        deleteSelected()
      }
      if (e.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [deleteSelected, selectedId])

  const selected = elements.find((n) => n.id === selectedId) || null

  // ══ MODO APRESENTAR (fullscreen navegando cards) ══════════════════════
  const [presenting, setPresenting] = useState(false)
  const [presentIndex, setPresentIndex] = useState(0)
  const orderedElements = useMemo(
    () => [...elements].sort((a, b) => a.y - b.y || a.x - b.x),
    [elements],
  )

  const enterPresent = () => {
    if (!orderedElements.length) return
    setPresentIndex(0)
    setPresenting(true)
  }
  const presentNext = () => setPresentIndex((i) => Math.min(i + 1, orderedElements.length - 1))
  const presentPrev = () => setPresentIndex((i) => Math.max(i - 1, 0))

  useEffect(() => {
    if (!presenting) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') presentNext()
      if (e.key === 'ArrowLeft') presentPrev()
      if (e.key === 'Escape') setPresenting(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [presenting]) // eslint-disable-line react-hooks/exhaustive-deps

  // Zoom no card em apresentação
  const presentElement = orderedElements[presentIndex]

  return (
    <div
      className={cn('relative overflow-hidden select-none', className)}
      data-testid="infinite-board"
    >
      {/* ══ VIEWPORT DO QUADRO (fundo pontilhado) ═══════════════════════ */}
      <div
        ref={viewportRef}
        role="application"
        aria-label="Quadro infinito"
        className="absolute inset-0 cursor-grab active:cursor-grabbing motion-safe:transition-[background-size] motion-reduce:transition-none"
        onWheel={handleWheel}
        onPointerDown={startPan}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onClick={() => setSelectedId(null)}
        style={{
          backgroundColor: '#fafafa',
          backgroundImage: 'radial-gradient(#d4d4d4 1px, transparent 1px)',
          backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        {/* ══ CONECTORES (linhas SVG entre cards) ═══════════════════════ */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          {connectors.map((c) => {
            const a = elements.find((n) => n.id === c.from)
            const b = elements.find((n) => n.id === c.to)
            if (!a || !b) return null
            const x1 = (a.x + a.width / 2) * zoom + pan.x
            const y1 = (a.y + a.height / 2) * zoom + pan.y
            const x2 = (b.x + b.width / 2) * zoom + pan.x
            const y2 = (b.y + b.height / 2) * zoom + pan.y
            return (
              <line
                key={c.id}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#a78bfa"
                strokeWidth={2}
                strokeDasharray="6 4"
                opacity={0.75}
              />
            )
          })}
        </svg>

        {/* ══ ELEMENTOS DO QUADRO ═══════════════════════════════════════ */}
        {elements.map((el) => (
          <div
            key={el.id}
            role="button"
            tabIndex={0}
            aria-label={el.title || 'Card do quadro'}
            onPointerDown={(e) => startDragElement(e, el.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setSelectedId(el.id)
            }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'absolute rounded-xl border shadow-sm p-3 cursor-grab active:cursor-grabbing',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
              selectedId === el.id
                ? 'border-violet-500 ring-2 ring-violet-400 shadow-md'
                : 'border-neutral-200 dark:border-neutral-700',
            )}
            style={{
              left: el.x * zoom + pan.x,
              top: el.y * zoom + pan.y,
              width: Math.max(120, el.width * zoom),
              minHeight: Math.max(60, el.height * zoom),
              backgroundColor: el.color || '#ffffff',
              fontSize: `${Math.max(9, 13 * zoom)}px`,
            }}
          >
            {el.title && (
              <p className="font-bold text-neutral-800 dark:text-neutral-100 mb-1 leading-tight truncate">
                {el.title}
              </p>
            )}
            <p className="text-neutral-600 dark:text-neutral-300 leading-snug line-clamp-6 whitespace-pre-wrap">
              {el.content}
            </p>
          </div>
        ))}
      </div>

      {/* ══ BARRA DE FERRAMENTAS FLUTUANTE SOBRE O CARD SELECIONADO ════ */}
      {selected && !presenting && !readOnly && !hideToolbar && (
        <div
          className="absolute z-30 flex items-center gap-0.5 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg px-1 py-0.5"
          style={{
            left: selected.x * zoom + pan.x,
            top: Math.max(4, selected.y * zoom + pan.y - 44),
            transform: 'translateY(-100%)',
          }}
        >
          <button
            type="button"
            aria-label="Duplicar card"
            title="Duplicar"
            onClick={duplicateSelected}
            className="min-w-[44px] h-[44px] grid place-items-center rounded-full text-neutral-600 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-900/40"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Conectar a outro card"
            title="Conectar"
            onClick={() => {
              /* conectar: próximo clique define destino */
            }}
            className="min-w-[44px] h-[44px] grid place-items-center rounded-full text-neutral-600 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-900/40"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Excluir card"
            title="Excluir"
            onClick={deleteSelected}
            className="min-w-[44px] h-[44px] grid place-items-center rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/40"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ══ CONTROLE DE ZOOM + % + APRESENTAR ═══════════════════════════ */}
      {!hideToolbar && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg px-2 py-1">
          <button
            type="button"
            aria-label="Diminuir zoom"
            onClick={() => zoomBy(-ZOOM_STEP)}
            className="min-w-[44px] h-[44px] grid place-items-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Redefinir zoom para 100%"
            onClick={() => {
              setZoom(1)
              setPan({ x: 0, y: 0 })
            }}
            className="h-[44px] px-2 rounded-full text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label="Aumentar zoom"
            onClick={() => zoomBy(ZOOM_STEP)}
            className="min-w-[44px] h-[44px] grid place-items-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <Plus className="w-4 h-4" />
          </button>
          <span className="h-6 w-px bg-neutral-200 dark:bg-neutral-700" aria-hidden />
          <button
            type="button"
            aria-label="Apresentar quadro em tela cheia"
            title="Apresentar — setas navegam os cards, Esc sai"
            onClick={enterPresent}
            disabled={!orderedElements.length}
            className="min-w-[44px] h-[44px] grid place-items-center rounded-full text-violet-600 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-900/40 disabled:opacity-40 disabled:hover:bg-transparent dark:disabled:hover:bg-transparent"
          >
            <Play className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ══ MODO APRESENTAR (overlay fullscreen) ══════════════════════ */}
      {presenting && presentElement && (
        <div
          className="fixed inset-0 z-[100] bg-neutral-950/95 flex flex-col items-center justify-center p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Modo Apresentar"
        >
          <button
            type="button"
            aria-label="Sair da apresentação"
            onClick={() => setPresenting(false)}
            className="absolute top-4 right-4 min-w-[44px] h-[44px] grid place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-3xl w-full rounded-2xl border border-white/10 bg-white dark:bg-neutral-900 shadow-2xl p-8"
            style={{ backgroundColor: presentElement.color || '#ffffff' }}
          >
            {presentElement.title && (
              <p className="text-xl font-black text-neutral-900 dark:text-white mb-3">
                {presentElement.title}
              </p>
            )}
            <p className="text-base text-neutral-700 dark:text-neutral-200 whitespace-pre-wrap leading-relaxed">
              {presentElement.content}
            </p>
          </div>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              aria-label="Card anterior"
              onClick={presentPrev}
              disabled={presentIndex === 0}
              className="min-w-[44px] h-[44px] grid place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-40"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm font-bold text-white/90 tabular-nums">
              {presentIndex + 1} / {orderedElements.length}
            </span>
            <button
              type="button"
              aria-label="Próximo card"
              onClick={presentNext}
              disabled={presentIndex === orderedElements.length - 1}
              className="min-w-[44px] h-[44px] grid place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-40"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <p className="mt-3 text-xs text-white/60">Setas ← → navegam · Esc sai</p>
        </div>
      )}

      {/* ══ ESTADO VAZIO ══════════════════════════════════════════════ */}
      {!elements.length && !presenting && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none p-6">
          <EmptyState
            icon={<Maximize2 className="w-8 h-8 text-violet-500" />}
            title="Quadro vazio"
            description="Aplique um template da galeria ou adicione cards para começar."
            className="pointer-events-auto max-w-sm bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-sm"
          />
        </div>
      )}
    </div>
  )
}
