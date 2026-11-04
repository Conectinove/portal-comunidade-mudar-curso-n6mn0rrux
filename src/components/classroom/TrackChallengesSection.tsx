// src/components/classroom/TrackChallengesSection.tsx
import React, { useEffect, useState } from 'react'
import {
  Trophy,
  CheckCircle2,
  Sparkles,
  Flame,
  Clock,
  Target,
  Award,
  BookOpen,
  MessageSquare,
  GraduationCap,
  Timer,
  Loader2,
  CalendarCheck,
  Video,
  Radio,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Card } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { recordGamificationEvent } from '@/services/gamificationService'

export interface TrackChallengeItem {
  id: string
  title: string
  description: string
  type:
    | 'lessons_count'
    | 'track_percent'
    | 'quiz_score'
    | 'typing_speed'
    | 'course_completion'
    | 'feed_posts'
    | 'streak_days'
    | 'study_hours'
    | 'event_attendance'
    | 'event_live_participate'
    | 'event_rsvp'
    | 'general'
  target_value: number
  xp_reward: number
  badge_label?: string
  unit_label?: string
  active?: boolean
  deadline_days?: number
  track?: string
}

interface TrackChallengesSectionProps {
  trackId?: string
  trackTitle?: string
  trackProgressPercent?: number
  completedLessonsCount?: number
  quizBestScore?: number
  typingBestWpm?: number
  completedCoursesCount?: number
  feedPostsCount?: number
  currentStreak?: number
  studyHours?: number
  onRewardClaimed?: (xp: number) => void
}

