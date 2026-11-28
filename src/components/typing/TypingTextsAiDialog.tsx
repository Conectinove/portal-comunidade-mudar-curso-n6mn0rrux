// Dialog de IA avançada da Gestão de Textos — usa o Tutor IA nativo (slug tutor-lab)
// via rotas JÁ publicadas no backend: POST /backend/v1/tutor-lab/chat (SSE) e
// GET /backend/v1/tutor-lab/messages. Nenhum endpoint novo é criado aqui.
import { useEffect, useRef, useState } from 'react'
import { Loader2, Sparkles, Wand2 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState, PortalCard } from '@/components/design/PortalPrimitives'
import { streamAgentChat } from '@/lib/skipAi'
import { backendUrl } from '@/services/community'
import { toast } from 'sonner'

export type AiMode = 'novo' | 'variacao'

export interface AiCreatedText {
  title: string
  content: string
  difficulty: string
  topic: string
  language: string
}

interface SourceTextInfo {
  title: string
  content: string
  difficulty: string
  topic: string
}

interface TypingTextsAiDialogProps {
  open: boolean
  mode: AiMode
  sourceText: SourceTextInfo | null
  onClose: () => void
  onCreated: (t: AiCreatedText) => void | Promise<void>
}

const DIFF_LABELS: Record<string, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}

const DIFF_WORDS = ['iniciante', 'intermediario', 'avancado']

