import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  CheckCircle2,
  Crown,
  LoaderCircle,
  Radio,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { cn } from '@/lib/utils'
import { listUsers, listWeeklyQuizRanking } from '@/services/community'
import type { QuizWeeklyRankingItem, UserRecord } from '@/types/community'

export default function Ranking() {
  const { user } = useAuth()
  const [users, setUsers] = useState<UserRecord[]>([])
  const [quizRanking, setQuizRanking] = useState<QuizWeeklyRankingItem[]>([])
  const [tab, setTab] = useState<'month' | 'all' | 'simulado'>('month')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([listUsers(), listWeeklyQuizRanking()])
      .then(([userData, quizData]) => {
        setUsers(userData)
        setQuizRanking(quizData)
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
          </div>
        }
      />
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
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
    </div>
  )
}
