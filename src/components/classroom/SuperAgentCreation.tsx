/**
 * Super Agente de Criação — fluxo refinado: prompt do usuário → geração pelo
 * agente nativo (mesmo motor do MagicAuthor / Assistente Pedagógico) →
 * resultado aplicável na aula (mesmo padrão do "Aplicar e salvar na aula" do
 * LessonAdvancedEditorModal 0.0.828: setContentHtml + markDirty + handleSave).
 * Erro honesto em toast, nunca dado inventado.
 */
import { useState } from 'react'
import { Check, Loader2, Sparkles, Wand2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { streamMagicAuthorAgentChat } from '@/services/magicAuthorAgentChat'
import { cn } from '@/lib/utils'

export interface SuperAgentCreationProps {
  /** Contexto real da aula (título, módulo, curso) para gerar com fundamento. */
  context: string
  /** Aplica o resultado na aula aberta (setContentHtml + markDirty + handleSave). */
  onApplyResult: (content: string) => void
  /** Desabilita quando não há aula aberta para aplicar o resultado. */
  canApply?: boolean
}

const PRESETS = [
  {
    id: 'roteiro',
    label: 'Roteiro de aula',
    hint: 'Roteiro completo com abertura, desenvolvimento e fechamento',
  },
  { id: 'exercicio', label: 'Exercícios', hint: 'Lista de exercícios com gabarito comentado' },
  { id: 'resumo', label: 'Resumo', hint: 'Resumo executivo em tópicos para revisão rápida' },
  { id: 'quiz', label: 'Quiz', hint: '5 perguntas de múltipla escolha com gabarito' },
]

export function SuperAgentCreation({
  context,
  onApplyResult,
  canApply = true,
}: SuperAgentCreationProps) {
  const [preset, setPreset] = useState<string>('roteiro')
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [applied, setApplied] = useState(false)

  const activePreset = PRESETS.find((p) => p.id === preset) || PRESETS[0]

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    const userBrief = prompt.trim()
    if (!userBrief) {
      toast.error('Descreva o que o agente deve criar antes de gerar.')
      return
    }
    setBusy(true)
    setResult('')
    setApplied(false)
    try {
      const message = `${activePreset.hint}. Pedido do professor: ${userBrief}`
      const full = await streamMagicAuthorAgentChat({
        message,
        context,
        onDelta: (fullText) => setResult(fullText),
      })
      setResult(full || '')
      if (!full || !full.trim()) {
        toast.error('O agente respondeu vazio. Tente reformular o pedido.')
      }
    } catch (err: any) {
      toast.error(
        err?.message
          ? `Falha na geração: ${err.message}`
          : 'Falha na geração. Tente novamente em instantes.',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleApply = () => {
    if (!result.trim()) {
      toast.error('Nada para aplicar ainda — gere o material primeiro.')
      return
    }
    if (!canApply) {
      toast.error('Abra uma aula na Sala de Aula para aplicar o resultado.')
      return
    }
    try {
      onApplyResult(result)
      setApplied(true)
      toast.success('Material aplicado na aula. Revise e salve.')
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível aplicar o material na aula.')
    }
  }

  return (
    <section
      aria-label="Super Agente de Criação"
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 sm:p-4 space-y-3"
    >
      <div className="flex items-center gap-2">
        <Wand2 className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden />
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
          Super Agente de Criação
        </h3>
      </div>

      {/* presets de saída, no padrão de "criação por agente" do modelo de referência */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo de material">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPreset(p.id)}
            aria-pressed={preset === p.id}
            className={cn(
              'text-[11px] px-2.5 py-1.5 min-h-[44px] inline-flex items-center rounded-full border transition-colors motion-reduce:transition-none',
              preset === p.id
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 font-bold'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleGenerate} className="space-y-2">
        <div>
          <label htmlFor="super-agent-prompt" className="sr-only">
            Descreva o que criar
          </label>
          <textarea
            id="super-agent-prompt"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ex.: crie um roteiro da próxima aula sobre derivadas, com exemplo prático…"
            disabled={busy}
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs px-3 py-2 min-h-[88px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/60 resize-y"
          />
        </div>
        <Button
          type="submit"
          disabled={busy || !prompt.trim()}
          className="w-full min-h-[44px] rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
        >
          {busy ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Gerando…
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" /> Gerar material
            </>
          )}
        </Button>
      </form>

      {/* resultado aplicável — padrão do "Aplicar e salvar na aula" (0.0.828) */}
      {result.trim() && (
        <div className="space-y-2">
          <div className="max-h-64 overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 p-3">
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
              {result}
            </p>
          </div>
          <Button
            type="button"
            onClick={handleApply}
            disabled={applied}
            className={cn(
              'w-full min-h-[44px] rounded-lg font-bold text-xs',
              applied
                ? 'bg-emerald-600 text-white'
                : 'bg-violet-600 hover:bg-violet-700 text-white',
            )}
          >
            {applied ? (
              <>
                <Check className="w-4 h-4 mr-2" /> Aplicado — revise e salve
              </>
            ) : (
              'Aplicar e salvar na aula'
            )}
          </Button>
        </div>
      )}
    </section>
  )
}
