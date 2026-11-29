// src/components/typing/editor/SpaceToolsBar.tsx
// Barra de ferramentas por ESPAÇO do Editor Avançado v2.
// — "Modelos do Espaço": galeria de presets reais do espaço ativo
//   (Designer UIX, Windows 11, Espaços, Word, Imagem, Canva…), incluindo os
//   MAPAS MENTAIS no espaço "Espaços" (8 modelos, com busca por título).
// — "Importar embed": liberado para ADMIN GENÉRICO (professor ou admin_master,
//   via normalizeUserRole). "Criar modelo" continua exclusivo do ADMIN MASTER.
// — "Gerar mapa mental com IA": tema (+ nível/curso) → hook lab_canvas_ai.js
//   (type=mindmap) → preset aplicado SOMENTE em documento vazio.
// — "Studio de Artes": abre o canvas do /typing-lab/canvas-artes embutido
//   (REUTILIZA os componentes do Studio — sem cópia de código).

import React, { useMemo, useState } from 'react'
import {
  LayoutTemplate,
  Plus,
  Upload,
  Code2,
  Palette,
  ChevronDown,
  Maximize2,
  ShieldCheck,
  Sparkles,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  listSpaceModelGroups,
  MIND_MAP_LIBRARY,
  type SpaceModelPreset,
} from './lib/spaceModelPresets'
import { generateMindMapAi } from './lib/mindMapAi'
import LabCanvasPage from '@/pages/LabCanvasPage'
import { ADVANCED_BOARD_ID } from '@/services/boardShareService'
import { InfiniteBoard, type BoardConnector, type BoardElement } from './board/InfiniteBoard'
import { BoardTemplateGallery } from './board/BoardTemplateGallery'
import { BoardActionsBar } from './board/BoardActionsBar'

interface SpaceToolsBarProps {
  spaceId: string
  spaceLabel: string
  isAdminMaster: boolean
  /** Admin genérico (professor ou admin_master): libera "Importar embed". */
  isStaffAdmin?: boolean
  canEdit: boolean
  /** Retorna true se o documento está vazio (a IA só aplica em documento vazio). */
  isDocumentEmpty?: () => boolean
  onApplyModel: (preset: SpaceModelPreset, mode: 'replace' | 'append') => void
  /** Estado do quadro infinito, controlado pela página (AdvancedEditorPage). */
  boardOpen?: boolean
  onBoardOpenChange?: (open: boolean) => void
  galleryOpen?: boolean
  onGalleryOpenChange?: (open: boolean) => void
  boardElements?: BoardElement[]
  boardConnectors?: BoardConnector[]
  onBoardChange?: (next: BoardElement[]) => void
  /** Chamado ao aplicar um template da galeria no quadro. */
  onApplyBoardTemplate?: (
    elements: BoardElement[],
    connectors: BoardConnector[],
    title: string,
  ) => void
  /** Selo "Compartilhado com você" — existe board_shares para o usuário atual. */
  boardSharedWithMe?: boolean
  /** Permissão de edição do quadro (resolveBoardPermission) — false trava o quadro. */
  boardCanEdit?: boolean
  /** Indicador "Colaborando em tempo real" — outro editor gravou há poucos segundos. */
  boardPeerActive?: boolean
  /** Nome do peer que alterou o quadro por último (alerta de alteração). */
  boardLastChangeName?: string | null
}

const MIND_MAP_SEARCH_MIN = 4

