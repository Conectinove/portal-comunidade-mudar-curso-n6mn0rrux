/**
 * Barra "Perguntar" do Segundo Cérebro — estilo Genspark: pergunta em linguagem
 * natural, resposta em contexto com as fontes reais do usuário (aulas abertas,
 * materiais salvos e anotações da Sala de Aula). Usa o agente nativo
 * "assistente-pedagogico-aulas" via streamMagicAuthorAgentChat — sem endpoint
 * de chat artesanal.
 */
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Brain, Loader2, Map, User } from 'lucide-react'
import { toast } from 'sonner'
import { streamMagicAuthorAgentChat } from '@/services/magicAuthorAgentChat'
import {
  getCourseMindMap,
  type MindMapCentralNode,
  type MindMapConceptNode,
} from '@/services/community'
import { Button } from '@/components/ui/button'

export interface BrainAskBarProps {
  /** Contexto real do usuário: aulas, materiais e anotações da sala de aula. */
  context: string
}

interface ChatEntry {
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTIONS = [
  'Resuma o que já estudei nesta semana',
  'Quais aulas ficaram pendentes?',
  'Monte um plano de revisão com meus materiais',
]

/**
 * Extrai do bloco ```mindmap do agente um mapa de tópicos (texto → árvore).
 * Formato esperado nas linhas: "Tópico" ou "- Subtópico".
 */
export function parseMindMapBlock(text: string): { root: string; children: string[] } | null {
  const match = text.match(/```mindmap\s*([\s\S]*?)```/i)
  if (!match) return null
  const lines = match[1]
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length === 0) return null
  const rootLine = lines.find((l) => !l.startsWith('-')) || lines[0]
  const root = rootLine.replace(/^-\s*/, '').trim()
  const children = lines
    .filter((l) => l !== rootLine)
    .map((l) => l.replace(/^-\s*/, '').trim())
    .filter(Boolean)
  return { root, children }
}

export interface BrainMapData {
  root: string
  children: string[]
  fromCourseMap: boolean
}

