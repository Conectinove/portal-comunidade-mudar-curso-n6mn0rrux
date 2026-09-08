import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Flame,
  Gift,
  LoaderCircle,
  PartyPopper,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Surface, Confetti } from '@/components/community/CommunityUI'
import type { OnboardingStep, UserOnboardingRecord } from '@/types/community'
import { cn } from '@/lib/utils'

interface OnboardingChecklistCardProps {
  steps: OnboardingStep[]
  percent: number
  completedCount: number
  totalCount: number
  onboardingRecord: UserOnboardingRecord | null
  claimingReward: boolean
  onDismiss: () => void
  onClaimReward?: () => void
}

export function OnboardingChecklistCard({
  steps,
  percent,
  completedCount,
  totalCount,
  onboardingRecord,
  claimingReward,
  onDismiss,
  onClaimReward,
}: OnboardingChecklistCardProps) {
  const [expanded, setExpanded] = useState(true)
  const [showConfetti, setShowConfetti] = useState(false)

  const isAllDone = completedCount === totalCount
  const isRewardClaimed = Boolean(onboardingRecord?.reward_claimed)

  // Próximo passo pendente
  const nextPendingStep = steps.find((s) => !s.completed)

  return (
    <>
      <Confetti active={showConfetti} onDone={() => setShowConfetti(false)} />

      <Surface className="relative overflow-hidden rounded-3xl border border-violet-200/80 bg-gradient-to-br from-violet-500/10 via-pink-500/10 to-amber-500/5 p-5 shadow-sm transition-all dark:border-violet-900/60 dark:from-violet-950/40 dark:via-pink-950/30">
        {/* Glow de fundo */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-to-br from-pink-500/20 to-violet-600/20 blur-3xl" />

        {/* Top Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 text-white shadow-md shadow-violet-500/25">
              {isAllDone ? (
                <PartyPopper className="h-6 w-6 animate-bounce" />
              ) : (
                <Sparkles className="h-5 w-5 text-pink-200" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
                  {isAllDone ? 'Trilha Completa 🎉' : 'Primeiros Passos'}
                </span>
                <span className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
                  +50 XP de Bônus
                </span>
              </div>
              <h3 className="mt-0.5 text-base font-black text-foreground">
                {isAllDone
                  ? 'Você concluiu todos os primeiros passos da comunidade!'
                  : 'Sua Trilha de Boas-Vindas na MudarCurso'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="rounded-full p-1.5 text-muted-foreground hover:bg-violet-100/60 dark:hover:bg-white/10 transition"
              title={expanded ? 'Recolher checklist' : 'Expandir checklist'}
            >
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full p-1.5 text-muted-foreground hover:bg-violet-100/60 hover:text-foreground dark:hover:bg-white/10 transition"
              title="Dispensar aviso do onboarding"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Barra de Progresso em Gradiente */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-muted-foreground">
              Progresso do Checklist:{' '}
              <span className="text-foreground">
                {completedCount} de {totalCount} concluídos
              </span>
            </span>
            <span className="bg-gradient-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent">
              {percent}% concluído
            </span>
          </div>

          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-500 to-pink-500 transition-all duration-500 shadow-xs"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* Dica para o próximo passo pendente se não completou tudo */}
        {!isAllDone && nextPendingStep && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-200/60 bg-white/70 p-3 backdrop-blur-xs dark:border-violet-900/40 dark:bg-card/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-lg">{nextPendingStep.icon}</span>
              <div className="min-w-0">
                <span className="block text-xs font-black text-foreground truncate">
                  Próxima dica: {nextPendingStep.title}
                </span>
                <span className="block text-[11px] text-muted-foreground truncate">
                  {nextPendingStep.description}
                </span>
              </div>
            </div>
            <Link to={nextPendingStep.actionUrl}>
              <Button
                size="sm"
                className="gradient-button rounded-full h-7 px-3 text-[11px] font-black shrink-0"
              >
                {nextPendingStep.actionLabel}
                <ExternalLink className="ml-1 h-3 w-3" />
              </Button>
            </Link>
          </div>
        )}

        {/* Bloco de 100% Concluído e Recompensa */}
        {isAllDone && (
          <div className="mt-4 rounded-2xl border border-pink-200 bg-gradient-to-r from-pink-500/15 via-purple-500/15 to-violet-600/15 p-4 text-center dark:border-pink-900/50">
            <div className="flex items-center justify-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <strong className="text-sm font-black text-foreground">
                Incrível! Você explorou todas as áreas essenciais.
              </strong>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {isRewardClaimed
                ? 'Seu bônus de +50 XP de boas-vindas já foi creditado no seu perfil! Continue evoluindo.'
                : 'Resgate agora seu bônus de boas-vindas de +50 XP para seu ranking mensal e nível!'}
            </p>
            {!isRewardClaimed && onClaimReward && (
              <Button
                onClick={() => {
                  setShowConfetti(true)
                  onClaimReward()
                }}
                disabled={claimingReward}
                className="gradient-button rounded-full font-black text-xs h-9 px-6 mt-3 shadow-md"
              >
                {claimingReward ? (
                  <LoaderCircle className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Gift className="mr-1.5 h-4 w-4" />
                )}
                Resgatar Recompensa (+50 XP) 🎁
              </Button>
            )}
          </div>
        )}

        {/* Lista expansível de itens com verificação em tempo real */}
        {expanded && (
          <div className="mt-4 space-y-2 border-t border-violet-100 pt-3 dark:border-violet-900/40">
            <div className="grid gap-2 sm:grid-cols-2">
              {steps.map((step) => {
                return (
                  <div
                    key={step.id}
                    className={cn(
                      'flex items-center justify-between gap-2.5 rounded-2xl border p-2.5 transition',
                      step.completed
                        ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-950/60 dark:bg-emerald-950/20'
                        : 'border-violet-100 bg-white/50 hover:bg-white dark:border-violet-900/30 dark:bg-card/40 dark:hover:bg-card',
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="shrink-0">
                        {step.completed ? (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                            <CheckCircle2 className="h-4 w-4" />
                          </span>
                        ) : (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-violet-200 bg-violet-50 text-[11px] font-extrabold text-violet-500 dark:border-violet-800 dark:bg-violet-950">
                            {step.icon}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <strong
                          className={cn(
                            'block text-xs font-black truncate',
                            step.completed
                              ? 'text-emerald-950 dark:text-emerald-300 line-through opacity-85'
                              : 'text-foreground',
                          )}
                        >
                          {step.title}
                        </strong>
                        <p className="text-[10px] text-muted-foreground line-clamp-1">
                          {step.description}
                        </p>
                      </div>
                    </div>

                    {!step.completed && (
                      <Link to={step.actionUrl} className="shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[10px] font-extrabold text-violet-600 hover:text-violet-700 hover:bg-violet-100/50 dark:text-violet-400 rounded-full"
                          title={step.actionLabel}
                        >
                          Ir <ChevronRight className="ml-0.5 h-3 w-3" />
                        </Button>
                      </Link>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Surface>
    </>
  )
}
