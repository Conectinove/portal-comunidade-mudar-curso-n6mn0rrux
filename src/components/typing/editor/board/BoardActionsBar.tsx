// src/components/typing/editor/board/BoardActionsBar.tsx
// Ações do quadro profissional: exportar PNG/PDF, IA de layout ("Sugerir layout"),
// compartilhar com outros usuários e salvar no Segundo Cérebro (localStorage).
import { useState } from 'react'
import { Download, FileText, Share2, Sparkles, BrainCircuit, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { BoardConnector, BoardElement } from './InfiniteBoard'
import { downloadBoardPng, downloadBoardPdf } from '../lib/boardExport'
import { generateBoardLayout } from '../lib/boardAi'
import { saveBrainItem } from '@/services/magicAuthorBrainService'
import pb from '@/lib/pocketbase/client'
import { BoardShareDialog } from './BoardShareDialog'

const CARD_COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fae8ff', '#ffe4e6', '#e0e7ff']

interface BoardActionsBarProps {
  elements: BoardElement[]
  connectors: BoardConnector[]
  readOnly: boolean
  /** Selo "Compartilhado com você" (existe board_shares para o usuário atual). */
  sharedWithMe: boolean
  /** Identificador do quadro salvo no item do Segundo Cérebro (reabre o quadro). */
  boardId: string
  onApplyAiLayout: (elements: BoardElement[], connectors: BoardConnector[], title: string) => void
}

/** Mesma grade de boardCardsToPayload (BoardTemplateGallery.tsx). */
function cardsToGridElements(cards: { title: string; content: string }[]): BoardElement[] {
  return cards.map((c, i) => ({
    id: `ai-card-${Date.now().toString(36)}-${i}`,
    type: (i === 0 ? 'heading' : 'card') as BoardElement['type'],
    title: c.title,
    content: c.content,
    x: i === 0 ? 420 : 80 + ((i - 1) % 3) * 320,
    y: i === 0 ? 60 : 300 + Math.floor((i - 1) / 3) * 230,
    width: 280,
    height: 170,
    color: CARD_COLORS[i % CARD_COLORS.length],
  }))
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function BoardActionsBar({
  elements,
  connectors,
  readOnly,
  sharedWithMe,
  boardId,
  onApplyAiLayout,
}: BoardActionsBarProps) {
  const [aiOpen, setAiOpen] = useState(false)
  const [aiTopic, setAiTopic] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [exporting, setExporting] = useState<'png' | 'pdf' | null>(null)

  const handleExport = async (kind: 'png' | 'pdf') => {
    if (!elements.length) {
      toast.error('O quadro está vazio — adicione cards antes de exportar.')
      return
    }
    setExporting(kind)
    try {
      if (kind === 'png') {
        await downloadBoardPng(elements, connectors, 'quadro-profissional')
        toast.success('PNG do quadro baixado!')
      } else {
        await downloadBoardPdf(elements, connectors, 'quadro-profissional')
        toast.success('PDF do quadro baixado!')
      }
    } catch {
      toast.error(`Não foi possível exportar o quadro em ${kind.toUpperCase()} agora.`)
    } finally {
      setExporting(null)
    }
  }

  const handleSuggestLayout = async () => {
    const topic = aiTopic.trim()
    if (topic.length < 2) {
      toast.error('Informe o tema do quadro.')
      return
    }
    if (readOnly) {
      toast.error('Você está em modo somente leitura neste quadro.')
      return
    }
    setAiLoading(true)
    try {
      const result = await generateBoardLayout(topic)
      if (!result.cards.length) {
        toast.error('A IA não retornou cards válidos. Tente reformular o tema.')
        return
      }
      onApplyAiLayout(cardsToGridElements(result.cards), [], `Sugestão IA — ${topic}`)
      setAiOpen(false)
      setAiTopic('')
      toast.success(`Layout sugerido pela IA: ${result.cards.length} cards aplicados! ✨`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível gerar o layout agora.')
    } finally {
      setAiLoading(false)
    }
  }

  const handleSaveBrain = () => {
    if (!elements.length) {
      toast.error('O quadro está vazio — adicione cards antes de salvar.')
      return
    }
    const me = pb.authStore.model
    const items = elements
      .map((el) =>
        el.title
          ? `<li><strong>${escapeHtml(el.title)}</strong> — ${escapeHtml(el.content)}</li>`
          : `<li>${escapeHtml(el.content)}</li>`,
      )
      .join('')
    saveBrainItem({
      id: `board-${Date.now().toString(36)}`,
      title: `Quadro profissional (${new Date().toLocaleDateString('pt-BR')})`,
      location: 'Editor Avançado',
      type: 'md',
      createdBy: (me?.name as string) || 'Você',
      createdAt: new Date().toISOString(),
      modifiedAt: 'Agora',
      source: 'projeto',
      contentHtml: `<ul>${items}</ul>`,
      boardId,
    })
    toast.success('Quadro salvo no Segundo Cérebro! 🧠')
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {sharedWithMe && (
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
          <Users className="h-3 w-3" aria-hidden />
          Compartilhado com você
        </span>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={exporting !== null}
        onClick={() => handleExport('png')}
        title="Exportar o quadro atual como imagem PNG"
        className="h-8 gap-1.5 rounded-md border-emerald-200 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
      >
        <Download className="h-3.5 w-3.5" aria-hidden />
        <span className="hidden md:inline">
          {exporting === 'png' ? 'Gerando…' : 'Exportar PNG'}
        </span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={exporting !== null}
        onClick={() => handleExport('pdf')}
        title="Exportar o quadro atual como PDF"
        className="h-8 gap-1.5 rounded-md border-rose-200 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-300"
      >
        <FileText className="h-3.5 w-3.5" aria-hidden />
        <span className="hidden md:inline">
          {exporting === 'pdf' ? 'Gerando…' : 'Exportar PDF'}
        </span>
      </Button>

      {!readOnly && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAiOpen(true)}
          title="Sugerir layout do quadro com IA"
          className="h-8 gap-1.5 rounded-md border-fuchsia-200 px-2.5 text-xs font-semibold text-fuchsia-700 hover:bg-fuchsia-50/70 dark:border-fuchsia-800 dark:bg-fuchsia-950/30 dark:text-fuchsia-300"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          <span className="hidden md:inline">Sugerir layout</span>
        </Button>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setShareOpen(true)}
        title="Compartilhar este quadro com outros usuários"
        className="h-8 gap-1.5 rounded-md border-sky-200 px-2.5 text-xs font-semibold text-sky-700 hover:bg-sky-50/70 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-300"
      >
        <Share2 className="h-3.5 w-3.5" aria-hidden />
        <span className="hidden md:inline">Compartilhar</span>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleSaveBrain}
        title="Salvar o quadro no Segundo Cérebro"
        className="h-8 gap-1.5 rounded-md border-violet-200 px-2.5 text-xs font-semibold text-violet-700 hover:bg-violet-50/70 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-300"
      >
        <BrainCircuit className="h-3.5 w-3.5" aria-hidden />
        <span className="hidden md:inline">Salvar no Segundo Cérebro</span>
      </Button>

      {/* ══ Modal: IA de layouts do quadro ══ */}
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-fuchsia-600" aria-hidden />
              Sugerir layout do quadro com IA
            </DialogTitle>
            <DialogDescription>
              Informe o tema. A IA gera de 3 a 8 cards e os aplica no quadro em grade.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ai-board-topic">Tema do quadro</Label>
              <Input
                id="ai-board-topic"
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Ex.: Planejamento do módulo de Excel"
              />
            </div>
            <Button
              type="button"
              onClick={handleSuggestLayout}
              disabled={aiLoading}
              className="h-11 w-full bg-fuchsia-600 font-bold text-white hover:bg-fuchsia-700"
            >
              {aiLoading ? 'Gerando layout…' : 'Sugerir e aplicar no quadro'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══ Modal: Compartilhar quadro ══ */}
      <BoardShareDialog open={shareOpen} onOpenChange={setShareOpen} />
    </div>
  )
}
