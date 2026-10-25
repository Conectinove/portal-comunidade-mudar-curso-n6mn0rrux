import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Target,
  Zap,
  CheckCircle2,
  Clock,
  Calendar,
  Settings,
  ArrowUpRight,
  Trophy,
} from 'lucide-react'
import { TypingGoalProgressComparison, TypingGoalData } from '@/services/typingGoalsService'
import { TypingGoalModal } from './TypingGoalModal'

interface TypingGoalProgressCardProps {
  userId: string
  comparison: TypingGoalProgressComparison
  onGoalUpdated?: (goal: TypingGoalData) => void
  onPracticeClick?: () => void
}

export function TypingGoalProgressCard({
  userId,
  comparison,
  onGoalUpdated,
  onPracticeClick,
}: TypingGoalProgressCardProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const { goal, currentBestWpm, currentAvgAccuracy, currentDailyMinutes, currentWeeklySessions } =
    comparison

  return (
    <>
      <Card className="rounded-3xl border border-violet-100/90 bg-white/90 dark:border-violet-900/40 dark:bg-card/90 shadow-sm overflow-hidden">
        <CardHeader className="p-4 pb-3 border-b border-violet-100/70 dark:border-violet-900/40 flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-xs font-black text-foreground flex items-center gap-1.5">
                Meta de Digitação
                {comparison.isOverallAchieved && (
                  <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[9px] py-0 font-bold">
                    <Trophy className="h-2.5 w-2.5 mr-1" />
                    Meta Conquistada!
                  </Badge>
                )}
              </CardTitle>
              <p className="text-[11px] text-muted-foreground">
                {goal?.active ? 'Acompanhamento de ritmo e precisão' : 'Meta inativa no momento'}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setModalOpen(true)}
            className="h-7 text-xs text-muted-foreground hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/40 rounded-xl"
          >
            <Settings className="h-3.5 w-3.5 mr-1" />
            Ajustar
          </Button>
        </CardHeader>

        <CardContent className="p-4 space-y-3.5">
          {!goal?.active ? (
            <div className="text-center py-4 space-y-2">
              <p className="text-xs text-muted-foreground">
                Você ainda não ativou sua meta personalizada de digitação.
              </p>
              <Button
                size="sm"
                onClick={() => setModalOpen(true)}
                className="bg-violet-600 hover:bg-violet-700 text-white text-xs h-7 rounded-xl font-bold"
              >
                Definir Minha Meta Agora
              </Button>
            </div>
          ) : (
            <>
              {/* Progresso Geral */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-bold">Progresso Geral:</span>
                  <span className="font-black text-violet-600 dark:text-violet-400">
                    {comparison.overallProgressPct}%
                  </span>
                </div>
                <Progress
                  value={comparison.overallProgressPct}
                  className="h-2 bg-violet-100 dark:bg-violet-950/60"
                />
              </div>

              {/* Grid 2x2: WPM, Precisão, Minutos, Sessões */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {/* WPM */}
                <div className="p-2.5 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1 font-bold">
                      <Zap className="h-3 w-3 text-violet-500" /> WPM
                    </span>
                    <span className="text-[10px]">Alvo: {goal.targetWpm}</span>
                  </div>
                  <div className="text-sm font-black text-foreground flex items-center justify-between">
                    <span>
                      {currentBestWpm}{' '}
                      <span className="text-[10px] text-muted-foreground font-normal">WPM</span>
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[9px] py-0 rounded-lg ${
                        comparison.isWpmAchieved
                          ? 'border-emerald-600/40 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 font-bold'
                          : 'border-violet-200 dark:border-violet-800 text-muted-foreground'
                      }`}
                    >
                      {comparison.wpmProgressPct}%
                    </Badge>
                  </div>
                  <Progress
                    value={comparison.wpmProgressPct}
                    className="h-1 bg-violet-100 dark:bg-violet-950/50"
                  />
                </div>

                {/* Precisão */}
                <div className="p-2.5 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1 font-bold">
                      <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Precisão
                    </span>
                    <span className="text-[10px]">Alvo: {goal.targetAccuracy}%</span>
                  </div>
                  <div className="text-sm font-black text-foreground flex items-center justify-between">
                    <span>{currentAvgAccuracy}%</span>
                    <Badge
                      variant="outline"
                      className={`text-[9px] py-0 rounded-lg ${
                        comparison.isAccuracyAchieved
                          ? 'border-emerald-600/40 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 font-bold'
                          : 'border-violet-200 dark:border-violet-800 text-muted-foreground'
                      }`}
                    >
                      {comparison.accuracyProgressPct}%
                    </Badge>
                  </div>
                  <Progress
                    value={comparison.accuracyProgressPct}
                    className="h-1 bg-violet-100 dark:bg-violet-950/50"
                  />
                </div>

                {/* Treino Diário */}
                <div className="p-2.5 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1 font-bold">
                      <Clock className="h-3 w-3 text-amber-500" /> Hoje
                    </span>
                    <span className="text-[10px]">Alvo: {goal.dailyMinutes}m</span>
                  </div>
                  <div className="text-sm font-black text-foreground flex items-center justify-between">
                    <span>
                      {currentDailyMinutes}{' '}
                      <span className="text-[10px] text-muted-foreground font-normal">min</span>
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[9px] py-0 rounded-lg border-violet-200 dark:border-violet-800 text-muted-foreground"
                    >
                      {comparison.minutesProgressPct}%
                    </Badge>
                  </div>
                  <Progress
                    value={comparison.minutesProgressPct}
                    className="h-1 bg-violet-100 dark:bg-violet-950/50"
                  />
                </div>

                {/* Sessões Semanais */}
                <div className="p-2.5 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1 font-bold">
                      <Calendar className="h-3 w-3 text-violet-500" /> Semana
                    </span>
                    <span className="text-[10px]">Alvo: {goal.weeklySessions}s</span>
                  </div>
                  <div className="text-sm font-black text-foreground flex items-center justify-between">
                    <span>
                      {currentWeeklySessions}{' '}
                      <span className="text-[10px] text-muted-foreground font-normal">sessões</span>
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[9px] py-0 rounded-lg border-violet-200 dark:border-violet-800 text-muted-foreground"
                    >
                      {comparison.sessionsProgressPct}%
                    </Badge>
                  </div>
                  <Progress
                    value={comparison.sessionsProgressPct}
                    className="h-1 bg-violet-100 dark:bg-violet-950/50"
                  />
                </div>
              </div>

              {onPracticeClick && (
                <div className="pt-1">
                  <Button
                    onClick={onPracticeClick}
                    size="sm"
                    className="w-full bg-violet-600 hover:bg-violet-700 text-white text-xs h-8 rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <span>Praticar no Typing Lab</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <TypingGoalModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        userId={userId}
        currentGoal={goal}
        onSaved={onGoalUpdated}
      />
    </>
  )
}