/** Separa "TITULO: ..." do corpo do texto gerado pelo tutor. */
function extractTitleAndContent(full: string): { title: string; content: string } {
  const clean = full.replace(/```[a-z]*\n?/gi, '').trim()
  const m = clean.match(/^\s*\**\s*T[ÍI]TULO\s*:\s*(.+?)\**\s*\n/i)
  if (m) return { title: m[1].trim(), content: clean.slice(m[0].length).trim() }
  const firstLineEnd = clean.indexOf('\n')
  const firstLine = firstLineEnd > 0 ? clean.slice(0, firstLineEnd).trim() : clean
  return {
    title: firstLineEnd > 0 && firstLine.length <= 80 ? firstLine : 'Texto gerado pela IA',
    content: firstLineEnd > 0 ? clean.slice(firstLineEnd + 1).trim() : clean,
  }
}

export function TypingTextsAiDialog({
  open,
  mode,
  sourceText,
  onClose,
  onCreated,
}: TypingTextsAiDialogProps) {
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState('intermediario')
  const [streaming, setStreaming] = useState(false)
  const [result, setResult] = useState<{ title: string; content: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const conversationRef = useRef<string | null>(null)

  useEffect(() => {
    if (open) {
      setResult(null)
      setError(null)
      setTopic('')
      setDifficulty(
        mode === 'variacao' ? sourceText?.difficulty || 'intermediario' : 'intermediario',
      )
    }
  }, [open, mode, sourceText])

  const askTutor = async (prompt: string, kind: 'texto' | 'dificuldade') => {
    setError(null)
    setStreaming(true)
    try {
      const res = await fetch(backendUrl('/backend/v1/tutor-lab/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: pb.authStore.token },
        body: JSON.stringify({
          message: prompt,
          conversation_id: conversationRef.current,
        }),
      })
      let full = ''
      const streamed = await streamAgentChat(res, {
        onChunk: (_delta, accumulated) => {
          full = accumulated
        },
      })
      const nextConv = res.headers.get('X-Conversation-Id') || streamed?.conversation_id
      if (nextConv) conversationRef.current = nextConv

      if (kind === 'dificuldade') {
        const lower = full.toLowerCase()
        const found = DIFF_WORDS.find((w) => lower.includes(w))
        if (found) {
          setDifficulty(found)
          toast.success(`Dificuldade sugerida pelo Tutor IA: ${DIFF_LABELS[found]}.`)
        } else {
          setError('Não foi possível interpretar a sugestão de dificuldade. Tente novamente.')
        }
        return
      }

      if (!full.trim()) {
        setError('O Tutor IA não retornou conteúdo. Tente novamente.')
        return
      }
      setResult(extractTitleAndContent(full))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao consultar o Tutor IA.')
    } finally {
      setStreaming(false)
    }
  }

  const generate = () => {
    const prompt =
      mode === 'novo'
        ? `Você é o Tutor IA do laboratório de digitação. Gere um texto para prática de digitação em português do Brasil sobre o tema "${topic.trim() || 'motivação e produtividade no trabalho'}", nível de dificuldade ${DIFF_LABELS[difficulty]}, com entre 300 e 500 caracteres, frases completas e pontuação natural. Responda EXATAMENTE neste formato:\nTITULO: <título curto do texto>\n<texto de prática, sem comentários adicionais>`
        : `Você é o Tutor IA do laboratório de digitação. O texto abaixo é usado como prática de digitação (nível ${DIFF_LABELS[sourceText?.difficulty || difficulty]}):\n\n"""\n${sourceText?.content || ''}\n"""\n\nCrie uma NOVA variação desse texto: mesmo tema e mesmo nível, comprimento parecido, redação diferente. Responda EXATAMENTE neste formato:\nTITULO: <título curto>\n<texto de prática, sem comentários adicionais>`
    void askTutor(prompt, 'texto')
  }

  const suggestDifficulty = () => {
    const content = result?.content || sourceText?.content || ''
    if (!content.trim()) return
    void askTutor(
      `Para o texto de digitação abaixo, qual o nível ideal: "iniciante", "intermediario" ou "avancado"? Considere comprimento, pontuação, números e acentos. Responda APENAS com uma das três palavras, em minúsculas:\n\n"""\n${content}\n"""`,
      'dificuldade',
    )
  }

  const handleSave = async () => {
    if (!result) return
    setSaving(true)
    setError(null)
    try {
      await onCreated({
        title: result.title || 'Texto gerado pela IA',
        content: result.content,
        difficulty,
        topic:
          mode === 'novo'
            ? topic.trim() || 'Gerado por IA'
            : sourceText?.topic
              ? `${sourceText.topic} (variação IA)`
              : 'Variação IA',
        language: 'pt-BR',
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar o texto gerado.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-black flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-600" />
            {mode === 'novo'
              ? 'Gerar Texto com IA'
              : `Variações com IA — ${sourceText?.title || ''}`}
          </DialogTitle>
          <DialogDescription>
            Conteúdo gerado pelo Tutor IA nativo do laboratório (tutor-lab). Revise antes de salvar.
          </DialogDescription>
        </DialogHeader>

        {mode === 'variacao' && !sourceText ? (
          <EmptyState
            icon={<Sparkles className="w-5 h-5" />}
            title="Nenhum texto de origem"
            description="Escolha um texto da lista para gerar variações com IA."
          />
        ) : (
          <div className="space-y-4 py-1">
            {mode === 'novo' && (
              <div className="space-y-1.5">
                <Label htmlFor="typing-ai-topic">Tema do texto</Label>
                <Input
                  id="typing-ai-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Ex: produtividade no home office"
                  className="min-h-[44px] rounded-xl"
                  autoComplete="off"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="typing-ai-difficulty">Dificuldade</Label>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  id="typing-ai-difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full sm:w-auto min-h-[44px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 text-sm"
                >
                  {DIFF_WORDS.map((d) => (
                    <option key={d} value={d}>
                      {DIFF_LABELS[d]}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={streaming}
                  onClick={suggestDifficulty}
                  className="min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-bold gap-1.5"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Sugerir dificuldade</span>
                </Button>
              </div>
            </div>

            {!result && (
              <Button
                type="button"
                onClick={generate}
                disabled={streaming}
                className="min-h-[44px] w-full rounded-xl text-xs font-black gap-2 bg-violet-600 hover:bg-violet-700 text-white"
              >
                {streaming ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{streaming ? 'Gerando com o Tutor IA...' : 'Gerar com o Tutor IA'}</span>
              </Button>
            )}

            {result && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="typing-ai-result-title">Título gerado</Label>
                  <Input
                    id="typing-ai-result-title"
                    value={result.title}
                    onChange={(e) => setResult({ ...result, title: e.target.value })}
                    className="min-h-[44px] rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="typing-ai-result-content">Texto gerado (editável)</Label>
                  <Textarea
                    id="typing-ai-result-content"
                    value={result.content}
                    onChange={(e) => setResult({ ...result, content: e.target.value })}
                    rows={8}
                    className="rounded-xl"
                  />
                </div>
              </div>
            )}

            {error && (
              <PortalCard className="border-red-200 dark:border-red-900/60">
                <EmptyState
                  icon={<Sparkles className="w-5 h-5" />}
                  title="A IA não conseguiu responder"
                  description={error}
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      onClick={generate}
                      className="min-h-[44px] rounded-xl text-xs font-bold"
                    >
                      Tentar novamente
                    </Button>
                  }
                />
              </PortalCard>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="min-h-[44px] rounded-xl text-xs font-bold"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={!result || saving || streaming}
            className="min-h-[44px] rounded-xl text-xs font-bold gap-2 bg-violet-600 hover:bg-violet-700 text-white"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{saving ? 'Salvando...' : 'Salvar na biblioteca'}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default TypingTextsAiDialog
