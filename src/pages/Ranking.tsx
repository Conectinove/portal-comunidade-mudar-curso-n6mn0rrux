import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  LoaderCircle,
  Medal,
  Radio,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { useAuth } from '@/contexts/AuthContext'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useRealtime } from '@/hooks/use-realtime'
import { cn } from '@/lib/utils'
import { listChallengeHallOfFame, listUsers, listWeeklyQuizRanking } from '@/services/community'
import type { ChallengeHallOfFameItem, QuizWeeklyRankingItem, UserRecord } from '@/types/community'

export default function Ranking() {
  const { user } = useAuth()
  const [users, setUsers] = useState<UserRecord[]>([])
  const [quizRanking, setQuizRanking] = useState<QuizWeeklyRankingItem[]>([])
  const [hallOfFame, setHallOfFame] = useState<ChallengeHallOfFameItem[]>([])
  const [tab, setTab] = useState<'month' | 'all' | 'simulado' | 'records'>('month')
  const [loading, setLoading] = useState(true)
  const [guestDialogOpen, setGuestDialogOpen] = useState(false)
  const [guestDialogAction, setGuestDialogAction] = useState<
    'curtir' | 'comentar' | 'publicar' | 'participar' | 'compartilhar'
  >('participar')
  const [guestDialogTitle, setGuestDialogTitle] = useState<string | undefined>()
  const [guestDialogDescription, setGuestDialogDescription] = useState<string | undefined>()

  usePageMeta({
    title: 'Comunidade MudarCurso — Ranking & Recordes',
    description:
      'Confira a classificação mensal e geral dos alunos, recordes de simulados e os maiores pontuadores de XP da Comunidade MudarCurso.',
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

  useEffect(() => {
    Promise.all([listUsers(), listWeeklyQuizRanking(), listChallengeHallOfFame()])
      .then(([userData, quizData, recordsData]) => {
        setUsers(userData)
        setQuizRanking(quizData)
        setHallOfFame(recordsData)
      })
      .catch(() => toast.error('Não foi possível carregar o ranking.'))
      .finally(() => setLoading(false))
  }, [])
  useRealtime<UserRecord>('users', (event) => {
    setUsers((current) =>
      event.action === 'delete'
        ? current.filter((item) => item.id !== event.record.id)
        : [...current.filter((item) => item.id !== event.record.id), event.record],
    )
  })
  const ranked = useMemo(
    () =>
      [...users].sort((a, b) =>
        tab === 'month' ? b.xp_month - a.xp_month : b.xp_total - a.xp_total,
      ),
    [users, tab],
  )

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header Convidativo com variante visitante se não-logado */}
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
                Vitrine Pública de Alunos e Destaques 🏆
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

      <PageHeader
        eyebrow="CLASSIFICAÇÃO DA COMUNIDADE"
        title="Ranking"
        description="Sua evolução é única. Use o ranking como incentivo para participar, aprender e manter a constância."
        action={
          <div className="filter-tabs flex flex-wrap gap-1">
            <button className={cn(tab === 'month' && 'active')} onClick={() => setTab('month')}>
              Mês (XP)
            </button>
            <button className={cn(tab === 'all' && 'active')} onClick={() => setTab('all')}>
              Geral (XP)
            </button>
            <button
              className={cn(
                tab === 'simulado' && 'active',
                'flex items-center gap-1 text-pink-600 dark:text-pink-400 font-extrabold',
              )}
              onClick={() => setTab('simulado')}
            >
              <Zap className="h-3.5 w-3.5" />
              Simulados da Semana
            </button>
            <button
              className={cn(
                tab === 'records' && 'active',
                'flex items-center gap-1 text-amber-600 dark:text-amber-400 font-extrabold',
              )}
              onClick={() => setTab('records')}
            >
              <Flame className="h-3.5 w-3.5" />
              Mural de Recordes
            </button>
          </div>
        }
      />
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : tab === 'records' ? (
        /* ABA ESPECÍFICA: MURAL DE RECORDES - MAIORES CAMPEÕES DE DESAFIOS DE TODOS OS TEMPOS */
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
              {/* Pódio de Campeões de Todos os Tempos */}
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

              {/* Tabela / Lista Completa de Campeões */}
              <Surface className="ranking-list">
                <div className="mb-1 flex items-center justify-between px-4 py-3">
                  <h2 className="flex items-center gap-2 font-black">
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
                            {item.overallPercentage}% de aproveitamento geral · Melhor marca:{' '}
                            {item.bestPercentage}%
                          </small>
                        </span>
                      </span>
                      <span className="ranking-xp">
                        <strong className="text-amber-600 dark:text-amber-400 flex items-center justify-end gap-1">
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
      ) : tab === 'simulado' ? (
        /* ABA ESPECÍFICA: RANKING DE SIMULADOS (QUEM ACERTOU MAIS NA SEMANA) */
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
              <h4 className="font-bold text-sm">Nenhuma tentativa registrada nos últimos 7 dias</h4>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Seja o primeiro a responder um simulado esta semana para liderar o ranking de
                acertos!
              </p>
            </Surface>
          ) : (
            <>
              {/* Pódio de Simulados */}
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

              {/* Lista completa de Simulados */}
              <Surface className="ranking-list">
                <div className="mb-1 flex items-center justify-between px-4 py-3">
                  <h2 className="flex items-center gap-2 font-black">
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
                      <span className="rank-number">#{index + 1}</span>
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
                        <strong className="text-pink-600 dark:text-pink-400">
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
        <>
          <Surface className="podium">
            {ranked.slice(0, 3).map((member, index) => (
              <div className="podium-item" key={member.id}>
                <span className="medal">{index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}</span>
                <MemberAvatar user={member} size={index === 0 ? 'xl' : 'lg'} className="mt-2" />
                <strong>{member.name}</strong>
                <small>{tab === 'month' ? member.xp_month : member.xp_total} XP</small>
                <div className="podium-base">
                  <Crown className="mx-auto h-5 w-5" />
                  <span className="mt-1 block text-xl font-black">#{index + 1}</span>
                </div>
              </div>
            ))}
          </Surface>
          <Surface className="ranking-list">
            <div className="mb-1 flex items-center justify-between px-4 py-3">
              <h2 className="flex items-center gap-2 font-black">
                <Trophy className="h-4 w-4 text-violet-500" />
                Ranking completo
              </h2>
              <span className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-500">
                <Radio className="h-3 w-3" />
                AO VIVO
              </span>
            </div>
            {ranked.map((member, index) => (
              <div
                className={cn('ranking-row', member.id === user?.id && 'current')}
                key={member.id}
              >
                <span className="rank-number">#{index + 1}</span>
                <span className="ranking-person">
                  <MemberAvatar user={member} size="sm" />
                  <span>
                    <strong>
                      {member.name}
                      {member.id === user?.id && ' (você)'}
                    </strong>
                    <small>
                      Nível {member.level || 1} · Ofensiva de {member.streak || 0} dias
                    </small>
                  </span>
                </span>
                <span className="ranking-xp">
                  <strong>{tab === 'month' ? member.xp_month : member.xp_total}</strong>
                  <small>XP</small>
                </span>
              </div>
            ))}
          </Surface>
        </>
      )}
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
