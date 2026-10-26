import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  HelpCircle,
  BarChart3,
  BookOpen,
  Share2,
  ExternalLink,
  CheckCircle2,
  Award,
  Vote,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import { convertCommonLinkToNativeEmbed } from '@/lib/embedTransforms'
import {
  submitPollVote,
  getPollVote,
  listPollVotes,
  submitNpsResponse,
  getUserNpsResponse,
} from '@/services/community'
import type { PostBlockItem } from '@/types/community'

export interface InteractiveBlockRendererProps {
  block: PostBlockItem
  onRequireAuth?: () => void
  isGuest?: boolean
}

export function InteractiveBlockRenderer({
  block,
  onRequireAuth,
  isGuest = false,
}: InteractiveBlockRendererProps) {
  const { user } = useAuth()
  const config = (block.config || {}) as any

  // -------------------------------------------------------------
  // 1. ENQUETE / QUIZ INTERATIVO (inline com voto e poll_votes)
  // -------------------------------------------------------------
  if (block.type === 'quiz') {
    return (
      <QuizPollBlock
        block={block}
        config={config}
        user={user}
        onRequireAuth={onRequireAuth}
        isGuest={isGuest}
      />
    )
  }

  // -------------------------------------------------------------
  // 2. PESQUISA NPS / FORMULÁRIO (inline salvando registro real)
  // -------------------------------------------------------------
  if (block.type === 'nps') {
    return (
      <NpsSurveyBlock
        block={block}
        config={config}
        user={user}
        onRequireAuth={onRequireAuth}
        isGuest={isGuest}
      />
    )
  }

  // -------------------------------------------------------------
  // 3. CARD DE CURSO (link /cursos/:slug)
  // -------------------------------------------------------------
  if (block.type === 'course') {
    const slug = config.course_slug || 'informatica-essencial'
    const title = block.title || config.title || 'Curso MudarCurso'
    const desc =
      config.description || 'Formação profissional prática com certificado válido em todo Brasil.'
    const cover = config.cover_image || 'https://img.usecurling.com/p/800/450?q=education%20course'
    const accent = config.accent_color || '#7C3AED'

    return (
      <div className="my-6 rounded-3xl border border-violet-100 dark:border-white/10 overflow-hidden bg-card shadow-sm hover:shadow-md transition">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 h-48 md:h-auto relative bg-muted">
            <img src={cover} alt={title} className="w-full h-full object-cover" />
            <div className="absolute top-3 left-3">
              <Badge className="bg-white/90 text-slate-900 font-black shadow-xs">
                Formação Oficial
              </Badge>
            </div>
          </div>
          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  <BookOpen className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Trilha Pedagógica
                </span>
              </div>
              <h4 className="text-lg font-black text-foreground">{title}</h4>
              <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                {desc}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/60">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Acesso Completo
                </span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                  {config.price ? `R$ ${Number(config.price).toFixed(2)}` : 'Incluso na Matrícula'}
                </span>
              </div>

              <Link to={`/cursos/${slug}`}>
                <Button
                  size="sm"
                  style={{ backgroundColor: accent }}
                  className="rounded-xl text-xs font-bold text-white shadow-xs gap-1.5 hover:opacity-90"
                >
                  Ver Detalhes do Curso <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // -------------------------------------------------------------
  // 4. CARD DE INDICAÇÃO (Amigos & Embaixador)
  // -------------------------------------------------------------
  if (block.type === 'referral') {
    const title = block.title || config.title || 'Indique Amigos e Ganhe Recompensas'
    const desc =
      config.description ||
      'Compartilhe seu código de indicação, acumule XP e desbloqueie bolsas de estudo.'
    const reward = config.reward_text || 'Ganhe +100 XP por amigo ativo'
    const actionLabel = config.action_label || 'Acessar Programa de Indicação'

    return (
      <div className="my-6 p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white shadow-lg space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
              <Share2 className="h-3 w-3" /> Programa Embaixador
            </span>
            <h4 className="text-lg sm:text-xl font-black">{title}</h4>
            <p className="text-xs sm:text-sm text-violet-100 max-w-xl leading-relaxed">{desc}</p>
          </div>
          <span className="hidden sm:flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-xs text-white shrink-0">
            <Award className="h-6 w-6" />
          </span>
        </div>

        <div className="p-3 rounded-2xl bg-black/20 backdrop-blur-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="font-bold text-violet-100 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
            {reward}
          </span>
          <Link to="/comunidade/indicacoes" className="w-full sm:w-auto">
            <Button
              size="sm"
              className="w-full sm:w-auto rounded-xl bg-white text-violet-700 hover:bg-violet-50 font-black text-xs shadow-xs"
            >
              {actionLabel}
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  // -------------------------------------------------------------
  // 5. IFRAME SEGURO / EMBED INCORPORADO (YouTube, Vimeo, Spotify, Instagram, TikTok, X, Canva, CodePen, etc.)
  // -------------------------------------------------------------
  if (block.type === 'iframe_tool' || block.type === 'embed') {
    const rawInput = block.url || config.url || block.content || ''
    const title = block.title || config.title || 'Conteúdo Incorporado'
    const height = config.height || 480
    const desc = config.description || ''

    const embedResult = convertCommonLinkToNativeEmbed(rawInput, title)

    return (
      <div className="my-6 rounded-3xl border border-violet-200/80 dark:border-violet-900/60 overflow-hidden bg-card shadow-sm hover:shadow-md transition space-y-2">
        <div className="px-4 py-3 border-b border-border/70 bg-violet-50/40 dark:bg-zinc-900/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <div>
              <h5 className="text-xs font-black text-foreground flex items-center gap-2">
                <span>{embedResult ? embedResult.providerLabel : title}</span>
                {embedResult?.cardNativePreview?.badge && (
                  <Badge variant="outline" className="text-[9px] py-0 h-4 border-violet-300">
                    {embedResult.cardNativePreview.badge}
                  </Badge>
                )}
              </h5>
              {desc && <p className="text-[10px] text-muted-foreground">{desc}</p>}
            </div>
          </div>
          {rawInput && (
            <a
              href={rawInput.startsWith('http') ? rawInput : '#'}
              target="_blank"
              rel="noreferrer noopener"
              className="text-[11px] font-bold text-violet-600 hover:underline flex items-center gap-1"
            >
              Abrir Fonte <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {embedResult ? (
          <div className="p-3">
            <div
              className="rounded-2xl overflow-hidden border border-border/60 bg-black/5"
              dangerouslySetInnerHTML={{ __html: embedResult.iframeHtml }}
            />
            {embedResult.cardNativePreview?.description && (
              <p className="text-[11px] text-muted-foreground mt-2 px-1">
                {embedResult.cardNativePreview.description}
              </p>
            )}
          </div>
        ) : (
          <div
            className="relative w-full bg-muted/10 overflow-hidden"
            style={{ minHeight: height }}
          >
            <iframe
              src={rawInput}
              title={title}
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
              className="w-full border-0"
              style={{ height: `${height}px` }}
              loading="lazy"
            />
          </div>
        )}
      </div>
    )
  }

  // -------------------------------------------------------------
  // 6. BLOCO DE IMAGEM INLINE
  // -------------------------------------------------------------
  if (block.type === 'image') {
    const imgUrl = block.url || config.url || ''
    if (!imgUrl) return null
    const caption = block.caption || config.caption || block.title || ''

    return (
      <figure className="my-4 overflow-hidden rounded-2xl border border-violet-100 bg-black/5 dark:border-white/10 dark:bg-black/30">
        <img
          src={imgUrl}
          alt={caption || 'Imagem do post'}
          className="max-h-[500px] w-full object-contain mx-auto"
          loading="lazy"
        />
        {caption && (
          <figcaption className="bg-muted/40 p-2.5 text-center text-xs text-muted-foreground font-medium">
            {caption}
          </figcaption>
        )}
      </figure>
    )
  }

  return null
}

// ----------------------------------------------------------------------------
// Subcomponente: Enquete Inline com votos reais em poll_votes
// ----------------------------------------------------------------------------
function QuizPollBlock({
  block,
  config,
  user,
  onRequireAuth,
  isGuest,
}: {
  block: PostBlockItem
  config: any
  user: any
  onRequireAuth?: () => void
  isGuest: boolean
}) {
  const pollId = config.poll_id || `poll-${block.id}`
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [hasVoted, setHasVoted] = useState(false)
  const [voting, setVoting] = useState(false)
  const [votesCount, setVotesCount] = useState<Record<string, number>>({})
  const [totalVotes, setTotalVotes] = useState(0)

  const defaultOptions = [
    { id: 'opt-1', text: 'Concordo plenamente e já aplico na minha rotina' },
    { id: 'opt-2', text: 'Estou aprendendo agora e achei muito útil' },
    { id: 'opt-3', text: 'Gostaria de ver uma aula prática detalhada sobre isso' },
  ]

  const options: Array<{ id: string; text: string }> =
    Array.isArray(config.options) && config.options.length > 0 ? config.options : defaultOptions

  useEffect(() => {
    let isMounted = true
    async function checkVote() {
      try {
        if (user?.id) {
          const vote = await getPollVote(pollId, user.id)
          if (isMounted && vote) {
            setSelectedOption(vote.option_id)
            setHasVoted(true)
          }
        }
        const all = await listPollVotes(pollId)
        if (isMounted && all.length > 0) {
          const tally: Record<string, number> = {}
          all.forEach((v) => {
            tally[v.option_id] = (tally[v.option_id] || 0) + 1
          })
          setVotesCount(tally)
          setTotalVotes(all.length)
        }
      } catch {
        // voto não registrado ainda
      }
    }
    checkVote()
    return () => {
      isMounted = false
    }
  }, [pollId, user?.id])

  const handleVote = async (optId: string, optText: string) => {
    if (isGuest || !user) {
      if (onRequireAuth) {
        onRequireAuth()
      } else {
        toast.info('Cadastre-se gratuitamente para registrar seu voto na enquete!')
      }
      return
    }

    setVoting(true)
    try {
      await submitPollVote({
        poll_id: pollId,
        option_id: optId,
        option_text: optText,
      })
      setSelectedOption(optId)
      setHasVoted(true)
      setVotesCount((prev) => ({ ...prev, [optId]: (prev[optId] || 0) + 1 }))
      setTotalVotes((prev) => prev + 1)
      toast.success('Seu voto foi registrado com sucesso! +10 XP')
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar voto.')
    } finally {
      setVoting(false)
    }
  }

  return (
    <div className="my-6 p-5 sm:p-6 rounded-3xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-b from-violet-50/40 via-card to-card dark:from-violet-950/20 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
            <Vote className="h-4 w-4" />
          </span>
          <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
            Enquete Interativa
          </span>
        </div>
        <span className="text-[11px] font-bold text-muted-foreground">
          {totalVotes} {totalVotes === 1 ? 'voto' : 'votos'}
        </span>
      </div>

      <div>
        <h4 className="text-base sm:text-lg font-black text-foreground">
          {block.title || config.title || 'Participe da votação da comunidade'}
        </h4>
        {config.description && (
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{config.description}</p>
        )}
      </div>

      <div className="space-y-2.5 pt-1">
        {options.map((opt) => {
          const isSelected = selectedOption === opt.id
          const count = votesCount[opt.id] || 0
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0

          return (
            <button
              key={opt.id}
              type="button"
              disabled={voting}
              onClick={() => handleVote(opt.id, opt.text)}
              className={`w-full text-left p-3.5 rounded-2xl border transition relative overflow-hidden group ${
                isSelected
                  ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/40 shadow-xs'
                  : 'border-border hover:border-violet-300 dark:hover:border-violet-800 bg-card'
              }`}
            >
              {hasVoted && (
                <div
                  className="absolute inset-y-0 left-0 bg-violet-500/15 dark:bg-violet-400/10 pointer-events-none transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              )}
              <div className="flex items-center justify-between gap-3 relative z-10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-muted-foreground'
                    }`}
                  >
                    {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                  <span className="text-xs font-bold text-foreground line-clamp-2">{opt.text}</span>
                </div>
                {hasVoted && (
                  <span className="text-xs font-mono font-black text-violet-700 dark:text-violet-300 shrink-0">
                    {pct}%
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {!user && (
        <p className="text-[11px] text-muted-foreground italic text-center pt-1">
          Visitante: clique em uma opção para fazer login ou criar conta e votar.
        </p>
      )}
    </div>
  )
}

// ----------------------------------------------------------------------------
// Subcomponente: NPS Survey Inline com salvamento real em nps_responses
// ----------------------------------------------------------------------------
function NpsSurveyBlock({
  block,
  config,
  user,
  onRequireAuth,
  isGuest,
}: {
  block: PostBlockItem
  config: any
  user: any
  onRequireAuth?: () => void
  isGuest: boolean
}) {
  const surveyId = config.survey_id || block.id
  const [selectedScore, setSelectedScore] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let isMounted = true
    async function checkResponse() {
      try {
        const storedGuestId = !user?.id
          ? localStorage.getItem('mc_visitor_id') || undefined
          : undefined
        const res = await getUserNpsResponse(surveyId, user?.id, storedGuestId)
        if (isMounted && res) {
          setSelectedScore(res.score)
          setSubmitted(true)
        }
      } catch {
        // ainda não respondeu
      }
    }
    checkResponse()
    return () => {
      isMounted = false
    }
  }, [surveyId, user?.id])

  const handleSubmit = async (score: number) => {
    setSelectedScore(score)
    setSubmitting(true)
    try {
      let visitorId = ''
      if (!user?.id) {
        visitorId =
          localStorage.getItem('mc_visitor_id') || `v_${Math.random().toString(36).slice(2, 9)}`
        localStorage.setItem('mc_visitor_id', visitorId)
      }

      await submitNpsResponse({
        survey: surveyId,
        score,
        feedback,
        visitor_identifier: visitorId || undefined,
      })

      setSubmitted(true)
      toast.success('Obrigado pela sua avaliação! Sua opinião ajuda a melhorar a comunidade.')
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar avaliação.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="my-6 p-5 sm:p-6 rounded-3xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-br from-purple-50/40 via-card to-pink-50/20 dark:from-purple-950/20 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-pink-600 text-white shadow-xs">
            <BarChart3 className="h-4 w-4" />
          </span>
          <span className="text-xs font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
            Pesquisa de Satisfação NPS
          </span>
        </div>
        <span className="text-[11px] font-bold text-muted-foreground">
          Nota média: {config.avg_score || 9.5} / 10
        </span>
      </div>

      <div>
        <h4 className="text-base sm:text-lg font-black text-foreground">
          {block.title || config.title || 'Como você avalia a comunidade?'}
        </h4>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
          {config.question ||
            'De 0 a 10, qual a probabilidade de você recomendar a MudarCurso para colegas?'}
        </p>
      </div>

      {submitted ? (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-center space-y-1">
          <CheckCircle2 className="h-6 w-6 text-emerald-600 mx-auto" />
          <h5 className="text-sm font-black text-emerald-700 dark:text-emerald-300">
            Avaliação registrada: Nota {selectedScore} / 10
          </h5>
          <p className="text-xs text-muted-foreground">
            Agradecemos a sua contribuição para continuarmos aperfeiçoando o Portal!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Escala 0 a 10 */}
          <div className="grid grid-cols-11 gap-1 sm:gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
              const isSelected = selectedScore === num
              return (
                <button
                  key={num}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit(num)}
                  className={`h-9 sm:h-11 rounded-xl font-black text-xs transition flex items-center justify-center border ${
                    isSelected
                      ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                      : num >= 9
                        ? 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                        : num >= 7
                          ? 'border-amber-200 bg-amber-50/50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300'
                          : 'border-rose-200 bg-rose-50/50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
                  }`}
                >
                  {num}
                </button>
              )
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground px-1">
            <span>Pouco provável (0)</span>
            <span>Neutro (7-8)</span>
            <span>Muito provável (9-10)</span>
          </div>
        </div>
      )}
    </div>
  )
}
