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
      <Card className="bg-slate-900/60 border-violet-900/30 overflow-hidden">
        <CardHeader className="p-4 pb-2 border-b border-slate-800 flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-white flex items-center gap-1.5">
                Meta de Digitação
                {comparison.isOverallAchieved && (
                  <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] py-0">
                    <Trophy className="h-2.5 w-2.5 mr-1" />
                    Meta Conquistada!
                  </Badge>
                )}
              </CardTitle>
              <p className="text-[11px] text-slate-400">
                {goal?.active ? 'Acompanhamento de ritmo e precisão' : 'Meta inativa no momento'}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setModalOpen(true)}
            className="h-7 text-xs text-slate-400 hover:text-violet-300 hover:bg-violet-950/30"
          >
            <Settings className="h-3.5 w-3.5 mr-1" />
            Ajustar
          </Button>
        </CardHeader>

        <CardContent className="p-4 space-y-3.5">
          {!goal?.active ? (
            <div className="text-center py-4 space-y-2">
              <p className="text-xs text-slate-400">
                Você ainda não ativou sua meta personalizada de digitação.
              </p>
              <Button
                size="sm"
                onClick={() => setModalOpen(true)}
                className="bg-violet-600 hover:bg-violet-700 text-white text-xs h-7"
              >
                Definir Minha Meta Agora
              </Button>
            </div>
          ) : (
            <>
              {/* Progresso Geral */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-medium">Progresso Geral da Meta:</span>
                  <span className="font-bold text-violet-300">
                    {comparison.overallProgressPct}%
                  </span>
                </div>
                <Progress value={comparison.overallProgressPct} className="h-2 bg-slate-800" />
              </div>

              {/* Grid 2x2: WPM, Precisão, Minutos, Sessões */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {/* WPM */}
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Zap className="h-3 w-3 text-violet-400" /> WPM
                    </span>
                    <span className="text-slate-500">Alvo: {goal.targetWpm}</span>
                  </div>
                  <div className="text-sm font-bold text-white flex items-center justify-between">
                    <span>
                      {currentBestWpm}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">WPM</span>
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] py-0 ${
                        comparison.isWpmAchieved
                          ? 'border-emerald-600/40 text-emerald-400 bg-emerald-950/20'
                          : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      {comparison.wpmProgressPct}%
                    </Badge>
                  </div>
                  <Progress value={comparison.wpmProgressPct} className="h-1 bg-slate-800" />
                </div>

                {/* Precisão */}
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" /> Precisão
                    </span>
                    <span className="text-slate-500">Alvo: {goal.targetAccuracy}%</span>
                  </div>
                  <div className="text-sm font-bold text-white flex items-center justify-between">
                    <span>{currentAvgAccuracy}%</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] py-0 ${
                        comparison.isAccuracyAchieved
                          ? 'border-emerald-600/40 text-emerald-400 bg-emerald-950/20'
                          : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      {comparison.accuracyProgressPct}%
                    </Badge>
                  </div>
                  <Progress value={comparison.accuracyProgressPct} className="h-1 bg-slate-800" />
                </div>

                {/* Treino Diário */}
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-amber-400" /> Hoje
                    </span>
                    <span className="text-slate-500">Alvo: {goal.dailyMinutes}m</span>
                  </div>
                  <div className="text-sm font-bold text-white flex items-center justify-between">
                    <span>
                      {currentDailyMinutes}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">min</span>
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 border-slate-800 text-slate-400"
                    >
                      {comparison.minutesProgressPct}%
                    </Badge>
                  </div>
                  <Progress value={comparison.minutesProgressPct} className="h-1 bg-slate-800" />
                </div>

                {/* Sessões Semanais */}
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-violet-400" /> Semana
                    </span>
                    <span className="text-slate-500">Alvo: {goal.weeklySessions}s</span>
                  </div>
                  <div className="text-sm font-bold text-white flex items-center justify-between">
                    <span>
                      {currentWeeklySessions}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">sessões</span>
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 border-slate-800 text-slate-400"
                    >
                      {comparison.sessionsProgressPct}%
                    </Badge>
                  </div>
                  <Progress value={comparison.sessionsProgressPct} className="h-1 bg-slate-800" />
                </div>
              </div>

              {onPracticeClick && (
                <div className="pt-1">
                  <Button
                    onClick={onPracticeClick}
                    size="sm"
                    className="w-full bg-violet-600 hover:bg-violet-700 text-white text-xs h-8 flex items-center justify-center gap-1.5 shadow-sm"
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
