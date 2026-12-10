import { useEffect, useState } from 'react'
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crown,
  Flame,
  GraduationCap,
  Layers,
  LineChart,
  LoaderCircle,
  Medal,
  Radio,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

import pb from '@/lib/pocketbase/client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { XpHistoryBarChart } from '@/components/ranking/XpHistoryBarChart'
import { TypingCommunityLeaderboardCard } from '@/components/typing/TypingCommunityLeaderboardCard'
import { useAuth } from '@/contexts/AuthContext'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/lib/utils'
import {
  getMultiDimensionRanking,
  type MultiDimensionRankingData,
  type RankingDimension,
  type RankingPeriod,
} from '@/services/rankingService'
import { listChallengeHallOfFame, listWeeklyQuizRanking } from '@/services/community'
import type { ChallengeHallOfFameItem, QuizWeeklyRankingItem, UserRecord } from '@/types/community'

interface XpRankingPayload {
  items?: XpRankingItem[]
  current_user?: XpRankingItem | null
  current_user_rank?: number | null
  current_user_weekly?: number
  history?: XpHistoryWeek[]
  current_week_start?: string | null
  days?: number
  q?: string
}

// Períodos do filtro da aba XP (hook aceita ?days=7|30|90)
const XP_PERIODS = [
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 90, label: '90 dias' },
] as const

// Semana ISO do histórico de XP vindo do hook (?history=1)
interface XpHistoryWeek {
  week_start: string
  total: number
  is_current: boolean
}

// Item do ranking de XP vindo do hook /backend/v1/xp-ranking
interface XpRankingItem {
  id: string
  position: number | null
  name: string
  avatar: string
  role?: string
  level: number
  streak: number
  xp_total: number
  xp_week: number
}

// Badge dourada de plano Premium (role estudante_premium — src/lib/roles.ts)
function PremiumBadge() {
  return (
    <span
      title="Aluno Premium"
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-[10px] font-black text-amber-950 px-1.5 py-0.2 shadow-sm"
    >
      <Crown className="h-3 w-3" />
      Premium
    </span>
  )
}

