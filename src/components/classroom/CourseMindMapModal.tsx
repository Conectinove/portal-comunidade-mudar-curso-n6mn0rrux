import React, { useState, useEffect, useRef } from 'react'
import {
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Loader2,
  RefreshCw,
  Save,
  Check,
  BookOpen,
  RotateCcw,
  Move,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  generateCourseMindMap,
  saveCourseMindMap,
  getCourseMindMap,
  CourseMindMapData,
  MindMapConceptNode,
  MindMapNodeDetail,
  MindMapCentralNode,
} from '@/services/community'
import { useToast } from '@/hooks/use-toast'

interface CourseMindMapModalProps {
  isOpen: boolean
  onClose: () => void
  courseSlug: string
  courseTitle: string
  onSelectModule?: (moduleId: string) => void
}

export function CourseMindMapModal({
  isOpen,
  onClose,
  courseSlug,
  courseTitle,
  onSelectModule,
}: CourseMindMapModalProps) {
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [mindmapData, setMindmapData] = useState<CourseMindMapData | null>(null)
  const [expandedConceptIds, setExpandedConceptIds] = useState<Record<string, boolean>>({})
  const [selectedNode, setSelectedNode] = useState<{
    id: string
    title: string
    type: 'central' | 'concept' | 'detail'
    summary: string
    sourceModule?: string
    moduleId?: string
  } | null>(null)

  // Zoom e Pan
  const [zoom, setZoom] = useState<number>(1)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [startPan, setStartPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const containerRef = useRef<HTMLDivElement>(null)

  // Offsets arrastáveis por nó (id -> { x, y })
  const [nodeOffsets, setNodeOffsets] = useState<Record<string, { x: number; y: number }>>({})
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null)
  const nodeDragStartRef = useRef<{
    clientX: number
    clientY: number
    initX: number
    initY: number
  }>({
    clientX: 0,
    clientY: 0,
    initX: 0,
    initY: 0,
  })

  // Carrega ou gera o Mapa Mental
  useEffect(() => {
    if (!isOpen) return

    let isMounted = true

    async function loadData() {
      setLoading(true)
      try {
        // 1. Tenta buscar mapa salvo
        const cached = await getCourseMindMap(courseSlug)
        if (cached?.found && cached.mindmap && isMounted) {
          const loadedData: CourseMindMapData = {
            title: cached.mindmap.title || `Mapa Mental: ${courseTitle}`,
            central_node: cached.mindmap.central_node || {
              id: 'root',
              title: courseTitle,
              type: 'central',
            },
            concepts: cached.mindmap.concepts || [],
          }
          setMindmapData(loadedData)
          if (loadedData.concepts.length > 0) {
            setExpandedConceptIds({ [loadedData.concepts[0].id]: true })
            if (loadedData.concepts[0].details?.[0]) {
              setSelectedNode({
                id: loadedData.concepts[0].details[0].id,
                title: loadedData.concepts[0].details[0].title,
                type: 'detail',
                summary: loadedData.concepts[0].details[0].summary,
                sourceModule: loadedData.concepts[0].details[0].sourceModule,
                moduleId: loadedData.concepts[0].details[0].moduleId,
              })
            }
          }
          setLoading(false)
          return
        }

        // 2. Se não existir no banco, gera automaticamente para entregar pronto ao usuário
        const generated = await generateCourseMindMap({
          course_slug: courseSlug,
          course_title: courseTitle,
        })

        if (isMounted && generated && generated.mindmap) {
          setMindmapData(generated.mindmap)
          if (generated.mindmap.concepts?.length > 0) {
            setExpandedConceptIds({ [generated.mindmap.concepts[0].id]: true })
            if (generated.mindmap.concepts[0].details?.[0]) {
              const firstDet = generated.mindmap.concepts[0].details[0]
              setSelectedNode({
                id: firstDet.id,
                title: firstDet.title,
                type: 'detail',
                summary: firstDet.summary,
                sourceModule: firstDet.sourceModule,
                moduleId: firstDet.moduleId,
              })
            }
          }
        }
      } catch (err: any) {
        console.warn('Recuperando com fallback resiliente para mapa mental:', err)
        // Fallback imediato para NUNCA exibir erro cru ao usuário
        if (isMounted) {
          const fallback = await generateCourseMindMap({
            course_slug: courseSlug,
            course_title: courseTitle,
          })
          if (fallback?.mindmap) {
            setMindmapData(fallback.mindmap)
          }
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadData()

    return () => {
      isMounted = false
    }
  }, [isOpen, courseSlug, courseTitle, toast])

  if (!isOpen) return null

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.15, 2.2))
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.15, 0.4))
  const handleResetZoom = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }
  const handleFitToScreen = () => {
    if (!containerRef.current) {
      setZoom(0.85)
      setPan({ x: 0, y: 0 })
      return
    }
    const rect = containerRef.current.getBoundingClientRect()
    // Ajuste proporcional inteligente considerando dimensões do canvas
    const targetScale = rect.width < 768 ? 0.65 : rect.width < 1200 ? 0.8 : 0.95
    setZoom(targetScale)
    setPan({ x: 0, y: 0 })
  }
  const handleResetPositions = () => {
    setNodeOffsets({})
    toast({
      title: 'Posições restauradas',
      description: 'Nós retornaram à disposição automática padrão.',
    })
  }

  const toggleConcept = (conceptId: string) => {
    setExpandedConceptIds((prev) => ({
      ...prev,
      [conceptId]: !prev[conceptId],
    }))
  }

  const toggleExpandAll = () => {
    if (!mindmapData) return
    const allExpanded = mindmapData.concepts.every((c) => expandedConceptIds[c.id])
    const next: Record<string, boolean> = {}
    mindmapData.concepts.forEach((c) => {
      next[c.id] = !allExpanded
    })
    setExpandedConceptIds(next)
  }

  const handleSave = async () => {
    if (!mindmapData) return
    setSaving(true)
    try {
      await saveCourseMindMap({
        course_slug: courseSlug,
        course_title: courseTitle,
        title: mindmapData.title,
        central_node: mindmapData.central_node,
        nodes: mindmapData.concepts,
      })
      toast({
        title: 'Mapa Mental Salvo!',
        description: 'Estrutura pedagógica salva e disponível para consultas futuras.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err.message || 'Falha ao persistir mapa mental.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleRegenerate = async () => {
    setLoading(true)
    try {
      const generated = await generateCourseMindMap({
        course_slug: courseSlug,
        course_title: courseTitle,
      })
      if (generated.success && generated.mindmap) {
        setMindmapData(generated.mindmap)
        setExpandedConceptIds({})
        if (generated.mindmap.concepts?.[0]) {
          setExpandedConceptIds({ [generated.mindmap.concepts[0].id]: true })
        }
        toast({
          title: 'Mapa Mental Regenerado!',
          description: 'Nova arquitetura conceitual estruturada com IA Turbo.',
        })
      }
    } catch (err: any) {
      toast({
        title: 'Falha na regeneração',
        description: err.message || 'Erro ao gerar novo mapa mental.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Arrasto individual de nós
  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    // Não inicia drag se clicou em um botão dentro do nó (ex: toggle expand)
    if ((e.target as HTMLElement).closest('button')) return
    e.stopPropagation()
    const currentOffset = nodeOffsets[nodeId] || { x: 0, y: 0 }
    nodeDragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      initX: currentOffset.x,
      initY: currentOffset.y,
    }
    setDraggingNodeId(nodeId)
  }

  // Pan com mouse ou continuação do arrasto do nó
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, .interactive-node')) return
    setIsPanning(true)
    setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggingNodeId) {
      const deltaX = (e.clientX - nodeDragStartRef.current.clientX) / zoom
      const deltaY = (e.clientY - nodeDragStartRef.current.clientY) / zoom
      setNodeOffsets((prev) => ({
        ...prev,
        [draggingNodeId]: {
          x: Math.round(nodeDragStartRef.current.initX + deltaX),
          y: Math.round(nodeDragStartRef.current.initY + deltaY),
        },
      }))
      return
    }

    if (isPanning) {
      setPan({ x: e.clientX - startPan.x, y: e.clientY - startPan.y })
    }
  }

  const handleMouseUp = () => {
    setIsPanning(false)
    setDraggingNodeId(null)
  }

  // Suporte a zoom pela roda do mouse (Ctrl + Wheel ou Wheel puro no canvas)
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      const delta = e.deltaY > 0 ? -0.1 : 0.1
      setZoom((prev) => Math.min(Math.max(prev + delta, 0.4), 2.2))
    }
  }

  // Navegar de fato para o módulo
  const handleNavigateModule = (moduleId?: string) => {
    if (!moduleId) {
      toast({
        title: 'Módulo acessado',
        description: `Visualizando o módulo contextualizado no curso.`,
      })
      onClose()
      return
    }
    if (onSelectModule) {
      onSelectModule(moduleId)
      toast({
        title: 'Módulo aberto!',
        description: 'Redirecionando para as aulas práticas deste módulo.',
      })
      onClose()
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs animate-in fade-in p-2 sm:p-4"
    >
      <div className="relative w-full h-[96vh] max-w-[98vw] bg-card rounded-3xl border border-violet-200/80 dark:border-violet-900/60 shadow-2xl flex flex-col overflow-hidden">
        {/* Topo / Barra Superior */}
        <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-violet-200/60 dark:border-violet-900/50 bg-card/90 backdrop-blur-sm z-20">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-violet-600 text-white shadow-xs">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-black text-foreground line-clamp-1">
                  Mapa Mental do Curso
                </h2>
                <p className="text-xs font-medium text-muted-foreground">
                  {courseTitle || 'Estrutura Cognitiva do Conhecimento'}
                </p>
              </div>
            </div>

            {/* Legenda visual (Central, Conceito, Detalhe) */}
            <div className="hidden md:flex items-center gap-2 text-xs bg-muted/60 px-3 py-1.5 rounded-full border border-violet-200/50 dark:border-violet-900/40">
              <span className="inline-flex items-center gap-1.5 font-bold text-violet-700 dark:text-violet-300">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-600 ring-2 ring-violet-200 dark:ring-violet-900" />
                Central
              </span>
              <span className="text-border">|</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-sky-700 dark:text-sky-300">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500 ring-2 ring-sky-200 dark:ring-sky-900" />
                Conceito
              </span>
              <span className="text-border">|</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200 dark:ring-emerald-900" />
                Detalhe
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRegenerate}
              disabled={loading}
              className="text-xs gap-1.5 hidden sm:flex"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Regenerar IA
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSave}
              disabled={saving || !mindmapData}
              className="text-xs gap-1.5 bg-white dark:bg-slate-900"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5 text-purple-600" />
              )}
              Salvar
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </header>

        {/* Canvas Principal com Mapa Mental e Painel Lateral sem cortes */}
        <div className="relative flex-1 flex overflow-hidden">
          {/* Área Interativa de Zoom/Pan */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className="flex-1 relative overflow-hidden select-none cursor-grab active:cursor-grabbing bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px]"
          >
            {loading && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-white/70 dark:bg-slate-950/70 backdrop-blur-xs">
                <Loader2 className="w-10 h-10 animate-spin text-purple-600 mb-2" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Gerando mapa mental com inteligência pedagógica...
                </p>
                <p className="text-xs text-slate-500">
                  Mapeando conceitos e nós de detalhe do curso
                </p>
              </div>
            )}

            {!mindmapData && !loading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10">
                <div className="w-16 h-16 rounded-2xl bg-purple-100 dark:bg-purple-900/40 text-purple-600 flex items-center justify-center mb-4 shadow-sm">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">
                  Mapa Mental Pronto para Construção
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mb-6">
                  Conecte visualmente os módulos, competências e detalhes pedagógicos de{' '}
                  {courseTitle}.
                </p>
                <Button
                  onClick={handleRegenerate}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium text-xs sm:text-sm gap-2 shadow-md hover:from-purple-700 hover:to-indigo-700"
                >
                  <Sparkles className="w-4 h-4" />
                  Gerar agora com IA
                </Button>
              </div>
            )}

            {mindmapData && (
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: isPanning ? 'none' : 'transform 0.15s ease-out',
                }}
                className="w-full h-full flex items-center justify-center p-12 min-w-[900px]"
              >
                {/* Visualização Horizontal em Árvore/Nós */}
                <div className="flex items-center gap-12 sm:gap-16">
                  {/* Nó Central */}
                  {(() => {
                    const cId = mindmapData.central_node.id || 'root'
                    const offset = nodeOffsets[cId] || { x: 0, y: 0 }
                    return (
                      <div
                        onMouseDown={(e) => handleNodeMouseDown(e, cId)}
                        onClick={() =>
                          setSelectedNode({
                            id: cId,
                            title: mindmapData.central_node.title,
                            type: 'central',
                            summary:
                              mindmapData.central_node.summary ||
                              'Tema central do curso englobando todos os módulos e pilares de capacitação.',
                          })
                        }
                        className={`interactive-node relative group cursor-move px-5 py-4 rounded-2xl border-2 transition-shadow duration-200 shadow-md ${
                          selectedNode?.id === cId
                            ? 'border-violet-600 bg-violet-50/90 dark:bg-violet-950/70 ring-4 ring-violet-200/60 dark:ring-violet-900/50'
                            : 'border-violet-300 bg-card hover:border-violet-500 dark:border-violet-800'
                        }`}
                        style={{
                          maxWidth: '250px',
                          minWidth: '190px',
                          transform: `translate(${offset.x}px, ${offset.y}px)`,
                          cursor: draggingNodeId === cId ? 'grabbing' : 'grab',
                        }}
                        title={`${mindmapData.central_node.title} (Arraste para reposicionar)`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-black text-violet-950 dark:text-violet-100 truncate block">
                            {mindmapData.central_node.title}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleExpandAll()
                            }}
                            className="p-1 rounded-md hover:bg-violet-200 dark:hover:bg-violet-800 text-violet-700 dark:text-violet-300 shrink-0"
                            title="Expandir/Recolher todos"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )
                  })()}

                  {/* Coluna de Conceitos */}
                  <div className="flex flex-col gap-4 relative">
                    {mindmapData.concepts.map((concept) => {
                      const isExpanded = !!expandedConceptIds[concept.id]
                      const isSelected = selectedNode?.id === concept.id
                      const offsetConcept = nodeOffsets[concept.id] || { x: 0, y: 0 }

                      return (
                        <div key={concept.id} className="flex items-center gap-6 relative">
                          {/* Botão de Conceito (Nó Azul/Índigo - Clean Card) */}
                          <div
                            onMouseDown={(e) => handleNodeMouseDown(e, concept.id)}
                            onClick={() =>
                              setSelectedNode({
                                id: concept.id,
                                title: concept.title,
                                type: 'concept',
                                summary: concept.summary,
                                sourceModule: concept.sourceModule,
                                moduleId: concept.moduleId,
                              })
                            }
                            className={`interactive-node cursor-move px-4 py-3 rounded-2xl border-2 transition-shadow duration-200 shadow-xs flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'border-sky-600 bg-sky-50/90 dark:bg-sky-950/70 ring-3 ring-sky-200 dark:ring-sky-900/50'
                                : 'border-sky-200 bg-card hover:border-sky-400 dark:border-sky-800/80'
                            }`}
                            style={{
                              minWidth: '220px',
                              maxWidth: '280px',
                              transform: `translate(${offsetConcept.x}px, ${offsetConcept.y}px)`,
                              cursor: draggingNodeId === concept.id ? 'grabbing' : 'grab',
                            }}
                            title={`${concept.title} (Arraste para reposicionar)`}
                          >
                            <span className="text-xs sm:text-sm font-bold text-sky-950 dark:text-sky-100 truncate">
                              {concept.title}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleConcept(concept.id)
                              }}
                              className="p-1 rounded-md hover:bg-sky-100 dark:hover:bg-sky-800 text-sky-700 dark:text-sky-300 transition-transform shrink-0"
                              title={isExpanded ? 'Recolher detalhes' : 'Expandir detalhes'}
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          </div>

                          {/* Sub-coluna de Detalhes (Nós Verdes/Esmeralda - Clean Card) */}
                          {isExpanded && concept.details && concept.details.length > 0 && (
                            <div className="flex flex-col gap-2.5 animate-in fade-in slide-in-from-left-2 duration-200">
                              {concept.details.map((detail) => {
                                const isDetailSelected = selectedNode?.id === detail.id
                                const offsetDetail = nodeOffsets[detail.id] || { x: 0, y: 0 }
                                return (
                                  <div
                                    key={detail.id}
                                    onMouseDown={(e) => handleNodeMouseDown(e, detail.id)}
                                    onClick={() =>
                                      setSelectedNode({
                                        id: detail.id,
                                        title: detail.title,
                                        type: 'detail',
                                        summary: detail.summary,
                                        sourceModule: detail.sourceModule || concept.sourceModule,
                                        moduleId: detail.moduleId || concept.moduleId,
                                      })
                                    }
                                    className={`interactive-node cursor-move px-4 py-2.5 rounded-xl border-2 transition-shadow duration-200 shadow-2xs ${
                                      isDetailSelected
                                        ? 'border-emerald-600 bg-emerald-50/90 dark:bg-emerald-950/70 ring-3 ring-emerald-200 dark:ring-emerald-900/50'
                                        : 'border-emerald-200/90 bg-card hover:border-emerald-400 dark:border-emerald-800/80'
                                    }`}
                                    style={{
                                      minWidth: '200px',
                                      maxWidth: '260px',
                                      transform: `translate(${offsetDetail.x}px, ${offsetDetail.y}px)`,
                                      cursor: draggingNodeId === detail.id ? 'grabbing' : 'grab',
                                    }}
                                    title={`${detail.title} (Arraste para reposicionar)`}
                                  >
                                    <span className="text-xs font-semibold text-emerald-950 dark:text-emerald-100 truncate block">
                                      {detail.title}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Minimapa e Indicador de Navegação no Canto Inferior Esquerdo */}
            {mindmapData && (
              <div className="absolute bottom-4 left-4 z-20 hidden sm:flex items-center gap-2 bg-card/90 dark:bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-2xl border border-violet-200/80 dark:border-slate-800 shadow-lg text-[11px] text-muted-foreground">
                <Move className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                <span>Arraste o fundo para mover · Arraste os nós para reorganizar</span>
                {Object.keys(nodeOffsets).length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetPositions}
                    className="ml-1 text-violet-600 dark:text-violet-400 hover:underline font-bold flex items-center gap-1"
                    title="Restaurar posições automáticas"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Resetar posições
                  </button>
                )}
              </div>
            )}

            {/* Minimapa Gráfico Compacto no Canto Superior Direito do Canvas */}
            {mindmapData && (
              <div className="absolute top-4 right-4 z-20 hidden md:block bg-card/95 dark:bg-slate-900/95 backdrop-blur-md p-2 rounded-xl border border-violet-200/70 dark:border-slate-800 shadow-md">
                <div className="flex items-center gap-1.5 mb-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  <Eye className="w-3 h-3 text-violet-600" />
                  <span>Minimapa</span>
                </div>
                <div className="w-24 h-16 bg-muted/40 rounded-lg relative overflow-hidden flex items-center justify-center border border-border/50">
                  {/* Ponto central */}
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-600 shadow-xs" />
                  {/* Pontos de conceitos */}
                  <div className="absolute right-2 flex flex-col gap-1">
                    {mindmapData.concepts.slice(0, 4).map((c) => (
                      <span key={c.id} className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                    ))}
                  </div>
                  {/* Janela de visão proporcional */}
                  <div
                    className="absolute border border-violet-500/80 rounded bg-violet-500/10 transition-all pointer-events-none"
                    style={{
                      width: `${Math.min(100, Math.max(30, 100 / zoom))}%`,
                      height: `${Math.min(100, Math.max(30, 100 / zoom))}%`,
                      transform: `translate(${-pan.x / 30}px, ${-pan.y / 30}px)`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Barra Flutuante de Zoom no Rodapé do Canvas */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-card/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-violet-200/80 dark:border-slate-800 shadow-xl z-20">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleZoomOut}
                className="h-8 w-8 rounded-full"
                title="Reduzir zoom (-)"
              >
                <ZoomOut className="w-4 h-4 text-foreground/80" />
              </Button>

              <span className="text-xs font-black text-foreground px-1 w-12 text-center select-none">
                {Math.round(zoom * 100)}%
              </span>

              <Button
                variant="ghost"
                size="icon"
                onClick={handleZoomIn}
                className="h-8 w-8 rounded-full"
                title="Aumentar zoom (+)"
              >
                <ZoomIn className="w-4 h-4 text-foreground/80" />
              </Button>

              <div className="w-px h-4 bg-border mx-1" />

              <Button
                variant="ghost"
                size="icon"
                onClick={handleFitToScreen}
                className="h-8 w-8 rounded-full"
                title="Ajustar à tela (Fit-to-screen)"
              >
                <Maximize2 className="w-4 h-4 text-foreground/80" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={handleResetZoom}
                className="h-8 w-8 rounded-full"
                title="Zoom padrão 100% e centralizar"
              >
                <RotateCcw className="w-3.5 h-3.5 text-foreground/80" />
              </Button>
            </div>
          </div>

          {/* Painel Lateral Direito com Margem de Respiro Segura (Clean Card) */}
          {selectedNode && (
            <aside className="w-80 sm:w-96 border-l border-violet-200/80 dark:border-violet-900/50 bg-card p-5 flex flex-col justify-between overflow-y-auto z-20 shadow-xl animate-in slide-in-from-right duration-200">
              <div className="space-y-4">
                {/* Cabeçalho do Card */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black tracking-wider uppercase text-violet-600 dark:text-violet-400">
                      {selectedNode.type === 'central'
                        ? 'TEMA CENTRAL'
                        : selectedNode.type === 'concept'
                          ? 'CONCEITO PRINCIPAL'
                          : 'DETALHE OPERACIONAL'}
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-foreground mt-0.5 leading-snug">
                      {selectedNode.title}
                    </h3>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedNode(null)}
                    className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground shrink-0"
                    title="Fechar painel"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                {/* Texto Explicativo Rico */}
                <div className="text-xs sm:text-sm text-foreground/90 leading-relaxed bg-muted/40 p-4 rounded-2xl border border-violet-200/50 dark:border-violet-900/40">
                  {selectedNode.summary}
                </div>

                {/* Fonte e Módulo de Origem */}
                {selectedNode.sourceModule && (
                  <div className="pt-2 border-t border-border/50">
                    <p className="text-xs text-muted-foreground">
                      <span className="font-bold text-foreground">Fonte:</span>{' '}
                      {selectedNode.sourceModule}
                    </p>
                  </div>
                )}
              </div>

              {/* Botão de Ação: Abrir módulo no curso de verdade */}
              <div className="pt-4 border-t border-border/50 mt-6">
                <Button
                  onClick={() => handleNavigateModule(selectedNode.moduleId)}
                  className="w-full bg-violet-600 hover:bg-violet-700 text-white font-black text-xs sm:text-sm py-2 rounded-xl gap-2 shadow-xs"
                >
                  <BookOpen className="w-4 h-4" />
                  Abrir módulo no curso
                  <ExternalLink className="w-3.5 h-3.5 ml-auto opacity-70" />
                </Button>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}
