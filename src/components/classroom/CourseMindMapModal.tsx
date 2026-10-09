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

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.15, 2.0))
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.15, 0.5))
  const handleResetZoom = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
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

  // Pan com mouse
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, .interactive-node')) return
    setIsPanning(true)
    setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return
    setPan({ x: e.clientX - startPan.x, y: e.clientY - startPan.y })
  }

  const handleMouseUp = () => setIsPanning(false)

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in p-2 sm:p-4"
    >
      <div className="relative w-full h-[96vh] max-w-[98vw] bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Topo / Barra Superior */}
        <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur z-20">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                  Mapa Mental do Curso
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {courseTitle || 'Estrutura Cognitiva do Conhecimento'}
                </p>
              </div>
            </div>

            {/* Legenda visual (Central, Conceito, Detalhe) */}
            <div className="hidden md:flex items-center gap-2 text-xs bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700">
              <span className="inline-flex items-center gap-1.5 font-medium text-purple-700 dark:text-purple-300">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 ring-2 ring-purple-200" />
                Central
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-sky-700 dark:text-sky-300">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400 ring-2 ring-sky-200" />
                Conceito
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-emerald-200" />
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
                  <div
                    onClick={() =>
                      setSelectedNode({
                        id: mindmapData.central_node.id || 'root',
                        title: mindmapData.central_node.title,
                        type: 'central',
                        summary:
                          mindmapData.central_node.summary ||
                          'Tema central do curso englobando todos os módulos e pilares de capacitação.',
                      })
                    }
                    className={`interactive-node relative group cursor-pointer px-5 py-4 rounded-xl border-2 transition-all duration-200 shadow-lg ${
                      selectedNode?.id === (mindmapData.central_node.id || 'root')
                        ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/50 ring-4 ring-purple-100 dark:ring-purple-900/40 scale-105'
                        : 'border-purple-300 bg-purple-50/70 dark:bg-purple-900/20 hover:border-purple-500'
                    }`}
                    style={{ maxWidth: '240px', minWidth: '180px' }}
                    title={mindmapData.central_node.title}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-purple-950 dark:text-purple-200 truncate block">
                        {mindmapData.central_node.title}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleExpandAll()
                        }}
                        className="p-1 rounded-md hover:bg-purple-200 dark:hover:bg-purple-800 text-purple-700 dark:text-purple-300"
                        title="Expandir/Recolher todos"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Coluna de Conceitos */}
                  <div className="flex flex-col gap-4 relative">
                    {mindmapData.concepts.map((concept) => {
                      const isExpanded = !!expandedConceptIds[concept.id]
                      const isSelected = selectedNode?.id === concept.id

                      return (
                        <div key={concept.id} className="flex items-center gap-6 relative">
                          {/* Botão de Conceito (Nó Azul) */}
                          <div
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
                            className={`interactive-node cursor-pointer px-4 py-3 rounded-xl border-2 transition-all duration-200 shadow-sm flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 ring-3 ring-sky-200 dark:ring-sky-900/50 scale-102'
                                : 'border-sky-300 bg-sky-100/90 dark:bg-sky-900/30 hover:border-sky-500'
                            }`}
                            style={{ minWidth: '220px', maxWidth: '280px' }}
                            title={concept.title}
                          >
                            <span className="text-xs sm:text-sm font-semibold text-sky-950 dark:text-sky-100 truncate">
                              {concept.title}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleConcept(concept.id)
                              }}
                              className="p-1 rounded-md hover:bg-sky-200 dark:hover:bg-sky-800 text-sky-700 dark:text-sky-300 transition-transform"
                              title={isExpanded ? 'Recolher detalhes' : 'Expandir detalhes'}
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          </div>

                          {/* Sub-coluna de Detalhes (Nós Verdes) */}
                          {isExpanded && concept.details && concept.details.length > 0 && (
                            <div className="flex flex-col gap-2.5 animate-in fade-in slide-in-from-left-2 duration-200">
                              {concept.details.map((detail) => {
                                const isDetailSelected = selectedNode?.id === detail.id
                                return (
                                  <div
                                    key={detail.id}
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
                                    className={`interactive-node cursor-pointer px-4 py-2.5 rounded-lg border-2 transition-all duration-200 shadow-xs ${
                                      isDetailSelected
                                        ? 'border-emerald-600 border-dashed bg-emerald-50 dark:bg-emerald-950/60 ring-3 ring-emerald-200 dark:ring-emerald-900/50 scale-102'
                                        : 'border-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/30 hover:border-emerald-500'
                                    }`}
                                    style={{ minWidth: '200px', maxWidth: '260px' }}
                                    title={detail.title}
                                  >
                                    <span className="text-xs font-medium text-emerald-950 dark:text-emerald-100 truncate block">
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

            {/* Barra Flutuante de Zoom no Rodapé do Canvas */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 shadow-xl z-20">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleZoomOut}
                className="h-8 w-8 rounded-full"
                title="Reduzir zoom (-)"
              >
                <ZoomOut className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              </Button>

              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 px-1 w-12 text-center">
                {Math.round(zoom * 100)}%
              </span>

              <Button
                variant="ghost"
                size="icon"
                onClick={handleZoomIn}
                className="h-8 w-8 rounded-full"
                title="Aumentar zoom (+)"
              >
                <ZoomIn className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              </Button>

              <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

              <Button
                variant="ghost"
                size="icon"
                onClick={handleResetZoom}
                className="h-8 w-8 rounded-full"
                title="Ajustar à tela"
              >
                <Maximize2 className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              </Button>
            </div>
          </div>

          {/* Painel Lateral Direito com Margem de Respiro Segura (Sem cortes nem encosto na borda) */}
          {selectedNode && (
            <aside className="w-80 sm:w-96 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between overflow-y-auto z-20 shadow-xl animate-in slide-in-from-right duration-200">
              <div className="space-y-4">
                {/* Cabeçalho do Card */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
                      {selectedNode.type === 'central'
                        ? 'TEMA CENTRAL'
                        : selectedNode.type === 'concept'
                          ? 'CONCEITO PRINCIPAL'
                          : 'DETALHE OPERACIONAL'}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 leading-snug">
                      {selectedNode.title}
                    </h3>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedNode(null)}
                    className="h-7 w-7 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
                    title="Fechar painel"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                {/* Texto Explicativo Rico */}
                <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                  {selectedNode.summary}
                </div>

                {/* Fonte e Módulo de Origem */}
                {selectedNode.sourceModule && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Fonte:
                      </span>{' '}
                      {selectedNode.sourceModule}
                    </p>
                  </div>
                )}
              </div>

              {/* Botão de Ação: Abrir módulo no curso de verdade */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 mt-6">
                <Button
                  onClick={() => handleNavigateModule(selectedNode.moduleId)}
                  className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-medium text-xs sm:text-sm py-2 gap-2 shadow-sm"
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
