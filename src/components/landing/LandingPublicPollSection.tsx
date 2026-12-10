// src/components/landing/LandingPublicPollSection.tsx
// Bloco de enquete da landing pública /lp/:slug.
// Reutiliza o mesmo mecanismo de votação da landing do curso (/cursos/:slug):
// coleção poll_votes com poll_id/option_id/option_text via listPollVotes/submitPollVote.
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Vote, Check, Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import pb from '@/lib/pocketbase/client'
import { listPollVotes, submitPollVote } from '@/services/community'
import type { CourseLandingPageConfig } from '@/types/community'

interface LandingPublicPollSectionProps {
  landingId: string
  landingSlug: string
  pollConfig: CourseLandingPageConfig['poll_config']
  accentColor: string
}

export default function LandingPublicPollSection({
  landingId,
  landingSlug,
  pollConfig,
  accentColor,
}: LandingPublicPollSectionProps) {
  const pollId = `landing_poll_${landingSlug}`
  const [pollVotesMap, setPollVotesMap] = useState<Record<string, number>>({})
  const [totalPollVotes, setTotalPollVotes] = useState(0)
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const [hasVoted, setHasVoted] = useState(false)
  const [isVoting, setIsVoting] = useState(false)
  const [isLoadingVotes, setIsLoadingVotes] = useState(true)

  const isAuthenticated = Boolean(pb.authStore.record?.id)

  useEffect(() => {
    let isMounted = true
    setIsLoadingVotes(true)
    try {
      listPollVotes(pollId)
        .then((votes) => {
          if (!isMounted) return
          const counts: Record<string, number> = {}
          votes.forEach((v) => {
            counts[v.option_id] = (counts[v.option_id] || 0) + 1
          })
          setPollVotesMap(counts)
          setTotalPollVotes(votes.length)
          const currentUserId = pb.authStore.record?.id
          if (currentUserId && votes.some((v) => v.user === currentUserId)) {
            setHasVoted(true)
          }
        })
        .catch(() => {
          /* sem votos ainda — silencioso */
        })
        .finally(() => {
          if (isMounted) setIsLoadingVotes(false)
        })
    } catch {
      if (isMounted) setIsLoadingVotes(false)
    }
    return () => {
      isMounted = false
    }
  }, [pollId])

  if (!pollConfig?.enabled) return null

  const choices = (pollConfig.choices || []).filter((c) => c?.text?.trim?.())
  if (!pollConfig.question?.trim() || choices.length === 0) return null

  const handleVote = async (optionId: string, optionText: string) => {
    if (!isAuthenticated) return
    try {
      setIsVoting(true)
      setSelectedOptionId(optionId)
      await submitPollVote({
        poll_id: pollId,
        option_id: optionId,
        option_text: optionText,
        course_slug: landingSlug,
      })
      setPollVotesMap((prev) => ({
        ...prev,
        [optionId]: (prev[optionId] || 0) + 1,
      }))
      setTotalPollVotes((prev) => prev + 1)
      setHasVoted(true)
      toast.success('Voto registrado! Obrigado por participar da enquete.')
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível registrar seu voto.')
    } finally {
      setIsVoting(false)
    }
  }

  return (
    <section
      id="enquete"
      className="max-w-2xl mx-auto p-7 sm:p-10 rounded-3xl bg-white border-2 border-violet-200 shadow-2xl space-y-6"
      aria-labelledby="lp-poll-title"
    >
      <div className="text-center space-y-2">
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white"
          style={{ backgroundColor: accentColor }}
        >
          <Vote className="h-3 w-3" />
          {pollConfig.title || 'Enquete'}
        </span>
        <h3 id="lp-poll-title" className="text-2xl font-black text-violet-950">
          {pollConfig.question}
        </h3>
        <p className="text-xs text-violet-800/80">
          {isLoadingVotes
            ? 'Carregando resultados...'
            : `Participe da votação. Total de votos computados: ${totalPollVotes}`}
        </p>
      </div>

      {!isAuthenticated && (
        <div className="p-5 rounded-2xl bg-violet-50 border border-violet-200 text-center space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center mx-auto">
            <LogIn className="h-5 w-5" />
          </div>
          <p className="text-xs font-bold text-violet-950">
            Faça login na Comunidade para votar na enquete.
          </p>
          <Link to="/login">
            <Button
              size="sm"
              className="rounded-xl text-xs font-black text-white shadow-md"
              style={{ backgroundColor: accentColor }}
            >
              <LogIn className="h-3.5 w-3.5 mr-1" />
              Entrar na Comunidade
            </Button>
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {choices.map((choice) => {
          const votesCount = pollVotesMap[choice.id] || 0
          const percent = totalPollVotes > 0 ? Math.round((votesCount / totalPollVotes) * 100) : 0
          const isSelected = selectedOptionId === choice.id

          return (
            <button
              key={choice.id}
              type="button"
              disabled={!isAuthenticated || isVoting || hasVoted}
              onClick={() => handleVote(choice.id, choice.text)}
              className={`w-full p-4 rounded-2xl border text-left transition-all relative overflow-hidden group ${
                isSelected
                  ? 'border-violet-500 bg-violet-50 shadow-md ring-2 ring-violet-500/40'
                  : 'border-violet-100 bg-white hover:border-violet-300'
              } ${!isAuthenticated || hasVoted ? 'cursor-default' : ''}`}
              aria-label={`Votar na opção: ${choice.text}`}
            >
              <div
                className="absolute left-0 top-0 bottom-0 rounded-2xl transition-all duration-500 pointer-events-none opacity-20"
                style={{ width: `${percent}%`, backgroundColor: accentColor }}
              />

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'text-white border-transparent'
                        : 'border-violet-300 group-hover:border-violet-500'
                    }`}
                    style={isSelected ? { backgroundColor: accentColor } : undefined}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-violet-950">
                    {choice.text}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-black" style={{ color: accentColor }}>
                    {percent}%
                  </span>
                  <span className="text-[10px] text-muted-foreground ml-1.5">
                    ({votesCount} {votesCount === 1 ? 'voto' : 'votos'})
                  </span>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {hasVoted && (
        <p className="text-center text-xs text-emerald-600 font-bold flex items-center justify-center gap-1.5">
          <Check className="h-3.5 w-3.5" />
          Seu voto foi registrado. Obrigado por participar!
        </p>
      )}
      {isVoting && (
        <p className="text-center text-xs text-violet-600 font-semibold flex items-center justify-center gap-1.5">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Registrando seu voto...
        </p>
      )}
    </section>
  )
}
