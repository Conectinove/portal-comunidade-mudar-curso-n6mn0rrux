import React, { useState, useEffect } from 'react'
import {
  HeartHandshake,
  MessageSquare,
  Send,
  X,
  CheckCircle2,
  Sparkles,
  LoaderCircle,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { cn } from '@/lib/utils'

interface NpsSurveyWidgetProps {
  userId?: string
  className?: string
}

export function NpsSurveyWidget({ userId, className }: NpsSurveyWidgetProps) {
  const [shouldShow, setShouldShow] = useState(false)
  const [checking, setChecking] = useState(true)
  const [surveyId, setSurveyId] = useState<string | null>(null)
  const [selectedScore, setSelectedScore] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const uid = userId || pb.authStore.record?.id

  useEffect(() => {
    let mounted = true

    async function checkEligibility() {
      // Regra: Exibir para usuário logado apenas se última resposta dele em nps_responses tem mais de 30 dias (ou nenhuma resposta)
      if (!uid) {
        if (mounted) {
          setShouldShow(false)
          setChecking(false)
        }
        return
      }

      try {
        // 1. Buscar a pesquisa oficial ativa ou mais recente da comunidade
        let officialSurveyId: string | null = null
        try {
          const surveys = await pb.collection('nps_surveys').getList(1, 1, {
            filter: 'active = true',
            sort: '-created',
            requestKey: null,
          })
          if (surveys.items.length > 0) {
            officialSurveyId = surveys.items[0].id
          }
        } catch {
          /* ignore */
        }

        // 2. Buscar a última resposta do usuário em nps_responses
        const userResponses = await pb.collection('nps_responses').getList(1, 1, {
          filter: `user = "${uid}"`,
          sort: '-created',
          requestKey: null,
        })

        if (userResponses.items.length > 0) {
          const lastResponse = userResponses.items[0]
          const createdDate = new Date(lastResponse.created || (lastResponse as any).updated)
          const now = new Date()
          const diffInMs = now.getTime() - createdDate.getTime()
          const diffInDays = diffInMs / (1000 * 60 * 60 * 24)

          // Se tiver menos de 30 dias desde a última resposta, NÃO exibir
          if (diffInDays < 30) {
            if (mounted) {
              setShouldShow(false)
              setChecking(false)
            }
            return
          }
        }

        if (mounted) {
          setSurveyId(officialSurveyId)
          setShouldShow(true)
          setChecking(false)
        }
      } catch (err) {
        console.warn('Erro ao verificar elegibilidade NPS:', err)
        if (mounted) {
          setShouldShow(false)
          setChecking(false)
        }
      }
    }

    void checkEligibility()

    return () => {
      mounted = false
    }
  }, [uid])

  if (checking || !shouldShow || dismissed || !uid) {
    return null
  }

  const deriveCategory = (score: number): 'promotor' | 'neutro' | 'detrator' => {
    if (score >= 9) return 'promotor'
    if (score >= 7) return 'neutro'
    return 'detrator'
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedScore === null) {
      toast({
        title: 'Selecione uma nota',
        description: 'Por favor, escolha uma nota de 0 a 10 para enviar seu feedback.',
        variant: 'destructive',
      })
      return
    }

    setSubmitting(true)
    try {
      const category = deriveCategory(selectedScore)
      const payload: Record<string, any> = {
        user: uid,
        score: selectedScore,
        feedback: feedback.trim() || '',
        category,
      }

      if (surveyId) {
        payload.survey = surveyId
      }

      await pb.collection('nps_responses').create(payload)

      // Atualizar métricas da pesquisa silenciosamente se houver surveyId
      if (surveyId) {
        try {
          const allRes = await pb.collection('nps_responses').getFullList<{ score: number }>({
            filter: `survey = "${surveyId}"`,
            fields: 'score',
            requestKey: null,
          })
          if (allRes.length > 0) {
            const sum = allRes.reduce((acc, curr) => acc + (curr.score || 0), 0)
            const avg = Number((sum / allRes.length).toFixed(1))
            await pb.collection('nps_surveys').update(surveyId, {
              responses_count: allRes.length,
              avg_score: avg,
            })
          }
        } catch {
          /* ignore */
        }
      }

      toast({
        title: '💜 Muito obrigado pelo seu feedback!',
        description: 'Sua opinião é fundamental para evoluirmos a Comunidade MudarCurso.',
        variant: 'default',
      })

      // O widget some imediatamente e só voltará em 30 dias pela checagem no banco
      setShouldShow(false)
      setDismissed(true)
    } catch (err: any) {
      console.error('Erro ao enviar resposta NPS:', err)
      toast({
        title: 'Não foi possível enviar',
        description: err?.message || 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={cn(
        'rounded-3xl border border-violet-200/80 dark:border-violet-900/60 bg-gradient-to-br from-white via-violet-50/40 to-pink-50/30 dark:from-card dark:via-violet-950/20 dark:to-card p-4 sm:p-5 shadow-sm space-y-3.5 transition-all duration-300 animate-in fade-in slide-in-from-bottom-2',
        className,
      )}
      role="region"
      aria-label="Pesquisa de Satisfação NPS"
    >
      {/* Header do Widget */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-xl bg-violet-600 text-white shadow-xs shrink-0">
            <HeartHandshake className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-black text-foreground">Sua Opinião Importa</span>
              <Badge className="bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 text-[9px] font-bold px-1.5 py-0 border-0">
                ★ NPS 360
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">Leva menos de 1 minuto</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Fechar por enquanto"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Pergunta Principal */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-xs font-extrabold text-foreground leading-snug">
          De 0 a 10, quanto você recomendaria a Comunidade MudarCurso para um amigo ou colega de
          estudos?
        </p>

        {/* Escala de botões 0 a 10 */}
        <div className="space-y-1">
          <div className="grid grid-cols-11 gap-1">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
              const isSelected = selectedScore === num
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSelectedScore(num)}
                  className={cn(
                    'h-8 rounded-lg text-xs font-black transition-all border flex items-center justify-center focus:outline-none focus:ring-1 focus:ring-violet-500',
                    isSelected
                      ? 'bg-violet-600 text-white border-violet-600 shadow-xs scale-105'
                      : num <= 6
                        ? 'bg-rose-50/70 hover:bg-rose-100/80 border-rose-200/60 text-rose-900 dark:bg-rose-950/20 dark:border-rose-900/40 dark:text-rose-300'
                        : num <= 8
                          ? 'bg-amber-50/70 hover:bg-amber-100/80 border-amber-200/60 text-amber-900 dark:bg-amber-950/20 dark:border-amber-900/40 dark:text-amber-300'
                          : 'bg-emerald-50/70 hover:bg-emerald-100/80 border-emerald-200/60 text-emerald-900 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-300',
                  )}
                  title={`Nota ${num}`}
                >
                  {num}
                </button>
              )
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold px-0.5">
            <span>0 = Não recomendaria</span>
            <span>10 = Com certeza!</span>
          </div>
        </div>

        {/* Indicador da Categoria Selecionada */}
        {selectedScore !== null && (
          <div className="pt-1">
            <span
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black',
                selectedScore >= 9
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : selectedScore >= 7
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
              )}
            >
              <Sparkles className="h-2.5 w-2.5" />
              {selectedScore >= 9
                ? 'Promotor: Obrigado pelo apoio entusiasta!'
                : selectedScore >= 7
                  ? 'Neutro: Queremos melhorar sua experiência!'
                  : 'Detrator: O que podemos fazer melhor por você?'}
            </span>
          </div>
        )}

        {/* Campo Opcional de Comentário */}
        <div className="space-y-1">
          <Textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Comentário opcional: o que mais você gosta ou o que podemos melhorar?"
            rows={2}
            className="text-xs rounded-xl bg-white/80 dark:bg-card border-violet-200/70 dark:border-violet-900/50 resize-none min-h-[56px]"
          />
        </div>

        {/* Botão de Envio */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-violet-600" />
            Pesquisa periódica a cada 30 dias
          </span>
          <Button
            type="submit"
            disabled={submitting || selectedScore === null}
            size="sm"
            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs h-8 px-4 gap-1.5 shadow-xs shrink-0"
          >
            {submitting ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>Enviar</span>
          </Button>
        </div>
      </form>
    </div>
  )
}
