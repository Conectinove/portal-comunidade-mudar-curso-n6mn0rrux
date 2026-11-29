// src/pages/LabCanvasPage.tsx
// Studio de Artes (rota /typing-lab/canvas-artes) — CtLabs Studio.
// Grade de formatos, biblioteca de templates, inspetor de propriedades,
// agente de IA (hook lab_canvas_ai.js), autosave em lab_canvas_states e export SVG/PNG/PDF.
// O canvas é um <svg> real: o render desenha exatamente as propriedades que o inspetor edita.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Circle,
  Download,
  FileDown,
  Frame,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minus,
  Redo2,
  Save,
  Shapes,
  Sparkles,
  Square,
  Star,
  Type,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { jsPDF } from 'jspdf'
import { LabSidebar } from '@/components/typing/LabSidebar'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { EmptyState } from '@/components/design/PortalPrimitives'
import LabCanvasFormatGrid from '@/services/labCanvasFormatsGrid'
import LabCanvasTemplatesModal from '@/services/labCanvasTemplatesModal'
import LabCanvasInspector from '@/services/labCanvasInspector'
import CanvasAiPanel from '@/services/labCanvasAiPanel'
import { createElement, exportCanvasSvg, renderElementSvg } from '@/services/labCanvasElements'
import type { CanvasElement, CanvasState } from '@/services/labCanvasState'
import { EMPTY_CANVAS_STATE, getCanvasState, saveCanvasState } from '@/services/labCanvasState'
import {
  InfiniteBoard,
  type BoardConnector,
  type BoardElement,
} from '@/components/typing/editor/board/InfiniteBoard'
import { BoardTemplateGallery } from '@/components/typing/editor/board/BoardTemplateGallery'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type InspectorTab = 'properties' | 'layers' | 'brand'
type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export default function LabCanvasPage() {
  const { user } = useAuth()
  const { isProfessor, isAdminMaster } = getUserPermissions(user)

  usePageMeta({
    title: 'Studio de Artes · CtLabs · MudarCurso',
    description:
      'Estúdio de criação visual do Lab: formatos profissionais, templates, edição avançada de camadas, agente de IA e exportação em SVG/PNG/PDF.',
  })

  const [state, setState] = useState<CanvasState>({ ...EMPTY_CANVAS_STATE, elements: [] })
  const [history, setHistory] = useState<CanvasState[]>([])
  const [future, setFuture] = useState<CanvasState[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [autosave, setAutosave] = useState<AutosaveStatus>('idle')
  const [zoom, setZoom] = useState(1)
  const [showFormats, setShowFormats] = useState(true)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('properties')
  // ── Quadro profissional (não interfere no motor SVG/IA/autosave) ──
  const [boardOpen, setBoardOpen] = useState(false)
  const [boardGalleryOpen, setBoardGalleryOpen] = useState(false)
  const [boardElements, setBoardElements] = useState<BoardElement[]>([])
  const [boardConnectors, setBoardConnectors] = useState<BoardConnector[]>([])

  const svgWrapRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const dragRef = useRef<{
    id: string
    startX: number
    startY: number
    elX: number
    elY: number
  } | null>(null)
  const skipAutosaveRef = useRef(true)
  const lastSavedJsonRef = useRef('')

  // ---- Carregamento inicial ----
  useEffect(() => {
    let active = true
    getCanvasState()
      .then(({ state: loaded }) => {
        if (!active) return
        setState(loaded)
        if (loaded.elements.length > 0) setShowFormats(false)
      })
      .catch(() => toast.error('Não foi possível carregar seu design salvo.'))
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  // ---- Autosave (debounce) ----
  const persist = useCallback(async (toSave: CanvasState) => {
    const json = JSON.stringify(toSave)
    if (json === lastSavedJsonRef.current) return
    lastSavedJsonRef.current = json
    setAutosave('saving')
    try {
      const res = await saveCanvasState(toSave)
      setAutosave(res.savedToBackend ? 'saved' : 'error')
      if (!res.savedToBackend && res.error) {
        toast.error(`Autosave falhou: ${res.error}`)
      }
    } catch {
      setAutosave('error')
    }
  }, [])

  useEffect(() => {
    if (loading || skipAutosaveRef.current) {
      skipAutosaveRef.current = false
      return
    }
    setAutosave('saving')
    const t = setTimeout(() => {
      void persist(state)
    }, 1200)
    return () => clearTimeout(t)
  }, [state, loading, persist])

  // ---- Histórico ----
  const pushState = useCallback(
    (next: CanvasState) => {
      setHistory((prev) => [...prev.slice(-30), state])
      setFuture([])
      setState(next)
    },
    [state],
  )

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h
      const prev = h[h.length - 1]
      setFuture((f) => [state, ...f].slice(0, 30))
      setState(prev)
      return h.slice(0, -1)
    })
  }, [state])

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f
      const next = f[0]
      setHistory((h) => [...h, state].slice(-30))
      setState(next)
      return f.slice(1)
    })
  }, [state])

  // ---- Mutadores ----
  const addElement = useCallback(
    (type: CanvasElement['type']) => {
      const el = createElement(type, {
        x: Math.max(16, Math.round(state.width / 2 - 110)),
        y: Math.max(16, Math.round(state.height / 2 - 40)),
      })
      pushState({ ...state, elements: [...state.elements, el] })
      setSelectedId(el.id)
    },
    [pushState, state],
  )

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const src = ev.target?.result as string
      if (!src) return
      const el = createElement('image', { src, x: 40, y: 40, w: 320, h: 220 })
      pushState({ ...state, elements: [...state.elements, el] })
      setSelectedId(el.id)
      toast.success('Imagem adicionada ao canvas!')
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const updateSelected = useCallback(
    (patch: Partial<CanvasElement>) => {
      if (!selectedId) return
      setState((s) => ({
        ...s,
        elements: s.elements.map((el) => (el.id === selectedId ? { ...el, ...patch } : el)),
      }))
    },
    [selectedId],
  )

  const deleteSelected = useCallback(() => {
    if (!selectedId) return
    pushState({ ...state, elements: state.elements.filter((el) => el.id !== selectedId) })
    setSelectedId(null)
  }, [pushState, selectedId, state])

  const duplicateSelected = useCallback(() => {
    const el = state.elements.find((e2) => e2.id === selectedId)
    if (!el) return
    const copy = createElement(el.type, { ...el, x: el.x + 24, y: el.y + 24 })
    pushState({ ...state, elements: [...state.elements, copy] })
    setSelectedId(copy.id)
  }, [pushState, selectedId, state])

  const changeLayer = useCallback(
    (dir: 'front' | 'back' | 'up' | 'down') => {
      if (!selectedId) return
      const idx = state.elements.findIndex((el) => el.id === selectedId)
      if (idx < 0) return
      const next = [...state.elements]
      const [item] = next.splice(idx, 1)
      if (dir === 'front') next.push(item)
      else if (dir === 'back') next.unshift(item)
      else next.splice(dir === 'up' ? idx + 1 : idx - 1, 0, item)
      pushState({ ...state, elements: next })
    },
    [pushState, selectedId, state],
  )

  const selectedEl = useMemo(
    () => state.elements.find((el) => el.id === selectedId) || null,
    [state.elements, selectedId],
  )

  // ---- Formatos e templates ----
  const applyFormat = (format: { id: string; label: string; width: number; height: number }) => {
    pushState({
      ...state,
      width: format.width,
      height: format.height,
      name: format.label,
      background: '#F8FAFC',
      background_image: undefined,
    })
    setZoom(format.width > 1400 ? 0.5 : format.width > 1000 ? 0.7 : 1)
    toast.success(`Formato ${format.label} aplicado — ${format.width}×${format.height}px`)
  }

  const applyTemplate = (tpl: {
    name: string
    width: number
    height: number
    background: string
    elements: CanvasElement[]
  }) => {
    const elements = tpl.elements.map((el) => ({
      ...el,
      id: `el_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    }))
    pushState({
      ...state,
      width: tpl.width,
      height: tpl.height,
      background: tpl.background || '#F8FAFC',
      name: tpl.name,
      elements,
    })
    setSelectedId(elements[0]?.id || null)
    setShowFormats(false)
    toast.success(`Template "${tpl.name}" aplicado ao canvas!`)
  }

  // ---- IA ----
  const applyAiFull = useCallback(
    (elements: CanvasElement[], background?: string | null) => {
      const withIds = elements.map((el) => ({
        ...el,
        id: `el_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      }))
      pushState({
        ...state,
        elements: withIds,
        background: background || state.background,
      })
      setSelectedId(withIds[0]?.id || null)
      setAiOpen(false)
      toast.success('Design gerado pela IA e aplicado ao canvas!')
    },
    [pushState, state],
  )

  const applyAiUpdate = useCallback(
    (element: CanvasElement) => {
      pushState({
        ...state,
        elements: state.elements.map((el) => (el.id === element.id ? element : el)),
      })
      toast.success('Elemento refinado pela IA!')
    },
    [pushState, state],
  )

  // ---- Drag / seleção no SVG ----
  const onElementPointerDown = (e: React.PointerEvent, el: CanvasElement) => {
    e.stopPropagation()
    setSelectedId(el.id)
    const wrap = svgWrapRef.current
    if (!wrap) return
    const rect = wrap.getBoundingClientRect()
    const scale = (rect.width / Math.max(1, state.width)) * zoom
    dragRef.current = {
      id: el.id,
      startX: (e.clientX - rect.left) / scale,
      startY: (e.clientY - rect.top) / scale,
      elX: el.x,
      elY: el.y,
    }
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }

  const onCanvasPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    const wrap = svgWrapRef.current
    if (!d || !wrap) return
    const rect = wrap.getBoundingClientRect()
    const scale = (rect.width / Math.max(1, state.width)) * zoom
    const nx = (e.clientX - rect.left) / scale
    const ny = (e.clientY - rect.top) / scale
    const dx = nx - d.startX
    const dy = ny - d.startY
    setState((s) => ({
      ...s,
      elements: s.elements.map((el) =>
        el.id === d.id
          ? {
              ...el,
              x: Math.round(Math.min(Math.max(0, d.elX + dx), Math.max(0, s.width - el.w))),
              y: Math.round(Math.min(Math.max(0, d.elY + dy), Math.max(0, s.height - el.h))),
            }
          : el,
      ),
    }))
  }

  const onCanvasPointerUp = () => {
    dragRef.current = null
  }

  // ---- Exportações ----
  const handleExportSvg = () => {
    exportCanvasSvg(state, (state.name || 'arte-lab').replace(/\s+/g, '-').toLowerCase())
    toast.success('Arquivo SVG exportado!')
  }

  const rasterize = async (targetW: number): Promise<string> => {
    const svgHost = svgWrapRef.current?.querySelector('svg')
    if (!svgHost) throw new Error('Canvas não encontrado')
    const clone = svgHost.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    const ratio = state.height / Math.max(1, state.width)
    const targetH = Math.round(targetW * ratio)
    clone.setAttribute('width', String(targetW))
    clone.setAttribute('height', String(targetH))
    const xml = new XMLSerializer().serializeToString(clone)
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)
    try {
      const img = new Image()
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('Falha ao rasterizar o design.'))
        img.src = url
      })
      const off = document.createElement('canvas')
      off.width = targetW
      off.height = targetH
      const ctx = off.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D indisponível')
      ctx.fillStyle = state.background || '#FFFFFF'
      ctx.fillRect(0, 0, targetW, targetH)
      ctx.drawImage(img, 0, 0, targetW, targetH)
      return off.toDataURL('image/png')
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  const handleExportPng = async () => {
    try {
      const dataUrl = await rasterize(state.width)
      const link = document.createElement('a')
      link.download = `${(state.name || 'arte-lab').replace(/\s+/g, '-').toLowerCase()}.png`
      link.href = dataUrl
      link.click()
      toast.success('Imagem PNG exportada!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao exportar PNG.')
    }
  }

  const handleExportPdf = async () => {
    try {
      const dataUrl = await rasterize(1600)
      const doc = new jsPDF({
        orientation: state.width >= state.height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
      })
      const pageW = doc.internal.pageSize.getWidth() - 20
      const pageH = doc.internal.pageSize.getHeight() - 20
      const ratio = state.height / Math.max(1, state.width)
      let w = pageW
      let h = w * ratio
      if (h > pageH) {
        h = pageH
        w = h / ratio
      }
      doc.addImage(dataUrl, 'PNG', 10, 10, w, h)
      doc.save(`${(state.name || 'arte-lab').replace(/\s+/g, '-').toLowerCase()}.pdf`)
      toast.success('Documento PDF exportado!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao exportar PDF.')
    }
  }

  const handleManualSave = async () => {
    setSaving(true)
    try {
      const res = await saveCanvasState(state)
      lastSavedJsonRef.current = JSON.stringify(state)
      setAutosave(res.savedToBackend ? 'saved' : 'idle')
      if (res.savedToBackend) toast.success('Design salvo com sucesso no seu perfil!')
      else toast.info(res.error || 'Design salvo localmente neste dispositivo.')
    } catch {
      toast.error('Não foi possível salvar o design.')
    } finally {
      setSaving(false)
    }
  }

  const autosaveLabel =
    autosave === 'saving'
      ? 'Salvando…'
      : autosave === 'saved'
        ? 'Design salvo automaticamente'
        : autosave === 'error'
          ? 'Autosave com falha — use Salvar'
          : ''

  const emptyCanvas = state.elements.length === 0

  return (
    <div className="flex min-h-dvh flex-col bg-neutral-50/60 dark:bg-neutral-950/40">
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-white/90 px-4 py-2.5 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/90">
        <div className="flex items-center gap-3">
          <Link
            to="/typing-lab"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 transition hover:text-violet-600 dark:text-neutral-400"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Voltar ao Lab</span>
          </Link>
          <span className="text-neutral-300" aria-hidden>
            /
          </span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-white">
            <Layers className="h-3.5 w-3.5 text-violet-600" aria-hidden />
            <span>{state.name || 'Studio de Artes'}</span>
          </span>
          <Badge className="rounded-full bg-gradient-to-r from-violet-600 to-pink-500 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
            CtLabs Studio
          </Badge>
          {autosaveLabel && (
            <span className="text-[11px] font-semibold text-muted-foreground" aria-live="polite">
              {autosave === 'saving' ? '⏳ ' : autosave === 'saved' ? '✓ ' : '⚠ '}
              {autosaveLabel}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUndo}
            disabled={history.length === 0}
            aria-label="Desfazer"
            className="h-9 w-9 p-0"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRedo}
            disabled={future.length === 0}
            aria-label="Refazer"
            className="h-9 w-9 p-0"
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTemplatesOpen(true)}
            className="h-9 gap-1.5 rounded-xl text-xs font-bold"
          >
            <Shapes className="h-3.5 w-3.5" aria-hidden /> Templates
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setBoardOpen(true)}
            className="h-9 gap-1.5 rounded-xl border-amber-200 text-xs font-bold text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden /> Quadro
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setBoardGalleryOpen(true)}
            className="h-9 gap-1.5 rounded-xl border-teal-200 text-xs font-bold text-teal-700 hover:bg-teal-50 dark:border-teal-800 dark:bg-teal-950/30 dark:text-teal-300"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden /> Modelos do quadro
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAiOpen((v) => !v)}
            className="h-9 gap-1.5 rounded-xl border-violet-200 bg-violet-50/60 text-xs font-bold text-violet-700 hover:bg-violet-100"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> IA
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportSvg}
            className="h-9 gap-1.5 rounded-xl text-xs font-bold"
          >
            <Download className="h-3.5 w-3.5" aria-hidden /> Exportar SVG
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportPng}
            className="h-9 gap-1.5 rounded-xl text-xs font-bold"
          >
            <Download className="h-3.5 w-3.5" aria-hidden /> PNG
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            className="h-9 gap-1.5 rounded-xl text-xs font-bold"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden /> PDF
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleManualSave}
            disabled={saving}
            className="h-9 gap-1.5 rounded-xl bg-violet-600 text-xs font-bold text-white shadow-xs hover:bg-violet-700"
          >
            <Save className="h-3.5 w-3.5" aria-hidden />
            <span>{saving ? 'Salvando…' : 'Salvar'}</span>
          </Button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <LabSidebar isProfessor={isProfessor} isAdminMaster={isAdminMaster} />

        <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-6">
          {showFormats && (
            <LabCanvasFormatGrid
              onPick={(f) => {
                applyFormat(f)
                setShowFormats(false)
              }}
            />
          )}
          {!showFormats && (
            <div className="flex items-center justify-between rounded-2xl border bg-card p-3">
              <p className="text-sm font-semibold text-foreground">
                {state.width}×{state.height}px · {state.elements.length} elemento(s)
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowFormats(true)}
                className="min-h-11 rounded-xl text-xs font-bold"
              >
                <Shapes className="h-4 w-4" aria-hidden /> Trocar formato
              </Button>
            </div>
          )}

          {loading ? (
            <div
              className="grid min-h-[420px] animate-pulse place-items-center rounded-2xl border bg-muted/40"
              role="status"
              aria-label="Carregando canvas"
            >
              <p className="text-sm font-semibold text-muted-foreground">Carregando seu design…</p>
            </div>
          ) : (
            <div className="relative flex flex-1 gap-4">
              {/* Área do canvas */}
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                {/* Barra de ferramentas */}
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-9 gap-1.5 rounded-xl text-xs font-bold"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden /> Imagem
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadImage}
                    aria-hidden
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addElement('text')}
                    className="min-h-9 gap-1.5 rounded-xl text-xs font-bold"
                  >
                    <Type className="h-3.5 w-3.5" aria-hidden /> Texto
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addElement('rect')}
                    aria-label="Adicionar retângulo"
                    className="min-h-9 w-9 p-0"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addElement('circle')}
                    aria-label="Adicionar círculo"
                    className="min-h-9 w-9 p-0"
                  >
                    <Circle className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addElement('star')}
                    aria-label="Adicionar estrela"
                    className="min-h-9 w-9 p-0"
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addElement('line')}
                    aria-label="Adicionar linha"
                    className="min-h-9 w-9 p-0"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addElement('frame')}
                    aria-label="Adicionar frame"
                    className="min-h-9 w-9 p-0"
                  >
                    <Frame className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <div className="ml-auto flex items-center gap-1 rounded-xl border px-2 py-0.5">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.1).toFixed(2))))}
                      aria-label="Diminuir zoom"
                      className="grid h-11 w-11 place-items-center text-neutral-500 hover:text-violet-600"
                    >
                      <ZoomOut className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <span className="w-12 text-center font-mono text-xs font-bold text-neutral-700 dark:text-neutral-300">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
                      aria-label="Aumentar zoom"
                      className="grid h-11 w-11 place-items-center text-neutral-500 hover:text-violet-600"
                    >
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                </div>

                {/* Prancheta SVG */}
                <div className="flex-1 overflow-auto rounded-2xl border bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#ffffff_0%_50%)] bg-[length:20px_20px] p-6">
                  <div
                    ref={svgWrapRef}
                    className="mx-auto w-fit rounded-xl border-2 border-dashed border-neutral-300 bg-white shadow-md"
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
                    onPointerMove={onCanvasPointerMove}
                    onPointerUp={onCanvasPointerUp}
                    onPointerLeave={onCanvasPointerUp}
                    onPointerDown={() => setSelectedId(null)}
                  >
                    <svg
                      width={state.width}
                      height={state.height}
                      viewBox={`0 0 ${state.width} ${state.height}`}
                      role="img"
                      aria-label={`Canvas ${state.width}×${state.height} com ${state.elements.length} elementos`}
                      style={{ display: 'block', touchAction: 'none' }}
                    >
                      {state.background_image ? (
                        <image
                          href={state.background_image}
                          x={0}
                          y={0}
                          width={state.width}
                          height={state.height}
                          preserveAspectRatio="xMidYMid slice"
                        />
                      ) : null}
                      {state.elements.map((el) =>
                        el.visible === false ? null : (
                          <g
                            key={el.id}
                            onPointerDown={(e) => onElementPointerDown(e, el)}
                            style={{ cursor: 'move' }}
                          >
                            {renderElementSvg(el, el.id)}
                          </g>
                        ),
                      )}
                      {selectedEl && (
                        <rect
                          x={selectedEl.x - 3}
                          y={selectedEl.y - 3}
                          width={selectedEl.w + 6}
                          height={selectedEl.h + 6}
                          fill="none"
                          stroke="#7C3AED"
                          strokeWidth={2}
                          strokeDasharray="6 4"
                          pointerEvents="none"
                        />
                      )}
                    </svg>
                  </div>

                  {emptyCanvas && (
                    <div className="mx-auto mt-6 max-w-md">
                      <EmptyState
                        icon={<Shapes className="h-8 w-8 text-violet-500" aria-hidden />}
                        title="Canvas vazio"
                        description="Escolha um formato, aplique um template, gere com IA ou adicione elementos na barra acima."
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Inspetor */}
              <LabCanvasInspector
                state={state}
                selected={selectedEl}
                onChange={updateSelected}
                onDuplicate={duplicateSelected}
                onDelete={deleteSelected}
                onLayer={changeLayer}
                onBackgroundChange={(color) => setState((s) => ({ ...s, background: color }))}
                onBackgroundImage={(dataUrl) =>
                  setState((s) => ({ ...s, background_image: dataUrl || undefined }))
                }
                onNameChange={(id, name) =>
                  setState((s) => ({
                    ...s,
                    elements: s.elements.map((el) => (el.id === id ? { ...el, name } : el)),
                  }))
                }
                onToggleVisible={(id) =>
                  setState((s) => ({
                    ...s,
                    elements: s.elements.map((el) =>
                      el.id === id ? { ...el, visible: el.visible === false } : el,
                    ),
                  }))
                }
                onSelect={setSelectedId}
                tab={inspectorTab}
                onTabChange={setInspectorTab}
              />
            </div>
          )}
        </main>
      </div>

      {aiOpen && !loading && (
        <CanvasAiPanel
          state={state}
          selected={selectedEl}
          onApplyFull={applyAiFull}
          onApplyUpdate={applyAiUpdate}
          onClose={() => setAiOpen(false)}
        />
      )}

      <LabCanvasTemplatesModal
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        onApply={applyTemplate}
      />

      {/* ══ Quadro infinito em tela cheia (motor SVG/IA/autosave intactos) ══ */}
      <Dialog open={boardOpen} onOpenChange={setBoardOpen}>
        <DialogContent className="h-[88dvh] max-w-[1200px] overflow-hidden p-0 sm:max-w-[1200px]">
          <DialogHeader className="sr-only">
            <DialogTitle>Quadro infinito</DialogTitle>
            <DialogDescription>
              Cards arrastáveis, conectores, zoom com Ctrl+roda e modo Apresentar (Esc sai).
            </DialogDescription>
          </DialogHeader>
          <div className="relative h-[calc(88dvh-3rem)]">
            <InfiniteBoard
              elements={boardElements}
              connectors={boardConnectors}
              onChangeElements={setBoardElements}
              className="h-full w-full"
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* ══ Galeria de templates do quadro (mapas mentais + board templates) ══ */}
      <BoardTemplateGallery
        open={boardGalleryOpen}
        onOpenChange={setBoardGalleryOpen}
        onApply={(elements, connectors, title) => {
          setBoardElements(elements)
          setBoardConnectors(connectors)
          setBoardOpen(true)
          toast.success(`Modelo "${title}" aplicado ao quadro!`)
        }}
        currentElements={boardElements}
      />
    </div>
  )
}
