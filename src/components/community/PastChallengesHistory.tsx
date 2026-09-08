import React from 'react'
import { Trophy, Calendar, Award, Users, Flame, ArrowRight, Clock } from 'lucide-react'
import { Surface, MemberAvatar, EmptyState } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { PastChallengeItem, QuizRecord } from '@/types/community'

interface PastChallengesHistoryProps {
  challenges: PastChallengeItem[]
  loading?: boolean
  onSelectQuiz?: (quiz: QuizRecord) => void
}

export function PastChallengesHistory({
  challenges,
  loading = false,
  onSelectQuiz,
}: PastChallengesHistoryProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <Surface key={i} className="p-6 animate-pulse space-y-4">
            <div className="h-6 w-1/3 bg-violet-100 rounded-lg dark:bg-white/10" />
            <div className="h-4 w-1/2 bg-violet-50 rounded-lg dark:bg-white/5" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
              <div className="h-20 bg-violet-50 rounded-2xl dark:bg-white/5" />
              <div className="h-20 bg-violet-50 rounded-2xl dark:bg-white/5" />
              <div className="h-20 bg-violet-50 rounded-2xl dark:bg-white/5" />
            </div>
          </Surface>
        ))}
      </div>
    )
  }

  if (challenges.length === 0) {
    return (
      <Surface className="p-8 text-center space-y-4 border-violet-100 dark:border-white/5">
        <EmptyState
          icon={<Trophy className="text-amber-500" />}
          title="Nenhum desafio semanal anterior encerrado"
          description="Os desafios semanais que forem sendo concluídos ao longo dos ciclos do Planner 360 ficarão registrados aqui, com o hall da fama dos vencedores destacados no pódio!"
        />
      </Surface>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
            Hall da Fama dos Simulados
          </span>
          <h3 className="text-xl font-black text-foreground">Histórico de Desafios Semanais</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Veja as edições concluídas, média de acertos e os membros que subiram ao pódio de cada
            edição.
          </p>
        </div>
        <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300">
          {challenges.length} {challenges.length === 1 ? 'edição encerrada' : 'edições encerradas'}
        </span>
      </div>

      <div className="space-y-6">
        {challenges.map((item) => {
          const { quiz, winners, totalParticipants, averageScorePercentage, challengeEndedAt } =
            item

          const formattedEnd = challengeEndedAt
            ? new Date(challengeEndedAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })
            : 'Encerrado'

          return (
            <Surface
              key={quiz.id}
              className="overflow-hidden p-5 sm:p-7 border-violet-100/90 shadow-sm transition hover:border-violet-200 dark:border-white/5 space-y-5"
            >
              {/* Header do Desafio Encerrado */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-violet-100 pb-4 dark:border-violet-900/40">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      {quiz.track}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-300 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Encerrado em {formattedEnd}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      ⚡ Bônus: +{quiz.challenge_bonus_xp || 50} XP
                    </span>
                  </div>

                  <h4 className="text-base sm:text-lg font-black text-foreground pt-1">
                    {quiz.title}
                  </h4>
                  {quiz.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 max-w-3xl">
                      {quiz.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase block">
                      Participantes
                    </span>
                    <strong className="text-sm font-black text-foreground">
                      {totalParticipants} {totalParticipants === 1 ? 'aluno' : 'alunos'}
                    </strong>
                  </div>
                  {onSelectQuiz && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onSelectQuiz(quiz)}
                      className="rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300"
                    >
                      Treinar Questões <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Estatísticas resumidas da edição */}
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-xl bg-violet-50/70 border border-violet-100 px-3 py-1.5 font-bold text-violet-800 dark:bg-white/5 dark:border-white/5 dark:text-violet-200 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-violet-600" />
                  Média de Acertos da Edição:{' '}
                  <strong className="text-violet-900 dark:text-violet-100">
                    {averageScorePercentage}%
                  </strong>
                </span>
                <span className="rounded-xl bg-violet-50/70 border border-violet-100 px-3 py-1.5 font-bold text-violet-800 dark:bg-white/5 dark:border-white/5 dark:text-violet-200 flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  Total de Concorrentes: <strong>{totalParticipants}</strong>
                </span>
              </div>

              {/* Pódio dos Vencedores Destacados: 1º, 2º e 3º colocados */}
              <div>
                <span className="text-[11px] font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5 mb-3">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Pódio dos Campeões da Edição
                </span>

                {winners.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-violet-200 p-4 text-center text-xs text-muted-foreground dark:border-white/10">
                    Nenhuma tentativa foi registrada durante o período deste desafio.
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {winners.map((winner) => {
                      const medalEmoji =
                        winner.position === 1 ? '🥇' : winner.position === 2 ? '🥈' : '🥉'
                      const isFirst = winner.position === 1
                      const isSecond = winner.position === 2

                      return (
                        <div
                          key={winner.userId}
                          className={cn(
                            'relative rounded-2xl border p-4 flex flex-col justify-between transition shadow-xs',
                            isFirst
                              ? 'border-amber-300 bg-gradient-to-b from-amber-500/15 via-background to-amber-500/5 ring-1 ring-amber-300/40 dark:border-amber-500/40'
                              : isSecond
                                ? 'border-slate-300 bg-gradient-to-b from-slate-200/40 via-background to-transparent dark:border-slate-700'
                                : 'border-amber-700/30 bg-gradient-to-b from-orange-500/10 via-background to-transparent dark:border-amber-900/40',
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="text-2xl">{medalEmoji}</span>
                              <MemberAvatar
                                user={{
                                  name: winner.name,
                                  avatar: winner.avatar,
                                  id: winner.userId,
                                }}
                                size="sm"
                              />
                              <div>
                                <strong className="block text-xs font-black text-foreground truncate max-w-[130px]">
                                  {winner.name}
                                </strong>
                                <span className="text-[10px] text-muted-foreground font-bold">
                                  {winner.position}º Lugar Oficial
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 pt-3 border-t border-violet-100 dark:border-white/5 space-y-1 text-xs">
                            <div className="flex justify-between items-center text-[11px]">
                              <span className="text-muted-foreground">Acertos:</span>
                              <strong className="font-black text-foreground">
                                {winner.score}/{winner.totalQuestions} ({winner.percentage}%)
                              </strong>
                            </div>
                            <div className="flex justify-between items-center text-[11px]">
                              <span className="text-muted-foreground">Bônus Especial:</span>
                              <strong className="font-black text-amber-600 dark:text-amber-400">
                                +{winner.bonusXpEarned} XP
                              </strong>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </Surface>
          )
        })}
      </div>
    </div>
  )
}