export default function Ranking() {
  const { user } = useAuth()

  // Controles de Dimensão e Período (Frente 2)
  const [dimension, setDimension] = useState<RankingDimension>('alunos')
  const [period, setPeriod] = useState<RankingPeriod>('mes_atual')

  // Aba legado / alternativa para simulados da semana e hall da fama
  const [subView, setSubView] = useState<'dimensional' | 'xp' | 'simulados' | 'hall_da_fama'>(
    'dimensional',
  )

  const [multiRanking, setMultiRanking] = useState<MultiDimensionRankingData | null>(null)
  const [quizRanking, setQuizRanking] = useState<QuizWeeklyRankingItem[]>([])
  const [hallOfFame, setHallOfFame] = useState<ChallengeHallOfFameItem[]>([])
  const [loading, setLoading] = useState(true)

  // Aba XP: ranking do hook backend (users tem list/view vazias)
  const [xpRanking, setXpRanking] = useState<XpRankingItem[]>([])
  const [xpCurrentUser, setXpCurrentUser] = useState<XpRankingItem | null>(null)
  const [xpCurrentUserRank, setXpCurrentUserRank] = useState<number | null>(null)
  const [xpHistory, setXpHistory] = useState<XpHistoryWeek[]>([])
  const [xpLoading, setXpLoading] = useState(false)

  // Filtros da aba XP (Frente 4): período (janela de dias) + busca por nome
  const [xpDays, setXpDays] = useState<7 | 30 | 90>(7)
  const [xpSearch, setXpSearch] = useState('')
  const [xpSearchInput, setXpSearchInput] = useState('')

  // Dialog de visitante
  const [guestDialogOpen, setGuestDialogOpen] = useState(false)
  const [guestDialogAction, setGuestDialogAction] = useState<
    'curtir' | 'comentar' | 'publicar' | 'participar' | 'compartilhar'
  >('participar')
  const [guestDialogTitle, setGuestDialogTitle] = useState<string | undefined>()
  const [guestDialogDescription, setGuestDialogDescription] = useState<string | undefined>()

  usePageMeta({
    title: 'Comunidade MudarCurso — Ranking Multi-Dimensional',
    description:
      'Classificação multi-dimensional por Aluno, Turma, Curso e Matrículas, com filtros por período e destaques de pódio.',
    canonicalUrl: '/comunidade/ranking',
    breadcrumbs: [
      { name: 'Início', path: '/' },
      { name: 'Comunidade', path: '/comunidade' },
      { name: 'Ranking', path: '/comunidade/ranking' },
    ],
  })

  const handleGuestAction = (
    title = 'Participe da Comunidade MudarCurso!',
    description = 'Crie sua conta gratuita para competir no ranking, responder simulados, ganhar XP e desbloquear recompensas exclusivas.',
  ) => {
    setGuestDialogTitle(title)
    setGuestDialogDescription(description)
    setGuestDialogAction('participar')
    setGuestDialogOpen(true)
  }

  // Carrega dados quando muda a dimensão ou o período
  useEffect(() => {
    let isCancelled = false
    setLoading(true)

    if (subView === 'dimensional') {
      getMultiDimensionRanking(dimension, period)
        .then((data) => {
          if (!isCancelled) setMultiRanking(data)
        })
        .catch(() => toast.error('Não foi possível carregar o ranking dimensionado.'))
        .finally(() => {
          if (!isCancelled) setLoading(false)
        })
    } else if (subView === 'simulados') {
      listWeeklyQuizRanking()
        .then((data) => {
          if (!isCancelled) setQuizRanking(data)
        })
        .catch(() => toast.error('Erro ao carregar simulados.'))
        .finally(() => {
          if (!isCancelled) setLoading(false)
        })
    } else if (subView === 'hall_da_fama') {
      listChallengeHallOfFame()
        .then((data) => {
          if (!isCancelled) setHallOfFame(data)
        })
        .catch(() => toast.error('Erro ao carregar Hall da Fama.'))
        .finally(() => {
          if (!isCancelled) setLoading(false)
        })
    } else if (subView === 'xp') {
      // Ranking de XP vem do hook backend: a coleção users tem list/view vazias
      if (!user) {
        setXpRanking([])
        setXpCurrentUser(null)
        setXpCurrentUserRank(null)
        setXpHistory([])
        setLoading(false)
        return
      }
      setXpLoading(true)
      const xpParams = new URLSearchParams({
        history: '1',
        weeks: '8',
        days: String(xpDays),
      })
      if (xpSearch.trim()) xpParams.set('q', xpSearch.trim())
      pb.send(`/backend/v1/xp-ranking?${xpParams.toString()}`, {})
        .then((res: { data?: XpRankingPayload }) => {
          if (isCancelled) return
          const payload = res?.data
          setXpRanking(payload?.items ?? [])
          setXpCurrentUser(payload?.current_user ?? null)
          setXpCurrentUserRank(payload?.current_user_rank ?? null)
          setXpHistory(Array.isArray(payload?.history) ? payload.history : [])
        })
        .catch(() => toast.error('Erro ao carregar o Ranking de XP.'))
        .finally(() => {
          if (isCancelled) return
          setXpLoading(false)
          setLoading(false)
        })
    }

    return () => {
      isCancelled = true
    }
  }, [dimension, period, subView, xpDays, xpSearch])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header do Aluno */}
      <StudentProfileHeader user={user} redirectPath="/comunidade/ranking" />

      {/* Banner vitrine caso visitante */}
      {!user && (
        <Surface className="p-4 sm:p-5 border-violet-200 dark:border-violet-900/60 bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-black text-foreground">
                Vitrine Pública de Alunos, Turmas e Cursos 🏆
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Você está visualizando a classificação em modo leitura. Crie sua conta para pontuar!
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() =>
              handleGuestAction(
                'Entre no Ranking da Comunidade!',
                'Crie sua conta gratuita para competir no ranking, responder simulados e acumular XP.',
              )
            }
            className="rounded-full bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-black shadow-sm shrink-0"
          >
            Quero pontuar no ranking
          </Button>
        </Surface>
      )}

      {/* Page Header principal com abas de topo */}
      <PageHeader
        eyebrow="GAMIFICAÇÃO & DESEMPENHO"
        title="Ranking Multi-Dimensional"
        description="Acompanhe o ritmo de crescimento individual, o engajamento das turmas, a força dos cursos e o funil de novas matrículas."
        action={
          <div className="flex flex-wrap items-center gap-1.5 bg-muted/60 p-1 rounded-2xl border border-border/60">
            <button
              onClick={() => setSubView('xp')}
              className={cn(
                'px-3.5 py-1.5 text-xs font-black rounded-xl transition-all flex items-center gap-1',
                subView === 'xp'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-600 dark:text-emerald-400 hover:text-foreground',
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Ranking de XP
            </button>
            <button
              onClick={() => setSubView('dimensional')}
              className={cn(
                'px-3.5 py-1.5 text-xs font-black rounded-xl transition-all',
                subView === 'dimensional'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Multi-Dimensional
            </button>
            <button
              onClick={() => setSubView('simulados')}
              className={cn(
                'px-3.5 py-1.5 text-xs font-black rounded-xl transition-all flex items-center gap-1',
                subView === 'simulados'
                  ? 'bg-pink-600 text-white shadow-sm'
                  : 'text-pink-600 dark:text-pink-400 hover:text-foreground',
              )}
            >
              <Zap className="h-3.5 w-3.5" />
              Simulados da Semana
            </button>
            <button
              onClick={() => setSubView('hall_da_fama')}
              className={cn(
                'px-3.5 py-1.5 text-xs font-black rounded-xl transition-all flex items-center gap-1',
                subView === 'hall_da_fama'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-amber-600 dark:text-amber-400 hover:text-foreground',
              )}
            >
              <Flame className="h-3.5 w-3.5" />
              Mural de Recordes
            </button>
          </div>
        }
      />

      {/* RANKING DE DIGITAÇÃO DA COMUNIDADE */}
      <TypingCommunityLeaderboardCard />

      {/* SELETORES DE DIMENSÃO E PERÍODO (FRENTE 2) */}
      {subView === 'dimensional' && (
        <Surface className="p-4 sm:p-5 space-y-4 border-violet-100 dark:border-violet-950/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* DIMENSÕES */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground block">
                1. Selecione a Dimensão
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={dimension === 'alunos' ? 'default' : 'outline'}
                  onClick={() => setDimension('alunos')}
                  className={cn(
                    'rounded-xl text-xs font-bold gap-1.5 h-9',
                    dimension === 'alunos'
                      ? 'bg-violet-600 hover:bg-violet-700 text-white shadow-sm'
                      : 'border-border text-foreground hover:bg-muted',
                  )}
                >
                  <GraduationCap className="h-4 w-4" />
                  Por Aluno
                </Button>

                <Button
                  size="sm"
                  variant={dimension === 'turmas' ? 'default' : 'outline'}
                  onClick={() => setDimension('turmas')}
                  className={cn(
                    'rounded-xl text-xs font-bold gap-1.5 h-9',
                    dimension === 'turmas'
                      ? 'bg-violet-600 hover:bg-violet-700 text-white shadow-sm'
                      : 'border-border text-foreground hover:bg-muted',
                  )}
                >
                  <Users className="h-4 w-4" />
                  Por Turma
                </Button>

                <Button
                  size="sm"
                  variant={dimension === 'cursos' ? 'default' : 'outline'}
                  onClick={() => setDimension('cursos')}
                  className={cn(
                    'rounded-xl text-xs font-bold gap-1.5 h-9',
                    dimension === 'cursos'
                      ? 'bg-violet-600 hover:bg-violet-700 text-white shadow-sm'
                      : 'border-border text-foreground hover:bg-muted',
                  )}
                >
                  <BookOpen className="h-4 w-4" />
                  Por Curso
                </Button>

                <Button
                  size="sm"
                  variant={dimension === 'matriculas' ? 'default' : 'outline'}
                  onClick={() => setDimension('matriculas')}
                  className={cn(
                    'rounded-xl text-xs font-bold gap-1.5 h-9',
                    dimension === 'matriculas'
                      ? 'bg-violet-600 hover:bg-violet-700 text-white shadow-sm'
                      : 'border-border text-foreground hover:bg-muted',
                  )}
                >
                  <LineChart className="h-4 w-4" />
                  Por Matrículas
                </Button>
              </div>
            </div>

            {/* PERÍODOS */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground block md:text-right">
                2. Filtrar por Período
              </span>
              <div className="flex flex-wrap gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/50">
                {(
                  [
                    { id: '7d', label: '7 Dias' },
                    { id: '30d', label: '30 Dias' },
                    { id: '90d', label: '90 Dias' },
                    { id: 'mes_atual', label: 'Mês Atual' },
                    { id: 'tudo', label: 'Tudo' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPeriod(p.id)}
                    className={cn(
                      'px-2.5 py-1 text-xs font-bold rounded-lg transition-all',
                      period === p.id
                        ? 'bg-background text-foreground shadow-sm font-black text-violet-700 dark:text-violet-300'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Destaque do Aluno Atual (se logado e no ranking de alunos) */}
          {user && dimension === 'alunos' && multiRanking?.currentUserRank && (
            <div className="rounded-2xl border border-violet-200 dark:border-violet-900 bg-violet-50/70 dark:bg-violet-950/30 p-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm">
                  #{multiRanking.currentUserRank.position}
                </span>
                <div>
                  <span className="text-xs font-black text-violet-900 dark:text-violet-200 block">
                    Sua posição no ranking ({multiRanking.periodLabel})
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Você acumulou <strong>{multiRanking.currentUserRank.xp} XP</strong> no período
                    selecionado. Continue estudando para subir no pódio!
                  </span>
                </div>
              </div>
              <span className="shrink-0 text-xs font-black text-violet-700 dark:text-violet-300 bg-violet-100 dark:bg-violet-900/60 px-3 py-1 rounded-full">
                Sua Posição
              </span>
            </div>
          )}
        </Surface>
      )}

      {/* ========================================================= */}
      {/* ABA RANKING DE XP                                         */}
      {/* ========================================================= */}
      {subView === 'xp' &&
        (xpLoading || loading ? (
          <div className="grid min-h-56 place-items-center">
            <LoaderCircle className="animate-spin text-emerald-500 h-8 w-8" />
          </div>
        ) : !user ? (
          <Surface className="p-8 text-center space-y-2">
            <Sparkles className="mx-auto h-8 w-8 text-emerald-500" />
            <h4 className="font-bold text-sm">Entre para ver o Ranking de XP</h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Crie sua conta gratuita para acompanhar sua pontuação de XP total e XP da semana.
            </p>
            <Button
              size="sm"
              onClick={() =>
                handleGuestAction(
                  'Entre no Ranking de XP!',
                  'Crie sua conta gratuita para acumular XP, subir de nível e competir com a comunidade.',
                )
              }
              className="rounded-full bg-gradient-to-r from-emerald-600 to-violet-600 text-white text-xs font-black shadow-sm"
            >
              Quero competir
            </Button>
          </Surface>
        ) : (
          <>
            {/* Filtros da aba XP: período (7/30/90 dias) + busca por nome (Frente 4) */}
            <Surface className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/50 self-start">
                {XP_PERIODS.map((p) => (
                  <button
                    key={p.days}
                    onClick={() => setXpDays(p.days)}
                    className={cn(
                      'px-2.5 py-1 text-xs font-bold rounded-lg transition-all',
                      xpDays === p.days
                        ? 'bg-background text-foreground shadow-sm font-black text-emerald-700 dark:text-emerald-300'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  setXpSearch(xpSearchInput.trim())
                }}
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={xpSearchInput}
                    onChange={(e) => setXpSearchInput(e.target.value)}
                    placeholder="Buscar aluno por nome…"
                    aria-label="Buscar aluno no ranking por nome"
                    className="h-8 w-48 rounded-xl pl-8 text-xs"
                  />
                </div>
                {xpSearch && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 text-xs text-muted-foreground"
                    onClick={() => {
                      setXpSearchInput('')
                      setXpSearch('')
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                    <span className="sr-only">Limpar busca</span>
                  </Button>
                )}
              </form>
            </Surface>

            {/* Destaque do usuário logado */}
            {xpCurrentUser && xpCurrentUserRank === null && (
              <Surface className="p-4 flex items-center justify-between gap-4 border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-black text-sm">
                    ★
                  </span>
                  <div>
                    <span className="text-xs font-black text-emerald-900 dark:text-emerald-200 block">
                      Você está fora do top 50 — siga acumulando XP!
                    </span>
                    <span className="text-xs text-muted-foreground">
                      XP Total: <strong>{xpCurrentUser.xp_total}</strong> · XP da Semana:{' '}
                      <strong>+{xpCurrentUser.xp_week}</strong>
                    </span>
                  </div>
                </div>
              </Surface>
            )}
            {xpCurrentUserRank !== null && (
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-black text-sm">
                    #{xpCurrentUserRank}
                  </span>
                  <div>
                    <span className="text-xs font-black text-emerald-900 dark:text-emerald-200 block">
                      Sua posição no Ranking de XP
                    </span>
                    <span className="text-xs text-muted-foreground">
                      XP Total: <strong>{xpCurrentUser?.xp_total ?? 0}</strong> · XP da Semana:{' '}
                      <strong>+{xpCurrentUser?.xp_week ?? 0}</strong>
                    </span>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-3 py-1 rounded-full">
                  Sua Posição
                </span>
              </div>
            )}

            {xpRanking.length === 0 ? (
              <Surface className="p-8 text-center space-y-2">
                <Trophy className="mx-auto h-8 w-8 text-emerald-400" />
                <h4 className="font-bold text-sm">Nenhum XP registrado ainda</h4>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Complete aulas, simulados e desafios para acumular XP e aparecer no ranking!
                </p>
              </Surface>
            ) : (
              <>
                {/* Pódio Top 3 */}
                <Surface className="podium">
                  {xpRanking.slice(0, 3).map((item, index) => {
                    const fakeUser = {
                      id: item.id,
                      name: item.name,
                      avatar: item.avatar,
                    } as UserRecord
                    return (
                      <div className="podium-item" key={item.id}>
                        <span className="medal">
                          {index === 0 ? '👑 🥇' : index === 1 ? '🥈' : '🥉'}
                        </span>
                        <MemberAvatar
                          user={fakeUser}
                          size={index === 0 ? 'xl' : 'lg'}
                          className="mt-2 ring-2 ring-emerald-500/50"
                        />
                        <strong className="mt-1 line-clamp-1">{item.name}</strong>
                        <small className="text-emerald-700 dark:text-emerald-300 font-extrabold">
                          {item.xp_total} XP total
                        </small>
                        <div className="podium-base">
                          <Crown className="mx-auto h-5 w-5 text-amber-300" />
                          <span className="mt-1 block text-xl font-black">#{index + 1}</span>
                        </div>
                      </div>
                    )
                  })}
                </Surface>

                {/* Lista completa */}
                <Surface className="ranking-list">
                  <div className="mb-1 flex items-center justify-between px-4 py-3 border-b border-border/50">
                    <h2 className="flex items-center gap-2 font-black text-sm text-foreground">
                      <Trophy className="h-4 w-4 text-emerald-500" />
                      Ranking de XP — Top 50 Alunos
                    </h2>
                    <span className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-500">
                      <Radio className="h-3 w-3" />
                      AO VIVO
                    </span>
                  </div>

                  {xpRanking.map((item) => {
                    const fakeUser = {
                      id: item.id,
                      name: item.name,
                      avatar: item.avatar,
                    } as UserRecord

                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'ranking-row transition-colors',
                          item.id === user.id &&
                            'current border-l-4 border-l-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30',
                        )}
                      >
                        <span className="rank-number font-black">#{item.position}</span>
                        <span className="ranking-person">
                          <MemberAvatar user={fakeUser} size="sm" />
                          <span>
                            <strong className="flex items-center gap-1.5">
                              {item.name}
                              {item.role === 'estudante_premium' && <PremiumBadge />}
                              {item.id === user.id && (
                                <span className="rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-[10px] font-black px-1.5 py-0.2">
                                  você
                                </span>
                              )}
                            </strong>
                            <small>
                              Nível {item.level} · Ofensiva: {item.streak} dia(s)
                            </small>
                          </span>
                        </span>
                        <span className="ranking-xp">
                          <strong className="text-emerald-700 dark:text-emerald-300">
                            {item.xp_total} XP Total
                          </strong>
                          <small className="font-bold text-violet-600 dark:text-violet-400">
                            +{item.xp_week} XP na semana
                          </small>
                        </span>
                      </div>
                    )
                  })}
                </Surface>
              </>
            )}

            {/* Histórico de XP semanal (últimas 8 semanas) — semana atual destacada */}
            <XpHistoryBarChart history={xpHistory} loading={xpLoading || loading} />
          </>
        ))}

      {/* CONTEÚDO PRINCIPAL */}
      {subView !== 'xp' &&
        (loading ? (
          <div className="grid min-h-56 place-items-center">
            <LoaderCircle className="animate-spin text-violet-500 h-8 w-8" />
          </div>
        ) : subView === 'dimensional' ? (
          <>
            {/* ========================================================= */}
            {/* 1. RANKING DE ALUNOS                                      */}
            {/* ========================================================= */}
            {dimension === 'alunos' && (
              <div className="space-y-6">
                {/* Pódio Top 3 Alunos */}
                {multiRanking && multiRanking.students.length > 0 && (
                  <Surface className="podium">
                    {multiRanking.students.slice(0, 3).map((item, index) => {
                      const fakeUser = {
                        id: item.id,
                        name: item.name,
                        avatar: item.avatar,
                      } as UserRecord

                      return (
                        <div className="podium-item" key={item.id}>
                          <span className="medal">
                            {index === 0 ? '👑 🥇' : index === 1 ? '🥈' : '🥉'}
                          </span>
                          <MemberAvatar
                            user={fakeUser}
                            size={index === 0 ? 'xl' : 'lg'}
                            className="mt-2 ring-2 ring-violet-500/50"
                          />
                          <strong className="mt-1 line-clamp-1">{item.name}</strong>
                          <small className="text-violet-700 dark:text-violet-300 font-extrabold">
                            {item.xpPeriod} XP ({multiRanking.periodLabel})
                          </small>
                          <div className="podium-base">
                            <Crown className="mx-auto h-5 w-5 text-amber-300" />
                            <span className="mt-1 block text-xl font-black">#{index + 1}</span>
                          </div>
                        </div>
                      )
                    })}
                  </Surface>
                )}

                {/* Tabela de Alunos com variação de posição */}
                <Surface className="ranking-list">
                  <div className="mb-1 flex items-center justify-between px-4 py-3 border-b border-border/50">
                    <h2 className="flex items-center gap-2 font-black text-sm text-foreground">
                      <Trophy className="h-4 w-4 text-violet-500" />
                      Classificação de Alunos ({multiRanking?.periodLabel})
                    </h2>
                    <span className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-500">
                      <Radio className="h-3 w-3" />
                      AO VIVO
                    </span>
                  </div>

                  {multiRanking?.students.map((student) => {
                    const fakeUser = {
                      id: student.id,
                      name: student.name,
                      avatar: student.avatar,
                    } as UserRecord

                    return (
                      <div
                        key={student.id}
                        className={cn(
                          'ranking-row transition-colors',
                          student.isCurrentUser &&
                            'current border-l-4 border-l-violet-600 bg-violet-50/60 dark:bg-violet-950/30',
                        )}
                      >
                        {/* Posição + Variação */}
                        <div className="flex items-center gap-2">
                          <span className="rank-number font-black">#{student.position}</span>
                          {/* Variação vs período anterior */}
                          {student.positionChange > 0 ? (
                            <span
                              className="flex items-center text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1 py-0.5 rounded"
                              title={`Subiu ${student.positionChange} posições`}
                            >
                              <TrendingUp className="h-3 w-3 mr-0.5" />+{student.positionChange}
                            </span>
                          ) : student.positionChange < 0 ? (
                            <span
                              className="flex items-center text-[10px] font-extrabold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-1 py-0.5 rounded"
                              title={`Caiu ${Math.abs(student.positionChange)} posições`}
                            >
                              <TrendingDown className="h-3 w-3 mr-0.5" />
                              {student.positionChange}
                            </span>
                          ) : (
                            <span
                              className="text-[10px] text-muted-foreground px-1"
                              title="Manteve posição"
                            >
                              —
                            </span>
                          )}
                        </div>

                        {/* Pessoa */}
                        <span className="ranking-person">
                          <MemberAvatar user={fakeUser} size="sm" />
                          <span>
                            <strong className="flex items-center gap-1.5">
                              {student.name}
                              {student.role === 'estudante_premium' && <PremiumBadge />}
                              {student.isCurrentUser && (
                                <span className="rounded-full bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200 text-[10px] font-black px-1.5 py-0.2">
                                  você
                                </span>
                              )}
                            </strong>
                            <small>
                              Nível {student.level}{' '}
                              {student.turma ? `· Turma: ${student.turma}` : ''}
                            </small>
                          </span>
                        </span>

                        {/* XP */}
                        <span className="ranking-xp">
                          <strong className="text-violet-700 dark:text-violet-300">
                            {student.xpPeriod} XP
                          </strong>
                          <small>{student.xpTotal} XP total acumulado</small>
                        </span>
                      </div>
                    )
                  })}
                </Surface>
              </div>
            )}

            {/* ========================================================= */}
            {/* 2. RANKING DE TURMAS                                      */}
            {/* ========================================================= */}
            {dimension === 'turmas' && (
              <div className="space-y-6">
                {/* Pódio Top 3 Turmas */}
                {multiRanking && multiRanking.classes.length > 0 && (
                  <Surface className="podium">
                    {multiRanking.classes.slice(0, 3).map((item, index) => (
                      <div className="podium-item" key={item.id}>
                        <span className="medal">
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                        </span>
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white font-black text-xl shadow-md mt-2">
                          {item.name.charAt(0)}
                        </div>
                        <strong className="mt-1 line-clamp-1">{item.name}</strong>
                        <small className="text-violet-700 dark:text-violet-300 font-extrabold">
                          {item.totalXp} XP coletivo
                        </small>
                        <span className="text-[10px] font-bold text-muted-foreground">
                          {item.membersCount} alunos · {item.avgAttendancePercent}% presença
                        </span>
                        <div className="podium-base">
                          <Crown className="mx-auto h-5 w-5 text-amber-300" />
                          <span className="mt-1 block text-xl font-black">#{index + 1}</span>
                        </div>
                      </div>
                    ))}
                  </Surface>
                )}

                {/* Tabela de Turmas */}
                <Surface className="p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-border/50 pb-3">
                    <h2 className="flex items-center gap-2 font-black text-sm text-foreground">
                      <Users className="h-4 w-4 text-violet-500" />
                      Ranking de Turmas (Soma de XP, Presença Média & Progresso)
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {multiRanking?.classes.map((c) => (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-2xl border border-border/60 hover:border-violet-300 dark:hover:border-violet-800 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 bg-card"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950 font-black text-sm text-violet-800 dark:text-violet-200">
                            #{c.position}
                          </span>
                          <div>
                            <h4 className="font-black text-sm text-foreground">{c.name}</h4>
                            <p className="text-xs text-muted-foreground">
                              {c.courseName} {c.code ? `(${c.code})` : ''} · {c.membersCount}{' '}
                              aluno(s) matriculado(s)
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 md:gap-6 text-center border-t md:border-t-0 pt-2 md:pt-0">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              XP Coletivo
                            </span>
                            <strong className="text-xs font-black text-violet-700 dark:text-violet-300">
                              {c.totalXp} XP
                            </strong>
                            <span className="text-[10px] text-muted-foreground block">
                              ~{c.avgXpPerMember} /aluno
                            </span>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Presença Média
                            </span>
                            <strong className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                              {c.avgAttendancePercent}%
                            </strong>
                            <span className="text-[10px] text-muted-foreground block">
                              assiduidade
                            </span>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Progresso Médio
                            </span>
                            <strong className="text-xs font-black text-foreground">
                              {c.avgCourseProgressPercent}%
                            </strong>
                            <span className="text-[10px] text-muted-foreground block">
                              conclusão
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Surface>
              </div>
            )}

            {/* ========================================================= */}
            {/* 3. RANKING DE CURSOS                                      */}
            {/* ========================================================= */}
            {dimension === 'cursos' && (
              <div className="space-y-6">
                {/* Pódio Top 3 Cursos */}
                {multiRanking && multiRanking.courses.length > 0 && (
                  <Surface className="podium">
                    {multiRanking.courses.slice(0, 3).map((item, index) => (
                      <div className="podium-item" key={item.id}>
                        <span className="medal">
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                        </span>
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 to-violet-600 text-white font-black text-xl shadow-md mt-2">
                          <BookOpen className="h-6 w-6" />
                        </div>
                        <strong className="mt-1 line-clamp-1">{item.title}</strong>
                        <small className="text-pink-600 dark:text-pink-400 font-extrabold">
                          {item.totalXpGenerated} XP gerado
                        </small>
                        <span className="text-[10px] font-bold text-muted-foreground">
                          {item.enrolledStudentsCount} matriculados · {item.avgCompletionRate}%
                          conclusão
                        </span>
                        <div className="podium-base">
                          <Crown className="mx-auto h-5 w-5 text-amber-300" />
                          <span className="mt-1 block text-xl font-black">#{index + 1}</span>
                        </div>
                      </div>
                    ))}
                  </Surface>
                )}

                {/* Lista Completa de Cursos */}
                <Surface className="p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-border/50 pb-3">
                    <h2 className="flex items-center gap-2 font-black text-sm text-foreground">
                      <BookOpen className="h-4 w-4 text-violet-500" />
                      Ranking de Cursos (Matriculados, Taxa de Conclusão & XP Gerado)
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {multiRanking?.courses.map((course) => (
                      <div
                        key={course.id}
                        className="p-3.5 rounded-2xl border border-border/60 hover:border-violet-300 dark:hover:border-violet-800 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 bg-card"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950 font-black text-sm text-violet-800 dark:text-violet-200">
                            #{course.position}
                          </span>
                          <div>
                            <h4 className="font-black text-sm text-foreground">{course.title}</h4>
                            <p className="text-xs text-muted-foreground">
                              Trilha: <strong>{course.category}</strong> ·{' '}
                              {course.activeLessonsCount} aulas ativas
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 md:gap-6 text-center border-t md:border-t-0 pt-2 md:pt-0">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Matriculados
                            </span>
                            <strong className="text-xs font-black text-foreground">
                              {course.enrolledStudentsCount}
                            </strong>
                            <span className="text-[10px] text-muted-foreground block">alunos</span>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Conclusão Média
                            </span>
                            <strong className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                              {course.avgCompletionRate}%
                            </strong>
                            <span className="text-[10px] text-muted-foreground block">taxa</span>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              XP Gerado
                            </span>
                            <strong className="text-xs font-black text-violet-700 dark:text-violet-300">
                              {course.totalXpGenerated} XP
                            </strong>
                            <span className="text-[10px] text-muted-foreground block">impacto</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Surface>
              </div>
            )}

            {/* ========================================================= */}
            {/* 4. RANKING DE MATRÍCULAS (CANAIS DE CONVERSÃO)            */}
            {/* ========================================================= */}
            {dimension === 'matriculas' && (
              <div className="space-y-6">
                {/* Cards Destaques dos Melhores Canais */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {multiRanking?.enrollments.slice(0, 3).map((item, index) => (
                    <Surface
                      key={item.id}
                      className={cn(
                        'p-4 rounded-2xl border text-center space-y-2',
                        index === 0
                          ? 'border-amber-300 bg-amber-500/10'
                          : index === 1
                            ? 'border-slate-300 bg-slate-500/10'
                            : 'border-orange-300 bg-orange-500/10',
                      )}
                    >
                      <span className="text-2xl">
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                      </span>
                      <h4 className="font-black text-sm text-foreground">{item.channel}</h4>
                      <div className="text-xl font-black text-foreground">
                        {item.count}{' '}
                        <span className="text-xs font-bold text-muted-foreground">
                          novas matrículas
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {item.percent}% do total do período · R${' '}
                        {item.totalRevenueEst.toLocaleString('pt-BR')} est.
                      </div>
                    </Surface>
                  ))}
                </div>

                {/* Tabela de Canais de Matrícula */}
                <Surface className="p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-border/50 pb-3">
                    <h2 className="flex items-center gap-2 font-black text-sm text-foreground">
                      <LineChart className="h-4 w-4 text-violet-500" />
                      Ranking de Origens & Canais de Matrícula ({multiRanking?.periodLabel})
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {multiRanking?.enrollments.map((enr) => (
                      <div
                        key={enr.id}
                        className="p-3.5 rounded-2xl border border-border/60 hover:border-violet-300 dark:hover:border-violet-800 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 bg-card"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950 font-black text-sm text-violet-800 dark:text-violet-200">
                            #{enr.position}
                          </span>
                          <div>
                            <h4 className="font-black text-sm text-foreground">{enr.channel}</h4>
                            <p className="text-xs text-muted-foreground">
                              {enr.statusBreakdown.ativa} ativas · {enr.statusBreakdown.pendente}{' '}
                              pendentes · {enr.statusBreakdown.concluida} concluídas
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 justify-between md:justify-end border-t md:border-t-0 pt-2 md:pt-0">
                          <div className="text-right">
                            <strong className="text-sm font-black text-foreground block">
                              {enr.count} matrículas
                            </strong>
                            <span className="text-xs text-muted-foreground font-bold">
                              {enr.percent}% de fatia
                            </span>
                          </div>
                          <div className="text-right">
                            <strong className="text-sm font-black text-emerald-600 dark:text-emerald-400 block">
                              R$ {enr.totalRevenueEst.toLocaleString('pt-BR')}
                            </strong>
                            <span className="text-[10px] text-muted-foreground block">
                              faturamento
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Surface>
              </div>
            )}
          </>
        ) : subView === 'simulados' ? (
          /* ========================================================= */
          /* ABA SIMULADOS DA SEMANA                                   */
          /* ========================================================= */
          <>
            <div className="rounded-3xl border border-pink-200/80 bg-gradient-to-br from-violet-600/10 via-pink-500/10 to-amber-500/10 p-5 dark:border-pink-900/40">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
                    <Zap className="h-6 w-6" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                        Últimos 7 dias
                      </span>
                      <span className="text-xs font-bold text-muted-foreground">
                        Baseado em acertos reais
                      </span>
                    </div>
                    <h3 className="text-base font-black text-foreground mt-0.5">
                      Quem acertou mais questões de simulados na semana
                    </h3>
                  </div>
                </div>

                <div className="text-left sm:text-right text-xs">
                  <span className="text-muted-foreground font-bold block">
                    Critério de desempate:
                  </span>
                  <span className="text-[11px] font-extrabold text-violet-600 dark:text-violet-400">
                    Total de acertos → Maior % → Tentativa mais recente
                  </span>
                </div>
              </div>
            </div>

            {quizRanking.length === 0 ? (
              <Surface className="p-8 text-center space-y-2">
                <Award className="mx-auto h-8 w-8 text-muted-foreground" />
                <h4 className="font-bold text-sm">
                  Nenhuma tentativa registrada nos últimos 7 dias
                </h4>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Seja o primeiro a responder um simulado esta semana para liderar o ranking de
                  acertos!
                </p>
              </Surface>
            ) : (
              <>
                <Surface className="podium">
                  {quizRanking.slice(0, 3).map((item, index) => {
                    const fakeUser = {
                      name: item.name,
                      avatar: item.avatar,
                      id: item.userId,
                    } as UserRecord
                    return (
                      <div className="podium-item" key={item.userId}>
                        <span className="medal">
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                        </span>
                        <MemberAvatar
                          user={fakeUser}
                          size={index === 0 ? 'xl' : 'lg'}
                          className="mt-2"
                        />
                        <strong>{item.name}</strong>
                        <small className="text-pink-600 font-extrabold dark:text-pink-400">
                          {item.totalCorrect} acertos ({item.overallPercentage}%)
                        </small>
                        <div className="podium-base">
                          <Crown className="mx-auto h-5 w-5" />
                          <span className="mt-1 block text-xl font-black">#{index + 1}</span>
                        </div>
                      </div>
                    )
                  })}
                </Surface>

                <Surface className="ranking-list">
                  <div className="mb-1 flex items-center justify-between px-4 py-3 border-b border-border/50">
                    <h2 className="flex items-center gap-2 font-black text-sm text-foreground">
                      <Trophy className="h-4 w-4 text-pink-500" />
                      Classificação de Simulados (Semana)
                    </h2>
                    <span className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-500">
                      <Radio className="h-3 w-3" />
                      ATUALIZADO
                    </span>
                  </div>
                  {quizRanking.map((item, index) => {
                    const fakeUser = {
                      name: item.name,
                      avatar: item.avatar,
                      id: item.userId,
                    } as UserRecord

                    return (
                      <div
                        className={cn('ranking-row', item.userId === user?.id && 'current')}
                        key={item.userId}
                      >
                        <span className="rank-number font-black">#{index + 1}</span>
                        <span className="ranking-person">
                          <MemberAvatar user={fakeUser} size="sm" />
                          <span>
                            <strong>
                              {item.name}
                              {item.userId === user?.id && ' (você)'}
                            </strong>
                            <small>
                              {item.totalAttempts} simulado(s) · {item.overallPercentage}% de
                              aproveitamento
                            </small>
                          </span>
                        </span>
                        <span className="ranking-xp">
                          <strong className="text-pink-600 dark:text-pink-400 font-black">
                            {item.totalCorrect} acertos
                          </strong>
                          <small>+{item.totalXp} XP</small>
                        </span>
                      </div>
                    )
                  })}
                </Surface>
              </>
            )}
          </>
        ) : (
          /* ========================================================= */
          /* ABA HALL DA FAMA / RECORDES                               */
          /* ========================================================= */
          <>
            <div className="rounded-3xl border border-amber-300/80 bg-gradient-to-br from-amber-500/15 via-pink-500/10 to-violet-600/15 p-5 dark:border-amber-700/50">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-pink-500 text-white shadow-md">
                    <Flame className="h-6 w-6" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Hall da Fama Eterno
                      </span>
                      <span className="text-xs font-bold text-muted-foreground">
                        Histórico acumulado de desafios semanais
                      </span>
                    </div>
                    <h3 className="text-base font-black text-foreground mt-0.5">
                      Maiores Campeões de Desafios de Todos os Tempos
                    </h3>
                  </div>
                </div>

                <div className="text-left sm:text-right text-xs">
                  <span className="text-muted-foreground font-bold block">
                    Critério de desempate:
                  </span>
                  <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400">
                    Total de acertos → Maior % → Tentativa mais recente
                  </span>
                </div>
              </div>
            </div>

            {hallOfFame.length === 0 ? (
              <Surface className="p-8 text-center space-y-2">
                <Flame className="mx-auto h-8 w-8 text-amber-400" />
                <h4 className="font-bold text-sm">Nenhum campeão registrado ainda</h4>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Participe dos desafios semanais da comunidade para acumular acertos, bônus de XP e
                  cravar seu nome no Mural de Recordes!
                </p>
              </Surface>
            ) : (
              <>
                <Surface className="podium">
                  {hallOfFame.slice(0, 3).map((item, index) => {
                    const fakeUser = {
                      name: item.name,
                      avatar: item.avatar,
                      id: item.userId,
                    } as UserRecord

                    return (
                      <div className="podium-item" key={item.userId}>
                        <span className="medal">
                          {index === 0 ? '👑 🥇' : index === 1 ? '🥈' : '🥉'}
                        </span>
                        <MemberAvatar
                          user={fakeUser}
                          size={index === 0 ? 'xl' : 'lg'}
                          className="mt-2 ring-2 ring-amber-400/50"
                        />
                        <strong>{item.name}</strong>
                        <small className="text-amber-700 font-extrabold dark:text-amber-400">
                          {item.totalCorrect} acertos ({item.overallPercentage}%)
                        </small>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          ⚡ +{item.totalBonusXp} XP bônus
                        </span>
                        <div className="podium-base">
                          <Crown className="mx-auto h-5 w-5 text-amber-300" />
                          <span className="mt-1 block text-xl font-black">#{index + 1}</span>
                        </div>
                      </div>
                    )
                  })}
                </Surface>

                <Surface className="ranking-list">
                  <div className="mb-1 flex items-center justify-between px-4 py-3 border-b border-border/50">
                    <h2 className="flex items-center gap-2 font-black text-sm text-foreground">
                      <Medal className="h-4 w-4 text-amber-500" />
                      Quadro Geral de Recordes de Desafios
                    </h2>
                    <span className="flex items-center gap-1 text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                      <Sparkles className="h-3 w-3" />
                      TODOS OS TEMPOS
                    </span>
                  </div>

                  {hallOfFame.map((item, index) => {
                    const fakeUser = {
                      name: item.name,
                      avatar: item.avatar,
                      id: item.userId,
                    } as UserRecord

                    return (
                      <div
                        className={cn('ranking-row', item.userId === user?.id && 'current')}
                        key={item.userId}
                      >
                        <span className="rank-number font-black">#{index + 1}</span>
                        <span className="ranking-person">
                          <MemberAvatar user={fakeUser} size="sm" />
                          <span>
                            <strong>
                              {item.name}
                              {item.userId === user?.id && ' (você)'}
                            </strong>
                            <small>
                              {item.totalChallengesParticipated} desafio(s) disputado(s) ·{' '}
                              {item.overallPercentage}% aproveitamento geral
                            </small>
                          </span>
                        </span>
                        <span className="ranking-xp">
                          <strong className="text-amber-600 dark:text-amber-400 flex items-center justify-end gap-1 font-black">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {item.totalCorrect}/{item.totalQuestions} acertos
                          </strong>
                          <small className="font-bold text-violet-600 dark:text-violet-400">
                            +{item.totalBonusXp} XP Bônus ({item.totalXpEarned} XP total)
                          </small>
                        </span>
                      </div>
                    )
                  })}
                </Surface>
              </>
            )}
          </>
        ))}

      {/* Dialog de convite contextual para visitantes */}
      <GuestAuthDialog
        open={guestDialogOpen}
        onOpenChange={setGuestDialogOpen}
        action={guestDialogAction}
        customTitle={guestDialogTitle}
        customDescription={guestDialogDescription}
        redirectPath="/comunidade/ranking"
      />
    </div>
  )
}