export function BrainAskBar({ context, courseSlug }: BrainAskBarProps & { courseSlug?: string }) {
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const [courseMap, setCourseMap] = useState<BrainMapData | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  // Mapa Cerebral simples: usa o mapa mental do curso já salvo
  // (course_mindmaps, mesma biblioteca do Mapa Mental da sala de aula).
  useEffect(() => {
    let mounted = true
    if (!courseSlug) return
    getCourseMindMap(courseSlug)
      .then((res) => {
        if (!mounted || !res?.found || !res.mindmap) return
        const central: MindMapCentralNode | undefined = res.mindmap.central_node
        const concepts: MindMapConceptNode[] = res.mindmap.concepts || []
        if (!central?.title && concepts.length === 0) return
        setCourseMap({
          root: central?.title || res.mindmap.title || 'Mapa do curso',
          children: concepts
            .map((c) => c.title)
            .filter(Boolean)
            .slice(0, 8),
          fromCourseMap: true,
        })
      })
      .catch(() => {
        // sem mapa salvo, o mapa fica oculto — nada quebra
      })
    return () => {
      mounted = false
    }
  }, [courseSlug])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [entries])

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = prompt.trim()
    if (!trimmed || busy) return
    setBusy(true)
    setEntries((prev) => [...prev, { role: 'user', content: trimmed }])
    setPrompt('')
    try {
      let accumulated = ''
      const full = await streamMagicAuthorAgentChat({
        message: trimmed,
        context,
        onDelta: (fullText) => {
          accumulated = fullText
          setEntries((prev) => {
            const next = [...prev]
            const last = next[next.length - 1]
            if (last && last.role === 'assistant') {
              last.content = fullText
            } else {
              next.push({ role: 'assistant', content: fullText })
            }
            return next
          })
        },
      })
      const finalText = full || accumulated
      setEntries((prev) => {
        const next = [...prev]
        const last = next[next.length - 1]
        if (last && last.role === 'assistant') last.content = finalText
        return next
      })
    } catch (err: any) {
      // Erro honesto, nunca dado inventado
      toast.error(
        err?.message
          ? `O assistente não conseguiu responder: ${err.message}`
          : 'O assistente não conseguiu responder agora. Tente novamente.',
      )
      setEntries((prev) => {
        const next = [...prev]
        const last = next[next.length - 1]
        if (last && last.role === 'assistant' && !last.content) next.pop()
        return next
      })
    } finally {
      setBusy(false)
    }
  }

  const parsedMap =
    entries.length > 0 ? parseMindMapBlock(entries[entries.length - 1].content) : null

  return (
    <section
      aria-label="Perguntar ao Segundo Cérebro"
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 sm:p-4 space-y-3"
    >
      <div className="flex items-center gap-2">
        <Brain className="w-4 h-4 text-violet-600 dark:text-violet-400" aria-hidden />
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Perguntar</h3>
      </div>

      {/* histórico curto da conversa em contexto */}
      {entries.length > 0 && (
        <div ref={scrollRef} className="max-h-64 overflow-y-auto space-y-2 pr-1">
          {entries.map((entry, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-2 ${
                entry.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {entry.role === 'assistant' && (
                <span
                  aria-hidden
                  className="w-6 h-6 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0 mt-0.5"
                >
                  <Brain className="w-3.5 h-3.5" />
                </span>
              )}
              <p
                className={`max-w-[85%] whitespace-pre-wrap text-xs leading-relaxed rounded-xl px-3 py-2 ${
                  entry.role === 'user'
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                }`}
              >
                {entry.content || '…'}
              </p>
              {entry.role === 'user' && (
                <span
                  aria-hidden
                  className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 flex items-center justify-center shrink-0 mt-0.5"
                >
                  <User className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAsk} className="flex items-center gap-2">
        <label htmlFor="brain-ask-input" className="sr-only">
          Pergunte ao Segundo Cérebro
        </label>
        <input
          id="brain-ask-input"
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Pergunte sobre suas aulas, materiais e anotações…"
          disabled={busy}
          className="flex-1 min-h-[44px] rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs px-3 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-violet-500/60"
        />
        <Button
          type="submit"
          disabled={busy || !prompt.trim()}
          className="min-h-[44px] min-w-[44px] rounded-lg bg-violet-600 hover:bg-violet-700 text-white px-3"
          aria-label="Enviar pergunta"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
        </Button>
      </form>

      {entries.length === 0 && (
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setPrompt(s)}
              className="text-[11px] px-2.5 py-1.5 min-h-[44px] inline-flex items-center rounded-full border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors motion-reduce:transition-none"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Mapa Cerebral simples: tópicos relacionados devolvidos pelo agente */}
      {(parsedMap || courseMap) && (
        <div className="rounded-lg border border-violet-200 dark:border-violet-900 bg-violet-50/60 dark:bg-violet-950/30 p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Map className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300" aria-hidden />
            <h4 className="text-xs font-bold text-violet-900 dark:text-violet-200">
              Mapa Cerebral
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(parsedMap || courseMap)!.root && (
              <span className="text-xs font-bold text-violet-800 dark:text-violet-100 px-2.5 py-1 rounded-full bg-violet-600 text-white">
                {(parsedMap || courseMap)!.root}
              </span>
            )}
            {((parsedMap || courseMap)!.children || []).map((child, i) => (
              <span
                key={i}
                className="text-[11px] text-violet-700 dark:text-violet-200 px-2 py-0.5 rounded-full border border-violet-300 dark:border-violet-800 bg-white/70 dark:bg-zinc-900/60"
              >
                {child}
              </span>
            ))}
          </div>
          {courseMap?.fromCourseMap && !parsedMap && (
            <p className="mt-2 text-[10px] text-violet-500 dark:text-violet-400">
              Do mapa mental salvo do curso.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
