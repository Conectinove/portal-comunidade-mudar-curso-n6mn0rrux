// src/services/labCanvasAiPanel.tsx — PAINEL DO AGENTE DE IA DO CANVAS
// Gera layouts completos (mode=full) ou refina o elemento selecionado (mode=update).
// Erro honesto via toast; loading sempre termina (sem estado eterno).

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Loader2, Sparkles, Wand2, X } from 'lucide-react'
import { generateCanvasAi } from './labCanvasState'
import type { CanvasElement, CanvasState } from './labCanvasState'
import { createElement } from './labCanvasElements'
import { FOCUS_RING, TOUCH_TARGET } from '@/lib/designTokens'

interface CanvasAiPanelProps {
  state: CanvasState
  selected: CanvasElement | null
  onApplyFull: (elements: CanvasElement[], background?: string | null) => void
  onApplyUpdate: (element: CanvasElement) => void
  onClose: () => void
}

const FULL_SUGGESTIONS = [
  'Post de promoção de curso de informática com fundo escuro e botão',
  'Ficha de estudos A4 com título roxo e lista de tópicos',
  'Story de vagas abertas com destaque amarelo',
  'Banner hero com título grande e chamada para ação',
]

const UPDATE_SUGGESTIONS = [
  'Deixe o texto maior e na cor roxa',
  'Aplique um tom mais escuro e sério',
  'Aumente o arredondamento e suavize a cor',
]

export default function CanvasAiPanel({
  state,
  selected,
  onApplyFull,
  onApplyUpdate,
  onClose,
}: CanvasAiPanelProps) {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Foco no abrir e tecla Escape fecha (painel custom: regras de acessibilidade)
  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function run(mode: 'full' | 'update') {
    if (loading) return
    if (prompt.trim().length < 3) {
      setError('Descreva o que você quer criar (mínimo 3 caracteres).')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await generateCanvasAi({
        mode,
        prompt: prompt.trim(),
        width: state.width,
        height: state.height,
        element: mode === 'update' ? selected : null,
      })
      if (mode === 'full') {
        onApplyFull(res.elements, res.background)
      } else if (selected && res.elements[0]) {
        onApplyUpdate({ ...selected, ...res.elements[0], id: selected.id })
      } else {
        setError('Selecione um elemento no canvas para refiná-lo.')
      }
      setPrompt('')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Falha ao gerar com IA. Tente novamente.'
      setError(message)
    } finally {
      setLoading(false) // sempre termina o loading — sem estado eterno
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Agente de IA do canvas"
      className="absolute bottom-4 left-4 z-40 w-[min(92vw,380px)] rounded-2xl border bg-background p-4 shadow-xl"
    >
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Sparkles className="h-4 w-4 text-violet-600" aria-hidden />
          Agente de IA do Canvas
        </p>
        <Button
          variant="ghost"
          size="icon"
          className={cnFocus()}
          onClick={onClose}
          aria-label="Fechar agente de IA"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {selected && (
        <p className="mb-2 text-xs text-muted-foreground">
          Selecionado:{' '}
          <span className="font-semibold text-foreground">{selected.name || selected.type}</span> —
          o refinamento aplica neste elemento.
        </p>
      )}

      <Label htmlFor="canvas-ai-prompt" className="mb-1 block text-xs font-semibold">
        O que você quer criar ou refinar?
      </Label>
      <Textarea
        id="canvas-ai-prompt"
        ref={inputRef}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        rows={3}
        placeholder="Ex.: cartaz de aula aberta com título grande e lista de tópicos"
        className="mb-2 resize-none text-sm"
      />

      <div className="mb-2 flex flex-wrap gap-1.5">
        {(selected ? UPDATE_SUGGESTIONS : FULL_SUGGESTIONS).map((s) => (
          <button key={s} type="button" onClick={() => setPrompt(s)} className={cnChip()}>
            {s}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="mb-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive"
        >
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          onClick={() => run('full')}
          disabled={loading}
          className={cnBtn() + ' flex-1'}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Sparkles className="h-4 w-4" aria-hidden />
          )}
          {loading ? 'Gerando…' : 'Gerar design'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => run('update')}
          disabled={loading || !selected}
          aria-disabled={loading || !selected}
          title={
            selected
              ? 'Refinar o elemento selecionado com IA'
              : 'Selecione um elemento para refinar'
          }
          className={cnBtnOutline()}
        >
          <Wand2 className="h-4 w-4" aria-hidden />
          Refinar selecionado
        </Button>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Geração cria novos elementos reais no canvas. Refino aplica mudanças no elemento
        selecionado.
      </p>
    </div>
  )
}

function cnFocus() {
  return cn('focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500')
}
function cnChip() {
  return cn(
    'rounded-full border bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
  )
}
function cnBtn() {
  return cn(
    'bg-violet-600 text-white hover:bg-violet-700 focus-visible:ring-2 focus-visible:ring-violet-500',
  )
}
function cnBtnOutline() {
  return cn(
    'border-violet-300 text-violet-700 hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-500',
  )
}
