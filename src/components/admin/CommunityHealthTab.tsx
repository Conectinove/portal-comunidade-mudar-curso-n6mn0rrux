import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Flame,
  HelpCircle,
  Lock,
  MessageSquare,
  MessageSquareText,
  RefreshCw,
  TrendingUp,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UsersRound,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Surface } from '@/components/community/CommunityUI'
import { getCommunityHealthStats } from '@/services/community'
import type { CommunityHealthStats } from '@/types/community'

export function CommunityHealthTab() {
  const [stats, setStats] = useState<CommunityHealthStats | null>(null)
  const [loading, setLoading] = useState(true)

  const loadHealthData = async () => {
    setLoading(true)
    try {
      const data = await getCommunityHealthStats()
      setStats(data)
    } catch (err) {
      console.error('Falha ao carregar métricas de saúde da comunidade:', err)
      toast.error('Não foi possível carregar as métricas de saúde da comunidade.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadHealthData()
  }, [])

  if (loading || !stats) {
    return (
      <Surface className="p-12 text-center">
        <RefreshCw className="mx-auto h-8 w-8 animate-spin text-violet-600 mb-3" />
        <h3 className="text-base font-black text-foreground">Calculando Saúde da Comunidade…</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
          Consolidando atividades da semana, retenção de membros, mensagens de chat e participação
          em desafios.
        </p>
      </Surface>
    )
  }

  // Encontrar valor máximo para dimensionar as barras do gráfico diário
  const maxDailyUsers = Math.max(...stats.dailyActivity.map((d) => d.activeUsers), 1)

  return (
    <div className="space-y-6">
      {/* Banner / Cabeçalho do Painel de Saúde */}
      <Surface className="p-6 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider backdrop-blur-md mb-2">
              <Activity className="h-3.5 w-3.5 text-pink-200" />
              Monitoramento Contínuo · {stats.periodLabel}
            </div>
            <h2 className="text-xl sm:text-2xl font-black">Painel de Saúde da Comunidade</h2>
            <p className="text-xs sm:text-sm text-white/85 max-w-xl mt-1">
              Indicadores consolidados de engajamento, retenção semanal e movimentação dos grupos de
              estudo no Planner 360.
            </p>
          </div>

          <Button
            size="sm"
            onClick={() => void loadHealthData()}
            className="self-start sm:self-auto rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-xs border border-white/30 backdrop-blur-md"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Atualizar Indicadores
          </Button>
        </div>
      </Surface>

      {/* Grid Principal de Métricas Chave (Números Grandes) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Membros Ativos na Semana */}
        <Surface className="p-5 flex flex-col justify-between border-l-4 border-l-violet-600">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Ativos na Semana
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-black text-foreground">
                {stats.weeklyActiveMembersCount}
              </span>
              <span className="text-xs font-bold text-muted-foreground">
                / {stats.totalMembersCount} membros
              </span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-violet-100 dark:border-violet-900/40">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-muted-foreground">Engajamento semanal</span>
              <span className="text-violet-600 dark:text-violet-400 font-black">
                {stats.weeklyActivePercent}%
              </span>
            </div>
            <Progress
              value={stats.weeklyActivePercent}
              className="h-2 bg-violet-100 dark:bg-violet-950"
            />
            <small className="text-[10px] text-muted-foreground mt-1.5 block">
              Posts, comentários, curtidas, aulas ou chat nos últimos 7 dias.
            </small>
          </div>
        </Surface>

        {/* 2. Taxa de Retenção Semanal */}
        <Surface className="p-5 flex flex-col justify-between border-l-4 border-l-pink-500">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Retenção Semanal
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-pink-100 text-pink-600 dark:bg-pink-950 dark:text-pink-300">
                <UserCheck className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-black text-foreground">
                {stats.retentionRatePercent}%
              </span>
              <span className="text-xs font-extrabold text-emerald-600 flex items-center">
                <TrendingUp className="h-3.5 w-3.5 mr-0.5" /> Estável
              </span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-violet-100 dark:border-violet-900/40">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-muted-foreground">Ativos semana passada</span>
              <span className="font-black text-pink-600 dark:text-pink-400">
                {stats.previousWeekActiveMembersCount} membros
              </span>
            </div>
            <Progress
              value={stats.retentionRatePercent}
              className="h-2 bg-pink-100 dark:bg-pink-950"
            />
            <small className="text-[10px] text-muted-foreground mt-1.5 block">
              Membros ativos na semana anterior que continuaram ativos nesta.
            </small>
          </div>
        </Surface>

        {/* 3. Inativos há 30+ Dias */}
        <Surface className="p-5 flex flex-col justify-between border-l-4 border-l-amber-500">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Inativos (30+ Dias)
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <UserMinus className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-black text-foreground">
                {stats.inactive30DaysMembersCount}
              </span>
              <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                ({stats.inactive30DaysPercent}% da base)
              </span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-violet-100 dark:border-violet-900/40">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-muted-foreground">Novos na semana</span>
              <span className="font-black text-foreground flex items-center gap-1 text-emerald-600">
                <UserPlus className="h-3.5 w-3.5" /> +{stats.newMembersThisWeek}
              </span>
            </div>
            <small className="text-[10px] text-muted-foreground block">
              Membros sem login ou ação registrada há mais de 1 mês.
            </small>
          </div>
        </Surface>

        {/* 4. XP Distribuído & Desafios */}
        <Surface className="p-5 flex flex-col justify-between border-l-4 border-l-purple-600">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                XP Distribuído (Semana)
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                <Flame className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-black text-foreground">
                {stats.xpDistributedThisWeek.toLocaleString('pt-BR')}
              </span>
              <span className="text-xs font-bold text-purple-600 dark:text-purple-400">XP</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-violet-100 dark:border-violet-900/40">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-muted-foreground">Adesão ao Desafio</span>
              <span className="font-black text-purple-600 dark:text-purple-400">
                {stats.weeklyChallengeParticipationPercent}%
              </span>
            </div>
            <Progress
              value={stats.weeklyChallengeParticipationPercent}
              className="h-2 bg-purple-100 dark:bg-purple-950"
            />
            <small className="text-[10px] text-muted-foreground mt-1.5 block">
              Participantes do Desafio Semanal sobre os membros ativos.
            </small>
          </div>
        </Surface>
      </div>

      {/* Gráfico de Barras no Gradiente Roxo-Rosa (Últimos 7 Dias) */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-violet-100/80 pb-3 dark:border-violet-900/40">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 p-2 text-white shadow-sm">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-foreground">
                Evolução Diária da Atividade (Últimos 7 Dias)
              </h3>
              <p className="text-xs text-muted-foreground">
                Membros com login, publicações, simulados respondidos ou mensagens de chat enviadas.
              </p>
            </div>
          </div>
          <span className="text-xs font-extrabold text-violet-700 bg-violet-50 dark:bg-violet-950/60 dark:text-violet-300 px-3 py-1 rounded-full border border-violet-200/60 dark:border-violet-900 self-start sm:self-auto">
            Pico no período: {maxDailyUsers} ativos/dia
          </span>
        </div>

        {/* Barras visuais */}
        <div className="grid grid-cols-7 gap-2 sm:gap-4 pt-4 items-end min-h-[190px]">
          {stats.dailyActivity.map((day) => {
            const heightPercent = Math.max(14, Math.round((day.activeUsers / maxDailyUsers) * 100))

            return (
              <div key={day.date} className="flex flex-col items-center gap-2 group">
                <span className="text-[11px] font-black text-foreground group-hover:scale-110 transition">
                  {day.activeUsers}
                </span>

                <div className="w-full max-w-[48px] bg-violet-100 dark:bg-violet-950/40 rounded-2xl p-1 h-36 flex items-end">
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className="w-full rounded-xl bg-gradient-to-t from-violet-600 via-purple-600 to-pink-500 shadow-sm transition-all duration-500 group-hover:brightness-110"
                    title={`${day.label}: ${day.activeUsers} usuários ativos (${day.posts} posts, ${day.comments} comentários, ${day.quizAttempts} simulados)`}
                  />
                </div>

                <div className="text-center">
                  <span className="block text-[11px] font-extrabold text-foreground">
                    {day.label.split(' ')[0]}
                  </span>
                  <span className="block text-[9px] text-muted-foreground">
                    {day.label.match(/\((.*?)\)/)?.[1] || ''}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-violet-100 text-[11px] text-muted-foreground dark:border-violet-900/40">
          <span>
            Legenda: Gradiente Roxo-Rosa representa o volume diário de estudantes engajados.
          </span>
          <span className="font-bold text-violet-700 dark:text-violet-300">
            Média diária:{' '}
            {Math.round(stats.dailyActivity.reduce((acc, d) => acc + d.activeUsers, 0) / 7)}{' '}
            estudantes/dia
          </span>
        </div>
      </Surface>

      {/* Ranking dos Grupos Mais Movimentados (Top 5) */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-violet-100/80 pb-3 dark:border-violet-900/40">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-gradient-to-tr from-purple-600 to-pink-500 p-2 text-white shadow-sm">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-foreground">
                Grupos Mais Movimentados (Ranking Top 5)
              </h3>
              <p className="text-xs text-muted-foreground">
                Classificados pelo volume de mensagens trocadas no chat interno e número de membros.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-muted-foreground">
            {stats.topGroups.length} grupos avaliados
          </span>
        </div>

        {stats.topGroups.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            Nenhum grupo de estudos encontrado ainda.
          </div>
        ) : (
          <div className="space-y-3">
            {stats.topGroups.map((group, idx) => (
              <div
                key={group.groupId}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/30 dark:bg-white/[0.02] gap-3 transition hover:bg-violet-50/70"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white font-black text-xs shadow-xs">
                    #{idx + 1}
                  </span>

                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-black text-foreground">{group.name}</strong>
                      {group.is_private ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2 py-0.2 text-[9px] font-black uppercase text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                          <Lock className="h-2.5 w-2.5" /> Privado
                        </span>
                      ) : (
                        <span className="rounded-full bg-violet-100 px-2 py-0.2 text-[9px] font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          Público
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {group.membersCount} membro{group.membersCount === 1 ? '' : 's'} integrados
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-bold sm:justify-end">
                  <div className="flex items-center gap-1.5 text-violet-700 dark:text-violet-300">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>
                      {group.weeklyMessagesCount}{' '}
                      <span className="text-[10px] text-muted-foreground font-normal">
                        na semana
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <span className="text-[11px]">Total: {group.messagesCount} msgs</span>
                  </div>

                  <span className="rounded-full bg-gradient-to-r from-violet-600 to-pink-600 text-white text-[10px] font-black px-2.5 py-0.5 shadow-xs">
                    Score: {group.activityScore}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Surface>
    </div>
  )
}
