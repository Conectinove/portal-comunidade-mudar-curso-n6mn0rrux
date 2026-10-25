import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Trophy,
  Sparkles,
  Flame,
  Keyboard,
  HelpCircle,
  UserCheck,
  MessageSquare,
  Award,
  Calendar,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  Loader2,
  Crown,
  Share2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { PageHeader, Surface, EmptyState } from '@/components/community/CommunityUI'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import {
  listActiveChallenges,
  joinChallenge,
  claimChallengeReward,
  type ChallengeWithUserStatus,
  type ChallengeType,
} from '@/services/challengesService'
import { cn } from '@/lib/utils'

export default function Desafios() {
  const { user } = useAuth()
  const [challenges, setChallenges] = useState<ChallengeWithUserStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({})

  const loadChallenges = useCallback(async () => {
    try {
      setLoading(true)
      const data = await listActiveChallenges(user?.id)
      setChallenges(data)
    } catch (err) {
      console.error('Erro ao carregar desafios:', err)
      toast.error('Não foi possível carregar os desafios ativos.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    void loadChallenges()
  }, [loadChallenges])

  const handleJoin = async (challengeId: string) => {
    setActionLoading((prev) => ({ ...prev, [challengeId]: true }))
    try {
      const ok = await joinChallenge(challengeId)
      if (ok) {
        toast.success('Inscrição confirmada! Seu progresso agora será rastreado.')
        await loadChallenges()
      } else {
        toast.error('Não foi possível entrar no desafio.')
      }
    } catch {
      toast.error('Erro ao processar inscrição.')
    } finally {
      setActionLoading((prev) => ({ ...prev, [challengeId]: false }))
    }
  }

  const handleClaim = async (challengeId: string) => {
    setActionLoading((prev) => ({ ...prev, [challengeId]: true }))
    try {
      const res = await claimChallengeReward(challengeId)
      if (res.success) {
        toast.success(res.message)
        await loadChallenges()
      } else {
        toast.error(res.message)
      }
    } catch {
      toast.error('Erro ao resgatar XP do desafio.')
    } finally {
      setActionLoading((prev) => ({ ...prev, [challengeId]: false }))
    }
  }

  const getTypeIcon = (type: ChallengeType) => {
    switch (type) {
      case 'digitacao':
        return <Keyboard className="h-5 w-5 text-indigo-500" />
      case 'streak':
        return <Flame className="h-5 w-5 text-rose-500" />
      case 'quiz':
        return <HelpCircle className="h-5 w-5 text-amber-500" />
      case 'presenca':
        return <UserCheck className="h-5 w-5 text-emerald-500" />
      case 'feed':
        return <MessageSquare className="h-5 w-5 text-pink-500" />
      default:
        return <Trophy className="h-5 w-5 text-violet-500" />
    }
  }

  const getTypeLabel = (type: ChallengeType) => {
    switch (type) {
      case 'digitacao':
        return 'Digitação Lab'
      case 'streak':
        return 'Ofensiva Diária'
      case 'quiz':
        return 'Simulados & Quizzes'
      case 'presenca':
        return 'Presença em Aula'
      case 'feed':
        return 'Comunidade & Feed'
      default:
        return 'Desafio Geral'
    }
  }

  const activeList = challenges.filter((c) => !c.userParticipation?.reward_claimed)
  const completedList = challenges.filter((c) => c.userParticipation?.reward_claimed)

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      <PageHeader
        title="Desafios da Comunidade"
        description="Supere metas práticas, suba no ranking geral e ganhe recompensas imediatas em XP para desbloquear benefícios."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadChallenges}
              disabled={loading}
              className="rounded-xl font-bold border-violet-200 dark:border-violet-800 gap-1.5 h-9"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              Atualizar
            </Button>
            <Button
              asChild
              size="sm"
              className="rounded-xl font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-sm hover:opacity-90 gap-1.5 h-9"
            >
              <Link to="/comunidade/ranking">
                <TrendingUp className="h-3.5 w-3.5" />
                Ver Ranking
              </Link>
            </Button>
          </div>
        }
      />

      {/* Banner de Destaque Violeta Gamificado */}
      <Surface className="relative overflow-hidden p-6 sm:p-8 rounded-[28px] border-violet-200/80 dark:border-violet-900/40 bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 text-white shadow-lg">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-xs font-black uppercase tracking-wider text-violet-100">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Gamificação & Temporada Ativa
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Desafios Práticos com Recompensas em XP
          </h2>
          <p className="text-sm text-violet-100 leading-relaxed">
            Participe dos desafios semanais e mensais. Cada meta concluída valida seu aprendizado
            prático e gera pontos atômicos no seu extrato de XP do Portal MudarCurso.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-bold text-violet-100">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              Rastreamento automático das suas ações
            </span>
            <span className="flex items-center gap-1.5">
              <Crown className="h-4 w-4 text-amber-300" />
              Recompensas diretas no seu saldo
            </span>
          </div>
        </div>
        <div className="absolute right-4 -bottom-6 opacity-15 pointer-events-none hidden md:block">
          <Trophy className="w-64 h-64 text-white" />
        </div>
      </Surface>

      {/* Lista de Desafios Ativos */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-violet-600" />
            <h3 className="text-lg font-black tracking-tight">Desafios em Andamento</h3>
          </div>
          <Badge variant="outline" className="border-violet-200 text-violet-700 font-bold">
            {activeList.length} disponíveis
          </Badge>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card/60 animate-pulse p-6 space-y-4"
              >
                <div className="h-6 w-24 bg-muted rounded-full" />
                <div className="h-8 w-3/4 bg-muted rounded-xl" />
                <div className="h-16 w-full bg-muted rounded-xl" />
                <div className="h-10 w-full bg-muted rounded-xl" />
              </div>
            ))}
          </div>
        ) : activeList.length === 0 ? (
          <EmptyState
            title="Nenhum desafio ativo no momento"
            description="Novos desafios semanais e mensais serão publicados em breve pela equipe pedagógica."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeList.map((ch) => {
              const isLoadingThis = actionLoading[ch.id] || false
              const isClaimed = Boolean(ch.userParticipation?.reward_claimed)
              const isReadyToClaim = ch.isCompleted && !isClaimed

              return (
                <Surface
                  key={ch.id}
                  className={cn(
                    'p-5 sm:p-6 rounded-[24px] border flex flex-col justify-between transition-all hover:shadow-md relative overflow-hidden',
                    ch.isCompleted
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/10'
                      : 'border-violet-100 dark:border-violet-900/40 bg-card',
                  )}
                >
                  <div className="space-y-3.5">
                    {/* Top Tag & XP */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/40">
                          {getTypeIcon(ch.type)}
                        </div>
                        <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                          {getTypeLabel(ch.type)}
                        </span>
                      </div>
                      <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-xs px-2.5 py-0.5 rounded-full shadow-2xs">
                        +{ch.xp_reward} XP
                      </Badge>
                    </div>

                    {/* Título e Descrição */}
                    <div>
                      <h4 className="text-base font-black text-foreground tracking-tight">
                        {ch.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {ch.description || 'Complete a meta prática para garantir seus pontos.'}
                      </p>
                    </div>

                    {/* Badge Label opcional */}
                    {ch.badge_label && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-violet-100/70 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[11px] font-bold border border-violet-200 dark:border-violet-800">
                        <Award className="h-3.5 w-3.5 text-violet-600" />
                        <span>Selo: {ch.badge_label}</span>
                      </div>
                    )}

                    {/* Prazo */}
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-semibold">
                      <Calendar className="h-3.5 w-3.5 text-violet-500" />
                      <span>
                        Prazo:{' '}
                        {ch.end_date
                          ? new Date(`${ch.end_date}T23:59:59`).toLocaleDateString('pt-BR')
                          : '—'}
                      </span>
                    </div>

                    {/* Barra de Progresso Real */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-muted-foreground">
                          Progresso:{' '}
                          <strong className="text-foreground">
                            {ch.calculatedProgress} / {ch.target_value}{' '}
                            {ch.unit_label || 'atividades'}
                          </strong>
                        </span>
                        <span
                          className={cn(
                            'font-black',
                            ch.isCompleted ? 'text-emerald-600' : 'text-violet-600',
                          )}
                        >
                          {ch.progressPercent}%
                        </span>
                      </div>
                      <Progress
                        value={ch.progressPercent}
                        className={cn(
                          'h-2.5 rounded-full bg-violet-100 dark:bg-violet-950/60',
                          ch.isCompleted && '[&>div]:bg-emerald-500',
                        )}
                      />
                    </div>
                  </div>

                  {/* Ação Botão */}
                  <div className="pt-5 mt-2 border-t border-violet-100 dark:border-violet-900/40">
                    {isReadyToClaim ? (
                      <Button
                        onClick={() => handleClaim(ch.id)}
                        disabled={isLoadingThis}
                        className="w-full rounded-xl font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm gap-2 h-10 animate-bounce"
                      >
                        {isLoadingThis ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                        Resgatar +{ch.xp_reward} XP! 🎉
                      </Button>
                    ) : ch.isEnrolled ? (
                      <div className="flex items-center justify-between gap-2">
                        <Button
                          variant="outline"
                          disabled
                          className="flex-1 rounded-xl font-bold text-xs h-9 border-violet-200 text-violet-700 bg-violet-50/50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-violet-600 mr-1.5" />
                          Participando
                        </Button>
                        <Button
                          asChild
                          size="sm"
                          variant="ghost"
                          className="rounded-xl text-xs font-bold text-violet-600 hover:text-violet-700 hover:bg-violet-50 h-9"
                        >
                          <Link
                            to={
                              ch.type === 'digitacao'
                                ? '/typing-lab'
                                : ch.type === 'quiz'
                                  ? '/comunidade/simulado'
                                  : ch.type === 'feed'
                                    ? '/comunidade/feed'
                                    : '/comunidade/sala-de-aula'
                            }
                          >
                            Ir Praticar <ArrowRight className="h-3 w-3 ml-1" />
                          </Link>
                        </Button>
                      </div>
                    ) : (
                      <Button
                        onClick={() => handleJoin(ch.id)}
                        disabled={isLoadingThis}
                        variant="outline"
                        className="w-full rounded-xl font-black border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/40 h-10 gap-2"
                      >
                        {isLoadingThis ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trophy className="h-4 w-4" />
                        )}
                        Participar do Desafio
                      </Button>
                    )}
                  </div>
                </Surface>
              )
            })}
          </div>
        )}
      </div>

      {/* Desafios Concluídos com Selo */}
      {completedList.length > 0 && (
        <div className="space-y-4 pt-6">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-emerald-600" />
            <h3 className="text-lg font-black tracking-tight">Desafios Concluídos & Resgatados</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedList.map((ch) => (
              <Surface
                key={ch.id}
                className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center shrink-0 text-emerald-700 dark:text-emerald-300 font-black">
                    ✓
                  </div>
                  <div className="min-w-0">
                    <p className="font-black text-xs text-foreground truncate">{ch.title}</p>
                    <p className="text-[10px] text-muted-foreground">
                      Prêmio resgatado · +{ch.xp_reward} XP creditados
                    </p>
                  </div>
                </div>
                <Badge className="bg-emerald-600 text-white font-black text-[10px] shrink-0">
                  Selo Conquistado
                </Badge>
              </Surface>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
