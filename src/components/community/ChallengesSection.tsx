import React from 'react'
import {
  Trophy,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Flame,
  MessageSquare,
  MessagesSquare,
  GraduationCap,
  Target,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import type { CommunityChallengeWithProgress, ChallengeType } from '@/services/challengeService'

interface ChallengesSectionProps {
  challenges: CommunityChallengeWithProgress[]
  loading?: boolean
  className?: string
  showAllLink?: boolean
  title?: string
  subtitle?: string
}

function getChallengeIcon(type: ChallengeType) {
  switch (type) {
    case 'streak':
      return <Flame className="h-4 w-4 text-orange-500" />
    case 'posts':
      return <MessageSquare className="h-4 w-4 text-violet-500" />
    case 'comments':
      return <MessagesSquare className="h-4 w-4 text-blue-500" />
    case 'lessons_watched':
      return <GraduationCap className="h-4 w-4 text-emerald-500" />
    case 'quiz_score':
      return <Target className="h-4 w-4 text-pink-500" />
    default:
      return <Trophy className="h-4 w-4 text-amber-500" />
  }
}

export const ChallengesSection: React.FC<ChallengesSectionProps> = ({
  challenges,
  loading,
  className,
  showAllLink = true,
  title = 'Desafios Ativos',
  subtitle = 'Metas práticas da semana para impulsionar seus estudos e ganhar XP extra',
}) => {
  return (
    <div
      className={cn(
        'rounded-3xl border border-violet-100/90 bg-white/95 p-5 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-4',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-pink-600 text-white shadow-2xs">
              <Trophy className="h-3.5 w-3.5" />
            </div>
            <h3 className="text-sm font-black text-foreground tracking-tight">{title}</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 uppercase">
              Ao Vivo
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">{subtitle}</p>
        </div>

        {showAllLink && (
          <Link
            to="/comunidade/conquistas"
            className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-700 hover:underline dark:text-violet-400"
          >
            <span>Ver recompensas</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-violet-100/70 bg-muted/40 animate-pulse dark:border-violet-900/30"
            />
          ))}
        </div>
      ) : challenges.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-violet-200/80 p-6 text-center text-xs text-muted-foreground dark:border-violet-900/40">
          <Trophy className="h-7 w-7 text-violet-300 mx-auto mb-2" />
          <p className="font-bold text-foreground">Nenhum desafio ativo no momento</p>
          <p className="text-[11px] mt-0.5">
            Fique ligado! Novos desafios são lançados semanalmente pela Donna.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {challenges.map((ch) => {
            const isCompleted = ch.is_completed
            const pct = isCompleted ? 100 : Math.min(100, Math.max(0, ch.progress_pct || 0))

            return (
              <div
                key={ch.id}
                className={cn(
                  'group relative flex flex-col justify-between rounded-2xl border p-4 transition-all duration-200 shadow-2xs',
                  isCompleted
                    ? 'border-emerald-300/80 bg-emerald-50/20 dark:border-emerald-800/60 dark:bg-emerald-950/20'
                    : 'border-violet-100/90 bg-white dark:border-violet-900/40 dark:bg-card hover:border-violet-300 dark:hover:border-violet-700',
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={cn(
                          'grid h-8 w-8 shrink-0 place-items-center rounded-xl shadow-2xs',
                          isCompleted
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 border border-violet-100 dark:border-violet-800',
                        )}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          getChallengeIcon(ch.type)
                        )}
                      </div>

                      <div className="min-w-0">
                        <strong className="block truncate text-xs font-black text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                          {ch.title}
                        </strong>
                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-0.5 font-medium">
                            <Clock className="h-3 w-3 text-muted-foreground/80" />
                            {ch.time_remaining_label || 'Ativo'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Badge
                      className={cn(
                        'shrink-0 text-[10px] font-black px-2 py-0.5 rounded-lg border shadow-2xs',
                        isCompleted
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800',
                      )}
                    >
                      <Sparkles className="h-2.5 w-2.5 mr-1" />+{ch.xp_reward} XP
                    </Badge>
                  </div>

                  {ch.description && (
                    <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                      {ch.description}
                    </p>
                  )}
                </div>

                {/* Barra de Progresso Real */}
                <div className="space-y-1.5 pt-3 mt-2 border-t border-violet-100/70 dark:border-violet-900/30">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="text-muted-foreground">
                      Progresso:{' '}
                      <span className="font-black text-foreground">
                        {isCompleted ? ch.goal_value : ch.current_progress}
                      </span>{' '}
                      / {ch.goal_value} {ch.unit_label}
                    </span>

                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-black">
                        <CheckCircle2 className="h-3 w-3" /> Concluído
                      </span>
                    ) : (
                      <span className="text-violet-600 dark:text-violet-400 font-black">
                        {pct}%
                      </span>
                    )}
                  </div>

                  <Progress
                    value={pct}
                    className={cn(
                      'h-2 rounded-full overflow-hidden bg-violet-100/70 dark:bg-violet-950/50',
                      isCompleted
                        ? '[&>div]:bg-gradient-to-r [&>div]:from-emerald-500 [&>div]:to-teal-500'
                        : '[&>div]:bg-gradient-to-r [&>div]:from-violet-600 [&>div]:to-pink-600',
                    )}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
