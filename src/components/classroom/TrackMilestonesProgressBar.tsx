// src/components/classroom/TrackMilestonesProgressBar.tsx
import React, { useState } from 'react'
import { CheckCircle2, Zap, Flame, Star, Trophy, Sparkles, Gift } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { recordGamificationEvent } from '@/services/gamificationService'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from '@/hooks/use-toast'
import type { TrackMilestoneItem } from '@/services/learningTracksService'

interface TrackMilestonesProgressBarProps {
  progressPercent: number
  milestones?: TrackMilestoneItem[]
  trackTitle?: string
  trackId?: string
  showRewardActions?: boolean
  className?: string
  onRewardClaimed?: (milestone: TrackMilestoneItem) => void
}

const DEFAULT_MILESTONES: TrackMilestoneItem[] = [
  {
    id: 'm25',
    track: '',
    percentage: 25,
    title: 'Primeiro Impulso (25%)',
    badge_icon: 'Zap',
    badge_label: 'Impulso Inicial',
    xp_reward: 100,
  },
  {
    id: 'm50',
    track: '',
    percentage: 50,
    title: 'Metade do Caminho (50%)',
    badge_icon: 'Flame',
    badge_label: 'Rumo ao Topo',
    xp_reward: 250,
  },
  {
    id: 'm75',
    track: '',
    percentage: 75,
    title: 'Especialista em Formação (75%)',
    badge_icon: 'Star',
    badge_label: 'Quase Mestre',
    xp_reward: 400,
  },
  {
    id: 'm100',
    track: '',
    percentage: 100,
    title: 'Mestre da Trilha (100%)',
    badge_icon: 'Trophy',
    badge_label: 'Mestre da Trilha',
    xp_reward: 800,
  },
]

