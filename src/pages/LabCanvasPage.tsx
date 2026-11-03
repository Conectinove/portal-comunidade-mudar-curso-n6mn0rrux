// src/pages/LabCanvasPage.tsx
// Página da aba Canvas do CtLabs Studio (rota /typing-lab/canvas-artes).
// Permite importar imagem (upload local) ou embed do Canva, listar/reordenar camadas,
// mover/selecionar, undo/redo em memória, exportar PNG (canvas 2D) e PDF (jsPDF),
// com persistência do estado na coleção lab_canvas_states por usuário.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Download,
  FileDown,
  Globe,
  Image as ImageIcon,
  Layers,
  MoveDown,
  MoveUp,
  Plus,
  Redo2,
  Save,
  Trash2,
  Type,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Sparkles,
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
import {
  type CanvasElement,
  type CanvasState,
  EMPTY_CANVAS_STATE,
  getCanvasState,
  saveCanvasState,
} from '@/services/labCanvasState'

export default function LabCanvasPage() {
  const { user } = useAuth()
  const { isProfessor, isAdminMaster } = getUserPermissions(user)

  usePageMeta({
    title: 'Canva — Artes Avançadas · CtLabs · MudarCurso',
    description:
      'Estúdio de artes e certificados do Lab de Digitação. Composição de camadas, importação de imagens, embed do Canva, exportação PNG/PDF e persistência em nuvem.',
  })

  // Estado do Canvas
  const [state, setState] = useState<CanvasState>({ ...EMPTY_CANVAS_STATE, elements: [] })
  const [history, setHistory] = useState<CanvasState[]>([])
  const [future, setFuture] = useState<CanvasState[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [zoom, setZoom] = useState<number>(1)
  const [canvaEmbedUrl, setCanvaEmbedUrl] = useState<string>('')
  const [showEmbedInput, setShowEmbedInput] = useState<boolean>(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Carrega estado persistido no mount
  useEffect(() => {
    let active = true
    getCanvasState()
      .then(({ state: loaded }) => {
        if (!active) return
        setState(loaded)
        if (loaded.elements.length > 0) {
          setSelectedId(loaded.elements[0].id)
        }
      })
      .catch((err) => {
        console.warn('[LabCanvasPage] Erro ao carregar canvas:', err)
      })
    return () => {
      active = false
    }
  }, [])

  // Push para histórico (undo)
  const pushState = useCallback(
    (next: CanvasState) => {
      setHistory((prev) => [...prev.slice(-20), state])
      setFuture([])
      setState(next)
    },
    [state],
  )

  const handleUndo = useCallback(() => {
    if (history.length === 0) return
    const prev = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setFuture((f) => [state, ...f])
    setState(prev)
  }, [history, state])

  const handleRedo = useCallback(() => {
    if (future.length === 0) return
    const next = future[0]
    setFuture((f) => f.slice(1))
    setHistory((h) => [...h, state])
    setState(next)
  }, [future, state])

  // Salvar no backend / localStorage
  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await saveCanvasState(state)
      if (res.savedToBackend) {
        toast.success('Artes salvas com sucesso no seu perfil!')
      } else {
        toast.info(res.error || 'Artes salvas localmente neste dispositivo.')
      }
    } catch {
      toast.error('Não foi possível salvar o estado do canvas.')
    } finally {
      setSaving(false)
    }
  }

  // Upload de imagem local
  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const src = ev.target?.result as string
      if (!src) return
      const newEl: CanvasElement = {
        id: 'img_' + Date.now(),
        type: 'image',
        x: 40 + state.elements.length * 20,
        y: 40 + state.elements.length * 20,
        w: 240,
        h: 160,
        src,
      }
      pushState({
        ...state,
        elements: [...state.elements, newEl],
      })
      setSelectedId(newEl.id)
      toast.success('Imagem adicionada ao canvas!')
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  // Adicionar texto
  const handleAddText = () => {
    const newEl: CanvasElement = {
      id: 'text_' + Date.now(),
      type: 'text',
      x: 60,
      y: 80,
      w: 280,
      h: 50,
      text: 'Texto de Exemplo',
      fontSize: 22,
      fill: '#1e293b',
    }
    pushState({
      ...state,
      elements: [...state.elements, newEl],
    })
    setSelectedId(newEl.id)
    toast.success('Texto adicionado!')
  }

  // Adicionar retângulo/fundo
  const handleAddRect = () => {
    const newEl: CanvasElement = {
      id: 'rect_' + Date.now(),
      type: 'rect',
      x: 50,
      y: 50,
      w: 200,
      h: 120,
      fill: '#8b5cf6',
    }
    pushState({
      ...state,
      elements: [...state.elements, newEl],
    })
    setSelectedId(newEl.id)
    toast.success('Forma geométrica adicionada!')
  }

  // Remover camada selecionada
  const handleDeleteSelected = () => {
    if (!selectedId) return
    pushState({
      ...state,
      elements: state.elements.filter((el) => el.id !== selectedId),
    })
    setSelectedId(null)
    toast.info('Camada removida.')
  }

  // Mover camada para cima/baixo na ordem z
  const handleMoveLayer = (id: string, direction: 'up' | 'down') => {
    const idx = state.elements.findIndex((el) => el.id === id)
    if (idx < 0) return
    const targetIdx = direction === 'up' ? idx + 1 : idx - 1
    if (targetIdx < 0 || targetIdx >= state.elements.length) return
    const nextElements = [...state.elements]
    const [item] = nextElements.splice(idx, 1)
    nextElements.splice(targetIdx, 0, item)
    pushState({ ...state, elements: nextElements })
  }

  // Atualizar propriedades do elemento selecionado
  const updateSelected = (patch: Partial<CanvasElement>) => {
    if (!selectedId) return
    const nextElements = state.elements.map((el) =>
      el.id === selectedId ? { ...el, ...patch } : el,
    )
    pushState({ ...state, elements: nextElements })
  }

  const selectedEl = state.elements.find((el) => el.id === selectedId)

  // Renderização no HTML Canvas 2D
  const renderCanvasToContext = useCallback(
    async (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      ctx.fillStyle = state.background || '#ffffff'
      ctx.fillRect(0, 0, width, height)

      // Grade sutil
      ctx.strokeStyle = '#f1f5f9'
      ctx.lineWidth = 1
      const gridSize = 20
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
        ctx.stroke()
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
        ctx.stroke()
      }

      for (const el of state.elements) {
        if (el.type === 'rect') {
          ctx.fillStyle = el.fill || '#8b5cf6'
          ctx.fillRect(el.x, el.y, el.w, el.h)
        } else if (el.type === 'text') {
          ctx.fillStyle = el.fill || '#0f172a'
          ctx.font = `${el.fontSize || 20}px sans-serif`
          ctx.textBaseline = 'top'
          ctx.fillText(el.text || '', el.x, el.y)
        } else if (el.type === 'image' && el.src) {
          await new Promise<void>((resolve) => {
            const img = new Image()
            img.crossOrigin = 'anonymous'
            img.onload = () => {
              ctx.drawImage(img, el.x, el.y, el.w, el.h)
              resolve()
            }
            img.onerror = () => resolve()
            img.src = el.src!
          })
        }
      }
    },
    [state],
  )

  // Redesenha sempre que os elementos mudarem
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    renderCanvasToContext(ctx, canvas.width, canvas.height)
  }, [state, renderCanvasToContext])

  // Exportar PNG
  const handleExportPng = async () => {
    const off = document.createElement('canvas')
    off.width = 800
    off.height = 500
    const ctx = off.getContext('2d')
    if (!ctx) return
    await renderCanvasToContext(ctx, 800, 500)
    const url = off.toDataURL('image/png')
    const link = document.createElement('a')
    link.download = `arte-lab-${Date.now()}.png`
    link.href = url
    link.click()
    toast.success('Imagem PNG exportada!')
  }

  // Exportar PDF
  const handleExportPdf = async () => {
    const off = document.createElement('canvas')
    off.width = 1200
    off.height = 750
    const ctx = off.getContext('2d')
    if (!ctx) return
    await renderCanvasToContext(ctx, 1200, 750)
    const imgData = off.toDataURL('image/jpeg', 0.95)

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    })
    // A4 paisagem = 297mm x 210mm
    doc.addImage(imgData, 'JPEG', 10, 10, 277, 190)
    doc.save(`arte-lab-${Date.now()}.pdf`)
    toast.success('Documento PDF exportado!')
  }

  return (
    <div className="min-h-screen bg-neutral-50/60 dark:bg-neutral-950/40 flex flex-col">
      {/* Topo / Breadcrumb */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/typing-lab"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:text-violet-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Lab</span>
          </Link>
          <span className="text-neutral-300">/</span>
          <span className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-violet-600" />
            <span>Canva — Artes Avançadas</span>
          </span>
          <Badge className="bg-gradient-to-r from-violet-600 to-pink-500 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wide">
            CtLabs Studio
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="h-8 w-8 p-0"
            title="Desfazer (Undo)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRedo}
            disabled={future.length === 0}
            className="h-8 w-8 p-0"
            title="Refazer (Redo)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportPng}
            className="text-xs h-8 rounded-xl gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar PNG</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            className="text-xs h-8 rounded-xl gap-1.5"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>PDF</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-8 rounded-xl gap-1.5 shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Salvando...' : 'Salvar Artes'}</span>
          </Button>
        </div>
      </header>

      {/* Layout com Sidebar e Área Central */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <LabSidebar isProfessor={isProfessor} isAdminMaster={isAdminMaster} />

        <main
          ref={containerRef}
          className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4 max-w-7xl mx-auto w-full"
        >
          {/* Barra de Ferramentas do Canvas */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 shadow-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 text-xs font-bold gap-1.5 rounded-xl border-violet-200 text-violet-700 bg-violet-50/60 hover:bg-violet-100"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importar Imagem</span>
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadImage}
              />

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddText}
                className="h-8 text-xs font-bold gap-1.5 rounded-xl"
              >
                <Type className="w-3.5 h-3.5" />
                <span>Texto</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddRect}
                className="h-8 text-xs font-bold gap-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Forma</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowEmbedInput((v) => !v)}
                className="h-8 text-xs font-bold gap-1.5 rounded-xl"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Embed Canva</span>
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 rounded-xl border border-neutral-200 dark:border-neutral-800 px-2 py-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(1))))}
                  className="p-1 hover:text-violet-600 text-neutral-500"
                  title="Diminuir Zoom"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono font-bold w-12 text-center text-neutral-700 dark:text-neutral-300">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(1))))}
                  className="p-1 hover:text-violet-600 text-neutral-500"
                  title="Aumentar Zoom"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 hover:text-neutral-900"
                title="Expandir Área"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Campo opcional de embed do Canva */}
          {showEmbedInput && (
            <div className="rounded-2xl border border-violet-200 bg-violet-50/60 dark:bg-neutral-900 p-3 flex flex-wrap items-center gap-2">
              <Globe className="w-4 h-4 text-violet-600" />
              <Input
                type="url"
                placeholder="Cole o link de visualização ou embed do Canva (https://www.canva.com/design/...)"
                value={canvaEmbedUrl}
                onChange={(e) => setCanvaEmbedUrl(e.target.value)}
                className="flex-1 h-8 text-xs bg-white dark:bg-neutral-800 rounded-xl"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (canvaEmbedUrl) toast.success('Link do Canva vinculado ao seu projeto!')
                }}
                className="h-8 text-xs font-bold rounded-xl bg-violet-600 hover:bg-violet-700 text-white"
              >
                Vincular
              </Button>
            </div>
          )}

          {/* Painel Principal: Canvas + Painel Lateral de Camadas */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {/* Coluna 1 a 3: Prancheta / Canvas */}
            <div className="lg:col-span-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xs flex flex-col items-center justify-center min-h-[460px] overflow-auto">
              <div
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.15s ease',
                }}
                className="relative rounded-xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 shadow-md bg-white overflow-hidden"
              >
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={500}
                  className="block cursor-crosshair bg-white"
                />

                {/* Overlays interativos para seleção/movimentação */}
                {state.elements.map((el) => {
                  const isSelected = el.id === selectedId
                  return (
                    <div
                      key={el.id}
                      onClick={() => setSelectedId(el.id)}
                      style={{
                        position: 'absolute',
                        left: el.x,
                        top: el.y,
                        width: el.w,
                        height: el.h,
                      }}
                      className={`cursor-move select-none transition-shadow ${
                        isSelected
                          ? 'ring-2 ring-violet-500 ring-offset-1 bg-violet-500/10'
                          : 'hover:ring-1 hover:ring-neutral-400'
                      }`}
                      title={`${el.type} (${Math.round(el.x)}, ${Math.round(el.y)})`}
                    />
                  )
                })}
              </div>

              {/* Se houver URL do Canva vinculada, exibe iframe de referência abaixo */}
              {canvaEmbedUrl && (
                <div className="mt-4 w-full rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 bg-neutral-50 dark:bg-neutral-900">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                      Referência Canva embutida
                    </span>
                    <a
                      href={canvaEmbedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-violet-600 hover:underline font-bold"
                    >
                      Abrir no Canva ↗
                    </a>
                  </div>
                  <iframe
                    src={canvaEmbedUrl}
                    title="Canva Embed"
                    className="w-full h-64 rounded-lg border border-neutral-200"
                    loading="lazy"
                    allowFullScreen
                  />
                </div>
              )}
            </div>

            {/* Coluna 4: Camadas & Propriedades */}
            <div className="space-y-4">
              {/* Lista de Camadas */}
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-violet-600" />
                    <span>Camadas ({state.elements.length})</span>
                  </h3>
                  {selectedId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleDeleteSelected}
                      className="h-7 px-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 text-xs gap-1"
                      title="Excluir camada selecionada"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Excluir</span>
                    </Button>
                  )}
                </div>

                {state.elements.length === 0 ? (
                  <p className="text-xs text-neutral-400 italic py-4 text-center">
                    Nenhuma camada criada. Importe uma imagem ou adicione texto.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {state.elements.map((el, i) => {
                      const isSelected = el.id === selectedId
                      return (
                        <div
                          key={el.id}
                          onClick={() => setSelectedId(el.id)}
                          className={`flex items-center justify-between p-2 rounded-xl text-xs font-medium cursor-pointer border transition ${
                            isSelected
                              ? 'border-violet-300 bg-violet-50 text-violet-900 dark:bg-violet-950/40 dark:text-violet-200'
                              : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            {el.type === 'image' && (
                              <ImageIcon className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            )}
                            {el.type === 'text' && (
                              <Type className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            )}
                            {el.type === 'rect' && (
                              <Layers className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                            )}
                            <span className="truncate">
                              {el.type === 'text' ? el.text || 'Texto' : `${el.type} #${i + 1}`}
                            </span>
                          </div>

                          <div
                            className="flex items-center gap-1 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => handleMoveLayer(el.id, 'down')}
                              disabled={i === 0}
                              className="p-1 text-neutral-400 hover:text-neutral-700 disabled:opacity-20"
                              title="Recuar camada"
                            >
                              <MoveDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveLayer(el.id, 'up')}
                              disabled={i === state.elements.length - 1}
                              className="p-1 text-neutral-400 hover:text-neutral-700 disabled:opacity-20"
                              title="Avançar camada"
                            >
                              <MoveUp className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Propriedades do Elemento Selecionado */}
              {selectedEl && (
                <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xs space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Propriedades: {selectedEl.type}
                  </h4>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase">
                        Pos X
                      </label>
                      <Input
                        type="number"
                        value={selectedEl.x}
                        onChange={(e) => updateSelected({ x: Number(e.target.value) || 0 })}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase">
                        Pos Y
                      </label>
                      <Input
                        type="number"
                        value={selectedEl.y}
                        onChange={(e) => updateSelected({ y: Number(e.target.value) || 0 })}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase">
                        Largura
                      </label>
                      <Input
                        type="number"
                        value={selectedEl.w}
                        onChange={(e) => updateSelected({ w: Number(e.target.value) || 10 })}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase">
                        Altura
                      </label>
                      <Input
                        type="number"
                        value={selectedEl.h}
                        onChange={(e) => updateSelected({ h: Number(e.target.value) || 10 })}
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>

                  {selectedEl.type === 'text' && (
                    <div className="space-y-2">
                      <div>
                        <label className="text-[10px] font-bold text-neutral-400 uppercase">
                          Conteúdo
                        </label>
                        <Input
                          type="text"
                          value={selectedEl.text || ''}
                          onChange={(e) => updateSelected({ text: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-neutral-400 uppercase">
                            Tamanho
                          </label>
                          <Input
                            type="number"
                            value={selectedEl.fontSize || 20}
                            onChange={(e) =>
                              updateSelected({ fontSize: Number(e.target.value) || 12 })
                            }
                            className="h-7 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-neutral-400 uppercase">
                            Cor
                          </label>
                          <Input
                            type="color"
                            value={selectedEl.fill || '#1e293b'}
                            onChange={(e) => updateSelected({ fill: e.target.value })}
                            className="h-7 p-1 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedEl.type === 'rect' && (
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase">
                        Cor do Fundo
                      </label>
                      <Input
                        type="color"
                        value={selectedEl.fill || '#8b5cf6'}
                        onChange={(e) => updateSelected({ fill: e.target.value })}
                        className="h-7 p-1 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
