// src/components/typing/editor/SpaceToolsBar.tsx
// Barra de ferramentas por ESPAÇO do Editor Avançado v2.
// — "Modelos do Espaço": galeria de presets reais do espaço ativo
//   (Designer UIX, Windows 11, Espaços, Word, Imagem, Canva…), incluindo os
//   MAPAS MENTAIS no espaço "Espaços". Aplique substitui ou acrescenta no canvas.
// — Recursos exclusivos do ADMIN MASTER: "Criar modelo", "Importar" e
//   "Importar embed" (URL de vídeo/iframe inserida no documento).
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
  ShieldCheck,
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
import { listSpaceModelGroups, type SpaceModelPreset } from './lib/spaceModelPresets'
import { LabCanvasPage } from '@/pages/LabCanvasPage'

interface SpaceToolsBarProps {
  spaceId: string
  spaceLabel: string
  isAdminMaster: boolean
  canEdit: boolean
  onApplyModel: (preset: SpaceModelPreset, mode: 'replace' | 'append') => void
}

export function SpaceToolsBar({
  spaceId,
  spaceLabel,
  isAdminMaster,
  canEdit,
  onApplyModel,
}: SpaceToolsBarProps) {
  const [modelsOpen, setModelsOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [embedOpen, setEmbedOpen] = useState(false)
  const [studioOpen, setStudioOpen] = useState(false)
  const [newModelTitle, setNewModelTitle] = useState('')
  const [newModelHtml, setNewModelHtml] = useState('')
  const [embedUrl, setEmbedUrl] = useState('')

  const groups = useMemo(() => listSpaceModelGroups(spaceId, spaceLabel), [spaceId, spaceLabel])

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
            {groups.length === 0 ? (
              <p className="px-2 py-3 text-xs text-neutral-500">
                Este espaço usa a galeria dedicada na barra principal.
              </p>
            ) : (
              groups.map((group) => (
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
                        className="flex-1 truncate py-1.5 text-left font-semibold text-neutral-700 dark:text-neutral-200"
                        title={`Substituir o documento por "${preset.title}"`}
                      >
                        {preset.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyModel(preset, 'append')}
                        title="Inserir preservando o conteúdo atual"
                        className="rounded p-1 text-neutral-500 opacity-0 transition-opacity hover:text-violet-600 group-hover:opacity-100"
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

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEmbedOpen(true)}
            title="Importar embed (URL de vídeo/iframe) — Admin Master"
            className="h-8 gap-1.5 rounded-md border-sky-200 px-2.5 text-xs font-semibold text-sky-700 shadow-2xs hover:bg-sky-50/70 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-300"
          >
            <Code2 className="h-3.5 w-3.5 text-sky-600" aria-hidden />
            <span className="hidden lg:inline">Importar embed</span>
          </Button>
        </>
      )}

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

      {/* ══ Modal: Importar embed (Admin Master) ══ */}
      <Dialog open={embedOpen} onOpenChange={setEmbedOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Code2 className="h-4 w-4 text-sky-600" aria-hidden />
              Importar embed
            </DialogTitle>
            <DialogDescription>
              Recurso do Admin Master. Cole a URL de um vídeo (YouTube, Vimeo…) ou o código completo
              do iframe para inserir no documento.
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