export const TrackMilestonesProgressBar: React.FC<TrackMilestonesProgressBarProps> = ({
  progressPercent,
  milestones = DEFAULT_MILESTONES,
  trackTitle = 'Trilha de Aprendizado',
  trackId = 'track',
  showRewardActions = true,
  className,
  onRewardClaimed,
}) => {
  const { user } = useAuth()
  const [claimingId, setClaimingId] = useState<string | null>(null)
  const [claimedMap, setClaimedMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(`claimed_milestones_${user?.id || 'guest'}`)
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })

  // Lista normalizada de marcos ordenados por percentual
  const sortedMilestones = (milestones.length > 0 ? milestones : DEFAULT_MILESTONES)
    .slice()
    .sort((a, b) => a.percentage - b.percentage)

  const renderIcon = (iconName?: string, achieved?: boolean) => {
    const sizeClass = 'h-3.5 w-3.5'
    switch (iconName?.toLowerCase()) {
      case 'flame':
      case 'fogo':
        return <Flame className={sizeClass} />
      case 'star':
      case 'estrela':
        return <Star className={sizeClass} />
      case 'trophy':
      case 'trofeu':
        return <Trophy className={sizeClass} />
      case 'zap':
      case 'raio':
      default:
        return <Zap className={sizeClass} />
    }
  }

  const handleClaimReward = async (milestone: TrackMilestoneItem) => {
    if (!user) {
      toast({
        title: 'Login necessário',
        description: 'Faça login para acumular seus pontos de XP na gamificação.',
        variant: 'destructive',
      })
      return
    }

    const claimKey = `${trackId}_${milestone.percentage}`
    if (claimedMap[claimKey]) {
      toast({
        title: 'XP já resgatado',
        description: `Você já resgatou os ${milestone.xp_reward} XP deste marco de ${milestone.percentage}%.`,
      })
      return
    }

    setClaimingId(milestone.id)
    try {
      const res = await recordGamificationEvent({
        userId: user.id,
        tipo: milestone.percentage === 100 ? 'curso_concluido' : 'aula_assistida',
        pontos: milestone.xp_reward,
        metadata: {
          origem: 'track_milestone',
          trackId,
          trackTitle,
          percentage: milestone.percentage,
          milestoneTitle: milestone.title,
        },
        force: true,
      })

      if (res.success) {
        const updated = { ...claimedMap, [claimKey]: true }
        setClaimedMap(updated)
        try {
          localStorage.setItem(`claimed_milestones_${user.id}`, JSON.stringify(updated))
        } catch {
          /* ignore */
        }

        toast({
          title: `🎉 +${milestone.xp_reward} XP Conquistados!`,
          description: `Marco de ${milestone.percentage}% alcançado na trilha "${trackTitle}"! Badge: ${milestone.badge_label || milestone.title}.`,
        })

        if (onRewardClaimed) {
          onRewardClaimed(milestone)
        }
      } else {
        toast({
          title: 'Aviso',
          description: res.message || 'Marco já contabilizado na sua pontuação.',
        })
      }
    } catch (err: any) {
      console.warn('Erro ao conceder XP do marco:', err)
      toast({
        title: 'Erro ao resgatar XP',
        description: 'Não foi possível registrar o marco neste momento.',
        variant: 'destructive',
      })
    } finally {
      setClaimingId(null)
    }
  }

  const currentPercent = Math.min(100, Math.max(0, Math.round(progressPercent)))

  return (
    <div className={cn('space-y-4 pt-1', className)}>
      {/* Barra de Progresso com Marcadores */}
      <div className="relative pt-6 pb-2">
        {/* Trilho Base */}
        <div className="relative h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 rounded-full transition-all duration-700 ease-out"
            style={{ width: `${currentPercent}%` }}
          />
        </div>

        {/* Pinos / Marcadores Posicionados exatamente nas porcentagens */}
        <TooltipProvider delayDuration={150}>
          <div className="absolute inset-x-0 top-0 h-full pointer-events-none">
            {sortedMilestones.map((milestone) => {
              const isAchieved = currentPercent >= milestone.percentage
              const claimKey = `${trackId}_${milestone.percentage}`
              const isClaimed = Boolean(claimedMap[claimKey])
              const posPercent = Math.min(98, Math.max(2, milestone.percentage))

              return (
                <div
                  key={milestone.id || milestone.percentage}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-auto"
                  style={{ left: `${posPercent}%` }}
                >
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => {
                          if (isAchieved && !isClaimed && showRewardActions) {
                            void handleClaimReward(milestone)
                          }
                        }}
                        className={cn(
                          'group relative flex items-center justify-center rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2',
                          isAchieved
                            ? 'h-8 w-8 bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md ring-2 ring-white dark:ring-slate-900 scale-105 hover:scale-115'
                            : 'h-6 w-6 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-600 hover:scale-110',
                          isClaimed && 'ring-emerald-400 dark:ring-emerald-500 ring-2',
                        )}
                        aria-label={`Marco de ${milestone.percentage}%: ${milestone.title}`}
                      >
                        {isClaimed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-100" />
                        ) : (
                          renderIcon(milestone.badge_icon, isAchieved)
                        )}

                        {/* Indicador pulsante se alcançado e não resgatado */}
                        {isAchieved && !isClaimed && showRewardActions && (
                          <span className="absolute -top-1 -right-1 flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-pink-500" />
                          </span>
                        )}
                      </button>
                    </TooltipTrigger>

                    <TooltipContent
                      side="top"
                      className="max-w-xs p-2.5 rounded-xl border border-violet-200 dark:border-violet-900 bg-popover/95 backdrop-blur-md shadow-lg"
                    >
                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black text-foreground">
                            {milestone.percentage}% · {milestone.title}
                          </span>
                          <Badge
                            variant={isAchieved ? 'default' : 'secondary'}
                            className={cn(
                              'text-[9px] font-black',
                              isAchieved
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
                            )}
                          >
                            {isAchieved ? (isClaimed ? 'Resgatado' : 'Alcançado!') : 'Pendente'}
                          </Badge>
                        </div>

                        {milestone.description && (
                          <p className="text-[11px] text-muted-foreground leading-snug">
                            {milestone.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[10px]">
                          <span className="font-bold text-violet-600 dark:text-violet-400 flex items-center gap-1">
                            <Sparkles className="h-3 w-3 text-pink-500" />+{milestone.xp_reward} XP
                          </span>
                          <span className="text-muted-foreground font-medium">
                            {milestone.badge_label || `Badge ${milestone.percentage}%`}
                          </span>
                        </div>

                        {isAchieved && !isClaimed && showRewardActions && (
                          <p className="text-[10px] text-pink-600 font-bold text-center pt-0.5 animate-pulse">
                            Clique no marcador para resgatar o XP!
                          </p>
                        )}
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </div>
              )
            })}
          </div>
        </TooltipProvider>
      </div>

      {/* Grade Inferior com os 4 Cards dos Marcos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        {sortedMilestones.map((milestone) => {
          const isAchieved = currentPercent >= milestone.percentage
          const claimKey = `${trackId}_${milestone.percentage}`
          const isClaimed = Boolean(claimedMap[claimKey])
          const isClaiming = claimingId === milestone.id

          return (
            <div
              key={milestone.id || milestone.percentage}
              className={cn(
                'rounded-xl p-2.5 border transition-all text-left flex flex-col justify-between gap-1.5',
                isAchieved
                  ? isClaimed
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-violet-300 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/30 ring-1 ring-violet-500/20'
                  : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 opacity-80',
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  {renderIcon(milestone.badge_icon, isAchieved)}
                  {milestone.percentage}%
                </span>
                <span
                  className={cn(
                    'text-[10px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5',
                    isAchieved
                      ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
                  )}
                >
                  +{milestone.xp_reward} XP
                </span>
              </div>

              <div>
                <h5
                  className="text-[11px] font-bold text-foreground truncate"
                  title={milestone.title}
                >
                  {milestone.badge_label || milestone.title}
                </h5>
                <p className="text-[10px] text-muted-foreground">
                  {isAchieved
                    ? isClaimed
                      ? 'Recompensa resgatada'
                      : 'Marco conquistado!'
                    : `Faltam ${Math.max(0, milestone.percentage - currentPercent)}%`}
                </p>
              </div>

              {/* Botão de resgate inline se atingido e ainda não resgatado */}
              {isAchieved && !isClaimed && showRewardActions && (
                <Button
                  size="sm"
                  onClick={() => void handleClaimReward(milestone)}
                  disabled={isClaiming}
                  className="h-6 w-full text-[10px] font-black bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white rounded-lg shadow-2xs gap-1 mt-0.5"
                >
                  <Gift className="h-2.5 w-2.5" />
                  {isClaiming ? 'Resgatando...' : 'Resgatar XP'}
                </Button>
              )}

              {isClaimed && (
                <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  <CheckCircle2 className="h-3 w-3" /> Resgatado
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