export function SpaceToolsBar({
  spaceId,
  spaceLabel,
  isAdminMaster,
  isStaffAdmin = false,
  canEdit,
  isDocumentEmpty,
  onApplyModel,
  boardOpen = false,
  onBoardOpenChange,
  galleryOpen = false,
  onGalleryOpenChange,
  boardElements = [],
  boardConnectors = [],
  onBoardChange,
  onApplyBoardTemplate,
  boardSharedWithMe = false,
  boardCanEdit = true,
  boardPeerActive = false,
  boardLastChangeName = null,
}: SpaceToolsBarProps) {
  const [modelsOpen, setModelsOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [embedOpen, setEmbedOpen] = useState(false)
  const [studioOpen, setStudioOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [newModelTitle, setNewModelTitle] = useState('')
  const [newModelHtml, setNewModelHtml] = useState('')
  const [embedUrl, setEmbedUrl] = useState('')
  const [modelQuery, setModelQuery] = useState('')
  const [aiTopic, setAiTopic] = useState('')
  const [aiLevel, setAiLevel] = useState('')
  const [aiLoading, setAiLoading] = useState(false)

  const groups = useMemo(() => listSpaceModelGroups(spaceId, spaceLabel), [spaceId, spaceLabel])

  const query = modelQuery.trim().toLowerCase()
  const filteredGroups = useMemo(() => {
    if (!query) return groups
    return groups
      .map((g) => ({
        ...g,
        presets: g.presets.filter((p) => p.title.toLowerCase().includes(query)),
      }))
      .filter((g) => g.presets.length > 0)
  }, [groups, query])

  const showMindMapSearch = MIND_MAP_LIBRARY.length > MIND_MAP_SEARCH_MIN

  /** Extrai o src real de um código iframe colado; aceita URL pura também. */
  const resolveEmbedSrc = (raw: string): string | null => {
    const value = raw.trim()
    if (!value) return null
    const iframeMatch = value.match(/src\s*=\s*["']([^"']+)["']/i)
    if (iframeMatch?.[1]) return iframeMatch[1]
    if (/^https?:\/\//i.test(value)) return value
    return null
  }

  const handleApplyModel = (preset: SpaceModelPreset, mode: 'replace' | 'append') => {
    if (!canEdit) {
      toast.error('Você está em modo somente leitura neste documento.')
      return
    }
    onApplyModel(preset, mode)
    setModelsOpen(false)
  }

  const handleCreateModel = () => {
    const title = newModelTitle.trim()
    const html = newModelHtml.trim()
    if (!title || !html) {
      toast.error('Preencha o título e o conteúdo do modelo (HTML simples).')
      return
    }
    onApplyModel({ title, html }, 'append')
    setCreateOpen(false)
    setNewModelTitle('')
    setNewModelHtml('')
    toast.success(`Modelo "${title}" aplicado ao documento!`)
  }

  const handleInsertEmbed = () => {
    const src = resolveEmbedSrc(embedUrl)
    if (!src) {
      toast.error('Cole uma URL http(s) válida ou o código completo do iframe.')
      return
    }
    const safeSrc = src.replace(/"/g, '&quot;')
    onApplyModel(
      {
        title: 'Embed',
        html:
          `<p><strong>Embed inserido:</strong></p>` +
          `<iframe src="${safeSrc}" width="100%" height="360" ` +
          `frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" ` +
          `allowfullscreen loading="lazy" referrerpolicy="no-referrer" ` +
          `sandbox="allow-scripts allow-same-origin allow-presentation" ` +
          `style="border-radius:12px; max-width:100%;"></iframe>`,
      },
      'append',
    )
    setEmbedOpen(false)
    setEmbedUrl('')
  }

  const handleAiGenerate = async () => {
    const topic = aiTopic.trim()
    if (topic.length < 2) {
      toast.error('Informe o tema do mapa mental.')
      return
    }
    if (!isDocumentEmpty?.()) {
      toast.error(
        'O mapa mental de IA só é aplicado em um documento VAZIO, para não destruir o conteúdo atual.',
      )
      return
    }
    setAiLoading(true)
    try {
      const preset = await generateMindMapAi({ topic, level: aiLevel.trim() || undefined })
      onApplyModel(preset, 'replace')
      setAiOpen(false)
      setAiTopic('')
      setAiLevel('')
      toast.success('Mapa mental gerado pela IA e aplicado ao documento! 🧠')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível gerar o mapa mental agora.'
      toast.error(msg)
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-0.5">
      {/* ── Modelos do Espaço ── */}
      <div className="relative">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setModelsOpen((v) => !v)}
          title={`Modelos do espaço ${spaceLabel}`}
          className="h-8 gap-1.5 rounded-md border-violet-200 px-2.5 text-xs font-semibold text-violet-700 shadow-2xs hover:bg-violet-50/70 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-300"
        >
          <LayoutTemplate className="h-3.5 w-3.5 text-violet-600" aria-hidden />
          <span className="hidden lg:inline">Modelos do Espaço</span>
          <ChevronDown className="h-3 w-3 opacity-70" aria-hidden />
        </Button>

        {modelsOpen && (
          <div className="absolute left-0 top-full z-50 mt-1.5 max-h-[75vh] w-80 overflow-y-auto rounded-xl border border-violet-200 bg-white p-2 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
            {/* Busca da galeria (aparece com >4 modelos na biblioteca de mapas mentais) */}
            {showMindMapSearch && (
              <div className="relative mb-2 px-0.5">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
                  aria-hidden
                />
                <Input
                  value={modelQuery}
                  onChange={(e) => setModelQuery(e.target.value)}
                  placeholder="Buscar modelo por título…"
                  aria-label="Buscar modelo por título"
                  className="h-8 border-neutral-200 pl-8 text-xs dark:border-neutral-700"
                />
              </div>
            )}
            {filteredGroups.length === 0 ? (
              <p className="px-2 py-3 text-xs text-neutral-500">
                {query
                  ? `Nenhum modelo encontrado para "${modelQuery.trim()}".`
                  : 'Este espaço usa a galeria dedicada na barra principal.'}
              </p>
            ) : (
              filteredGroups.map((group) => (
                <div key={group.label} className="mb-2">
                  <p className="mb-1 px-2 text-[10px] font-black uppercase tracking-wider text-neutral-400">
                    {group.label}
                  </p>
                  {group.presets.map((preset) => (
                    <div
                      key={preset.title}
                      className="group flex items-center justify-between rounded-lg px-1.5 text-xs transition-colors hover:bg-violet-50/70 dark:hover:bg-violet-950/40"
                    >
                      <button
                        type="button"
                        onClick={() => handleApplyModel(preset, 'replace')}
                        className="min-h-9 flex-1 truncate py-1.5 text-left font-semibold text-neutral-700 dark:text-neutral-200"
                        title={`Substituir o documento por "${preset.title}"`}
                      >
                        {preset.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyModel(preset, 'append')}
                        title="Inserir preservando o conteúdo atual"
                        aria-label={`Inserir "${preset.title}" preservando o conteúdo`}
                        className="min-h-9 min-w-9 rounded p-1 text-neutral-500 opacity-0 transition-opacity hover:text-violet-600 focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ── Gerar mapa mental com IA (staff admin) ── */}
      {isStaffAdmin && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAiOpen(true)}
          title="Gerar mapa mental com IA a partir de um tema"
          className="h-8 gap-1.5 rounded-md border-fuchsia-200 px-2.5 text-xs font-semibold text-fuchsia-700 shadow-2xs hover:bg-fuchsia-50/70 dark:border-fuchsia-800 dark:bg-fuchsia-950/30 dark:text-fuchsia-300"
        >
          <Sparkles className="h-3.5 w-3.5 text-fuchsia-600" aria-hidden />
          <span className="hidden lg:inline">Mapa com IA</span>
        </Button>
      )}

      {/* ── Recursos exclusivos do ADMIN MASTER ── */}
      {isAdminMaster && (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCreateOpen(true)}
            title="Criar modelo a partir do conteúdo atual (Admin Master)"
            className="h-8 gap-1.5 rounded-md border-emerald-200 px-2.5 text-xs font-semibold text-emerald-700 shadow-2xs hover:bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
            <span className="hidden lg:inline">Criar modelo</span>
          </Button>
        </>
      )}

      {/* ── Importar embed: ADMIN GENÉRICO (professor ou admin_master) ── */}
      {isStaffAdmin && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setEmbedOpen(true)}
          title="Importar embed (URL de vídeo/iframe) — professores e administradores"
          className="h-8 gap-1.5 rounded-md border-sky-200 px-2.5 text-xs font-semibold text-sky-700 shadow-2xs hover:bg-sky-50/70 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-300"
        >
          <Code2 className="h-3.5 w-3.5 text-sky-600" aria-hidden />
          <span className="hidden lg:inline">Importar embed</span>
        </Button>
      )}

      {/* ── Quadro infinito (cards, conectores e Apresentar) ── */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onBoardOpenChange?.(true)}
        title="Abrir o quadro infinito (cards, conectores e modo Apresentar)"
        className="h-8 gap-1.5 rounded-md border-amber-200 px-2.5 text-xs font-semibold text-amber-700 shadow-2xs hover:bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
      >
        <Maximize2 className="h-3.5 w-3.5 text-amber-600" aria-hidden />
        <span className="hidden lg:inline">Quadro</span>
      </Button>

      {/* ── Templates do quadro (galeria com categorias e busca) ── */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onGalleryOpenChange?.(true)}
        title="Galeria de templates para o quadro"
        className="h-8 gap-1.5 rounded-md border-teal-200 px-2.5 text-xs font-semibold text-teal-700 shadow-2xs hover:bg-teal-50/70 dark:border-teal-800 dark:bg-teal-950/30 dark:text-teal-300"
      >
        <LayoutTemplate className="h-3.5 w-3.5 text-teal-600" aria-hidden />
        <span className="hidden lg:inline">Templates</span>
      </Button>

      {/* ── Studio de Artes (canvas do /typing-lab/canvas-artes embutido) ── */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setStudioOpen(true)}
        title="Abrir o Studio de Artes (formatos, templates e IA do canvas)"
        className="h-8 gap-1.5 rounded-md border-pink-200 px-2.5 text-xs font-semibold text-pink-700 shadow-2xs hover:bg-pink-50/70 dark:border-pink-800 dark:bg-pink-950/30 dark:text-pink-300"
      >
        <Palette className="h-3.5 w-3.5 text-pink-600" aria-hidden />
        <span className="hidden lg:inline">Studio de Artes</span>
      </Button>

      {/* ══ Modal: Gerar mapa mental com IA ══ */}
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-fuchsia-600" aria-hidden />
              Gerar mapa mental com IA
            </DialogTitle>
            <DialogDescription>
              Informe o tema (e opcionalmente o nível/curso). A IA gera os ramos e aplica no
              documento — <strong>somente se ele estiver vazio</strong>, para nunca destruir
              conteúdo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ai-mindmap-topic">Tema do mapa mental</Label>
              <Input
                id="ai-mindmap-topic"
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Ex.: Ciclo de vida do software"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ai-mindmap-level">Nível / curso (opcional)</Label>
              <Input
                id="ai-mindmap-level"
                type="text"
                value={aiLevel}
                onChange={(e) => setAiLevel(e.target.value)}
                placeholder="Ex.: Windows 11 — módulo 2"
              />
            </div>
            <Button
              type="button"
              onClick={handleAiGenerate}
              disabled={aiLoading}
              className="h-11 w-full bg-fuchsia-600 font-bold text-white hover:bg-fuchsia-700"
            >
              {aiLoading ? 'Gerando mapa mental…' : 'Gerar e aplicar no documento'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══ Modal: Criar modelo (Admin Master) ══ */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden />
              Criar modelo personalizado
            </DialogTitle>
            <DialogDescription>
              Recurso do Admin Master. O modelo é aplicado no documento atual e fica disponível como
              conteúdo pronto para os colaboradores.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-model-title">Título do modelo</Label>
              <input
                id="new-model-title"
                type="text"
                value={newModelTitle}
                onChange={(e) => setNewModelTitle(e.target.value)}
                placeholder="Ex.: Roteiro de post para feed"
                className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-violet-400 dark:border-neutral-700 dark:bg-neutral-800"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-model-html">Conteúdo (HTML simples)</Label>
              <textarea
                id="new-model-html"
                value={newModelHtml}
                onChange={(e) => setNewModelHtml(e.target.value)}
                rows={6}
                placeholder={'<h2>Título da seção</h2>\n<ul><li>Item pronto</li></ul>'}
                className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:ring-2 focus:ring-violet-400 dark:border-neutral-700 dark:bg-neutral-800"
              />
            </div>
            <Button
              type="button"
              onClick={handleCreateModel}
              className="h-10 w-full bg-emerald-600 font-bold text-white hover:bg-emerald-700"
            >
              Aplicar modelo no documento
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══ Modal: Importar embed (admin genérico) ══ */}
      <Dialog open={embedOpen} onOpenChange={setEmbedOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Code2 className="h-4 w-4 text-sky-600" aria-hidden />
              Importar embed
            </DialogTitle>
            <DialogDescription>
              Disponível para professores e administradores. Cole a URL de um vídeo (YouTube,
              Vimeo…) ou o código completo do iframe para inserir no documento.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="embed-url">URL ou código do iframe</Label>
              <input
                id="embed-url"
                type="url"
                inputMode="url"
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
                placeholder="https://www.youtube.com/embed/…"
                className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-violet-400 dark:border-neutral-700 dark:bg-neutral-800"
              />
            </div>
            <Button
              type="button"
              onClick={handleInsertEmbed}
              className="h-10 w-full bg-sky-600 font-bold text-white hover:bg-sky-700"
            >
              Inserir embed no documento
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══ Modal: Quadro infinito em tela cheia ══ */}
      <Dialog open={boardOpen} onOpenChange={(o) => onBoardOpenChange?.(o)}>
        <DialogContent className="h-[88dvh] max-w-[1200px] overflow-hidden p-0 sm:max-w-[1200px]">
          <DialogHeader className="sr-only">
            <DialogTitle>Quadro infinito</DialogTitle>
            <DialogDescription>
              Cards arrastáveis, conectores, zoom com Ctrl+roda e modo Apresentar (Esc sai).
            </DialogDescription>
          </DialogHeader>
          <div className="relative h-[calc(88dvh-3rem)]">
            {/* Indicador de colaboração em tempo real */}
            <div
              className="absolute left-3 top-3 z-20 flex flex-col items-start gap-1"
              role="status"
              aria-live="polite"
            >
              {boardPeerActive && (
                <div className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-[11px] font-bold text-emerald-700 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  Colaborando em tempo real
                </div>
              )}
              {boardPeerActive && boardLastChangeName && (
                <div className="flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50/95 px-2.5 py-1 text-[11px] font-bold text-violet-700 shadow-sm dark:border-violet-800 dark:bg-violet-950/80 dark:text-violet-300">
                  O quadro foi alterado por {boardLastChangeName}
                </div>
              )}
            </div>
            <InfiniteBoard
              elements={boardElements}
              connectors={boardConnectors}
              onChangeElements={boardCanEdit ? onBoardChange : undefined}
              readOnly={!boardCanEdit}
              className="h-full w-full"
            />
            <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-xl border border-neutral-200 bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur dark:border-neutral-700 dark:bg-neutral-900/95">
              <BoardActionsBar
                elements={boardElements}
                connectors={boardConnectors}
                readOnly={!boardCanEdit}
                sharedWithMe={boardSharedWithMe}
                boardId={ADVANCED_BOARD_ID}
                onApplyAiLayout={(elements, connectors, title) =>
                  onApplyBoardTemplate?.(elements, connectors, title)
                }
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══ Galeria de templates do quadro ══ */}
      <BoardTemplateGallery
        open={galleryOpen}
        onOpenChange={(o) => onGalleryOpenChange?.(o)}
        onApply={(elements, connectors, title) => {
          onApplyBoardTemplate?.(elements, connectors, title)
          onBoardOpenChange?.(true)
        }}
        currentElements={boardElements}
      />

      {/* ══ Modal: Studio de Artes em tela cheia ══ */}
      <Dialog open={studioOpen} onOpenChange={setStudioOpen}>
        <DialogContent className="h-[92dvh] max-w-[1400px] overflow-y-auto p-0 sm:max-w-[1400px]">
          <DialogHeader className="sr-only">
            <DialogTitle>Studio de Artes</DialogTitle>
            <DialogDescription>
              Canvas de criação com formatos, templates, IA e exportação — o mesmo do
              /typing-lab/canvas-artes.
            </DialogDescription>
          </DialogHeader>
          <LabCanvasPage />
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default SpaceToolsBar