export const TrackChallengesSection: React.FC<TrackChallengesSectionProps> = ({
  trackId,
  trackTitle = 'Trilha Ativa',
  trackProgressPercent = 0,
  completedLessonsCount = 0,
  quizBestScore = 80,
  typingBestWpm = 45,
  completedCoursesCount = 0,
  feedPostsCount,
  currentStreak,
  studyHours,
  onRewardClaimed,
}) => {
  const { toast } = useToast()
  const [challenges, setChallenges] = useState<TrackChallengeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [claimingId, setClaimingId] = useState<string | null>(null)
  const [claimedMap, setClaimedMap] = useState<Record<string, boolean>>({})

  // Métricas dinâmicas adicionais buscadas do usuário caso não passadas por prop
  const [userStreak, setUserStreak] = useState(currentStreak ?? 0)
  const [userPosts, setUserPosts] = useState(feedPostsCount ?? 0)
  const [userHours, setUserHours] = useState(studyHours ?? 0)

  // Métricas de eventos do aluno (presenças, lives participadas, rsvp)
  const [eventAttendances, setEventAttendances] = useState(0)
  const [eventLiveParticipations, setEventLiveParticipations] = useState(0)
  const [eventRsvps, setEventRsvps] = useState(0)

  useEffect(() => {
    let isMounted = true
    const currentUserId = pb.authStore.record?.id
    if (!currentUserId) return

    async function fetchUserExtras() {
      try {
        // Ofensiva do usuário
        if (currentStreak === undefined) {
          const u = await pb
            .collection('users')
            .getOne(currentUserId)
            .catch(() => null)
          if (isMounted && u) setUserStreak(Number(u.streak || 0))
        }
        // Posts no feed
        if (feedPostsCount === undefined) {
          const p = await pb
            .collection('posts')
            .getList(1, 1, {
              filter: `author = "${currentUserId}"`,
            })
            .catch(() => ({ totalItems: 0 }))
          if (isMounted) setUserPosts(p.totalItems || 0)
        }
        // Horas estimadas
        if (studyHours === undefined) {
          const estimatedHours = Math.max(1, Math.round((completedLessonsCount * 45) / 60))
          if (isMounted) setUserHours(estimatedHours)
        }

        // Métricas de Eventos e Presenças
        const [attRes, liveRes, eventsRes, commEventsRes] = await Promise.allSettled([
          // Presenças registradas na chamada
          pb.collection('attendance_records').getList(1, 1, {
            filter: `user = "${currentUserId}" && (status = "present" || status = "late")`,
          }),
          // Participação em aulas/salas ao vivo
          pb.collection('live_room_events').getList(1, 1, {
            filter: `user = "${currentUserId}"`,
          }),
          // Eventos gerais da comunidade com RSVP/presença
          pb.collection('events').getFullList({
            filter: `attendees ~ "${currentUserId}"`,
            fields: 'id,type',
          }),
          // Eventos adicionais da comunidade
          pb.collection('community_events').getFullList({
            filter: `attendee_ids ~ "${currentUserId}"`,
            fields: 'id',
          }),
        ])

        if (!isMounted) return

        const attCount = attRes.status === 'fulfilled' ? attRes.value.totalItems || 0 : 0
        const liveCount = liveRes.status === 'fulfilled' ? liveRes.value.totalItems || 0 : 0
        const eventsAttList = eventsRes.status === 'fulfilled' ? eventsRes.value : []
        const commEventsList = commEventsRes.status === 'fulfilled' ? commEventsRes.value : []

        // Total de RSVPs / confirmações de presença (eventos onde o aluno consta na lista de inscritos)
        const totalRsvps = eventsAttList.length + commEventsList.length

        // Eventos do tipo Live ou Workshop participados
        const eventsLiveCount = eventsAttList.filter((e: any) => {
          const t = String(e.type || '').toLowerCase()
          return t.includes('live') || t.includes('workshop')
        }).length

        // Presenças totais: registros de presença em chamada + presenças em eventos
        setEventAttendances(attCount + eventsAttList.length)

        // Participação ao vivo: sessões de live_room_events + eventos tipo Live
        setEventLiveParticipations(liveCount + eventsLiveCount)

        // Inscrições/RSVP em eventos
        setEventRsvps(totalRsvps)
      } catch {
        /* fallback silencioso */
      }
    }
    fetchUserExtras()
    return () => {
      isMounted = false
    }
  }, [currentStreak, feedPostsCount, studyHours, completedLessonsCount])

  // Carrega desafios do banco e estado de resgate local
  useEffect(() => {
    let isMounted = true

    async function loadData() {
      try {
        setLoading(true)
        const filter = trackId
          ? `active = true && (track = "" || track = "${trackId}")`
          : 'active = true'
        const records = await pb
          .collection('track_challenges')
          .getList<TrackChallengeItem>(1, 20, {
            filter,
            sort: 'target_value',
          })
          .catch(() => ({ items: [] }))

        if (!isMounted) return

        if (records.items.length > 0) {
          setChallenges(records.items)
        } else {
          // Fallback resiliente
          setChallenges([
            {
              id: 'seed-1',
              title: 'Arrancada Inicial: 3 Aulas em 7 Dias',
              description: 'Conclua pelo menos 3 aulas da sua trilha para engatar o ritmo.',
              type: 'lessons_count',
              target_value: 3,
              xp_reward: 120,
              badge_label: 'Arrancada de Ouro',
              unit_label: 'aulas',
            },
            {
              id: 'seed-2',
              title: 'Meio Caminho Andado: 50% da Trilha',
              description: 'Alcance 50% de progresso acumulado na trilha de aprendizado.',
              type: 'track_percent',
              target_value: 50,
              xp_reward: 200,
              badge_label: 'Foco Intermediário',
              unit_label: '% da trilha',
            },
            {
              id: 'seed-3',
              title: 'Mestre da Avaliação: 70% em Simulado',
              description: 'Obtenha 70% ou mais de aproveitamento em um simulado.',
              type: 'quiz_score',
              target_value: 70,
              xp_reward: 150,
              badge_label: 'Gabarito da Trilha',
              unit_label: '% de acerto',
            },
            {
              id: 'seed-4',
              title: 'Velocidade Prática: 40 WPM no Teclado',
              description: 'Atinja 40 WPM ou mais em treinos de digitação.',
              type: 'typing_speed',
              target_value: 40,
              xp_reward: 100,
              badge_label: 'Agilidade Digital',
              unit_label: 'WPM',
            },
          ])
        }

        // Carregar resgates do localStorage
        const userId = pb.authStore.record?.id || 'guest'
        const storageKey = `track_challenges_claimed_${userId}`
        const saved = localStorage.getItem(storageKey)
        if (saved) {
          try {
            setClaimedMap(JSON.parse(saved))
          } catch {
            /* intentionally ignored */
          }
        }
      } catch (err) {
        console.warn('Erro ao carregar desafios de trilha:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadData()
    return () => {
      isMounted = false
    }
  }, [trackId])

  // Calcula o progresso real atual de cada desafio
  const getChallengeProgress = (
    ch: TrackChallengeItem,
  ): { current: number; percent: number; isCompleted: boolean } => {
    let current = 0
    switch (ch.type) {
      case 'lessons_count':
        current = completedLessonsCount
        break
      case 'track_percent':
        current = trackProgressPercent
        break
      case 'quiz_score':
        current = quizBestScore
        break
      case 'typing_speed':
        current = typingBestWpm
        break
      case 'course_completion':
        current = completedCoursesCount
        break
      case 'feed_posts':
        current = feedPostsCount !== undefined ? feedPostsCount : userPosts
        break
      case 'streak_days':
        current = currentStreak !== undefined ? currentStreak : userStreak
        break
      case 'study_hours':
        current = studyHours !== undefined ? studyHours : userHours
        break
      case 'event_attendance':
        current = eventAttendances
        break
      case 'event_live_participate':
        current = eventLiveParticipations
        break
      case 'event_rsvp':
        current = eventRsvps
        break
      default:
        current = completedLessonsCount
    }

    const percent = Math.min(100, Math.round((current / (ch.target_value || 1)) * 100))
    const isCompleted = current >= ch.target_value
    return { current, percent, isCompleted }
  }

  // Resgate de XP do desafio
  const handleClaimReward = async (ch: TrackChallengeItem) => {
    const claimKey = `${ch.id}_${trackId || 'global'}`
    if (claimedMap[claimKey]) return

    setClaimingId(ch.id)
    try {
      const xp = ch.xp_reward || 100
      const userId = pb.authStore.record?.id

      if (userId) {
        await recordGamificationEvent({
          userId,
          tipo: 'curso_concluido',
          pontos: xp,
          metadata: {
            challenge_id: ch.id,
            challenge_title: ch.title,
            track_id: trackId,
            badge_label: ch.badge_label,
            is_track_challenge: true,
          },
          force: true,
        }).catch(() => null)
      }

      const nextMap = { ...claimedMap, [claimKey]: true }
      setClaimedMap(nextMap)
      const storageKey = `track_challenges_claimed_${userId || 'guest'}`
      localStorage.setItem(storageKey, JSON.stringify(nextMap))

      toast({
        title: `+${xp} XP Resgatados! 🎉`,
        description: `Parabéns por concluir o desafio "${ch.title}"! Insígnia "${ch.badge_label || 'Conquistador'}" liberada.`,
      })

      // Disparo de rastreamento de anúncios (Google Ads, Meta Pixel, etc.)
      try {
        const { multiPlatformAdsService } = await import('@/services/multiPlatformAdsService')
        await multiPlatformAdsService.trackChallengeClaimed({
          challengeId: ch.id,
          challengeTitle: ch.title,
          xp,
          trackId,
        })
      } catch {
        /* ignore ads tracking errors */
      }

      onRewardClaimed?.(xp)
    } finally {
      setClaimingId(null)
    }
  }

  return (
    <Card className="p-5 sm:p-6 rounded-3xl border border-violet-200/80 dark:border-violet-900/40 bg-linear-to-br from-violet-50/50 via-card to-purple-50/30 dark:from-violet-950/20 dark:via-card dark:to-purple-950/10 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/50 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-linear-to-tr from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-foreground tracking-tight">
                Desafios da Trilha de Aprendizado
              </h3>
              <Badge className="bg-amber-500 text-white font-extrabold text-[10px]">XP Extra</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Metas dinâmicas de aceleração calculadas com seu progresso real em {trackTitle}.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
          <Flame className="w-4 h-4 text-orange-500 animate-pulse" />
          <span>Complete e resgate recompensas instantâneas</span>
        </div>
      </div>

      {loading ? (
        <div className="py-8 flex items-center justify-center text-xs text-muted-foreground gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
          Carregando desafios da trilha...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {challenges.map((ch) => {
            const { current, percent, isCompleted } = getChallengeProgress(ch)
            const claimKey = `${ch.id}_${trackId || 'global'}`
            const isClaimed = Boolean(claimedMap[claimKey])
            const isClaiming = claimingId === ch.id

            return (
              <div
                key={ch.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                  isCompleted
                    ? isClaimed
                      ? 'border-emerald-200 dark:border-emerald-950/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 shadow-xs'
                    : 'border-border/70 bg-card hover:border-violet-300 dark:hover:border-violet-700'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                        {ch.type === 'lessons_count' && <BookOpen className="w-3.5 h-3.5" />}
                        {ch.type === 'track_percent' && <Target className="w-3.5 h-3.5" />}
                        {ch.type === 'quiz_score' && <Award className="w-3.5 h-3.5" />}
                        {ch.type === 'typing_speed' && <Sparkles className="w-3.5 h-3.5" />}
                        {ch.type === 'course_completion' && (
                          <GraduationCap className="w-3.5 h-3.5" />
                        )}
                        {ch.type === 'feed_posts' && <MessageSquare className="w-3.5 h-3.5" />}
                        {ch.type === 'streak_days' && (
                          <Flame className="w-3.5 h-3.5 text-orange-500" />
                        )}
                        {ch.type === 'study_hours' && <Timer className="w-3.5 h-3.5" />}
                        {ch.type === 'event_attendance' && (
                          <CalendarCheck className="w-3.5 h-3.5 text-blue-500" />
                        )}
                        {ch.type === 'event_live_participate' && (
                          <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                        )}
                        {ch.type === 'event_rsvp' && (
                          <Video className="w-3.5 h-3.5 text-violet-500" />
                        )}
                        {ch.type === 'general' && <Trophy className="w-3.5 h-3.5" />}
                      </span>
                      <h4 className="text-xs font-black text-foreground leading-snug">
                        {ch.title}
                      </h4>
                    </div>

                    <Badge
                      className={`text-[10px] font-black shrink-0 ${
                        isCompleted
                          ? isClaimed
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-500 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {isCompleted
                        ? isClaimed
                          ? 'Concluído'
                          : 'Pronto p/ Resgatar!'
                        : 'Em Andamento'}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">{ch.description}</p>

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-muted-foreground">Progresso</span>
                      <span className="text-foreground">
                        {current} / {ch.target_value} {ch.unit_label || ''} ({percent}%)
                      </span>
                    </div>
                    <Progress value={percent} className="h-2 rounded-full" />
                  </div>
                </div>

                <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>+{ch.xp_reward} XP</span>
                    {ch.badge_label && (
                      <span className="text-[10px] text-muted-foreground font-medium hidden sm:inline">
                        • {ch.badge_label}
                      </span>
                    )}
                  </div>

                  {isCompleted ? (
                    isClaimed ? (
                      <Button
                        size="sm"
                        disabled
                        variant="ghost"
                        className="h-7 text-xs font-bold text-emerald-600 dark:text-emerald-400 gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Resgatado
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleClaimReward(ch)}
                        disabled={isClaiming}
                        className="h-7 text-xs font-extrabold bg-linear-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 shadow-sm animate-pulse"
                      >
                        {isClaiming ? (
                          <Loader2 className="w-3 h-3 animate-spin mr-1" />
                        ) : (
                          <Sparkles className="w-3 h-3 mr-1" />
                        )}
                        Resgatar +{ch.xp_reward} XP
                      </Button>
                    )
                  ) : (
                    <span className="text-[11px] text-muted-foreground font-medium">
                      Faltam {Math.max(0, ch.target_value - current)} {ch.unit_label || ''}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
