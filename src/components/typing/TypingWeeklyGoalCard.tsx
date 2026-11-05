import React, { useState, useEffect } from 'react'
import {
  Target,
  Trophy,
  CheckCircle2,
  Calendar,
  Clock,
  Zap,
  TrendingUp,
  Settings2,
  Sparkles,
  Flame,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import {
  syncWeeklyGoalProgress,
  saveWeeklyGoalTargets,
  formatYearWeekLabel,
  type WeeklyGoalSummary,
} from '@/services/weeklyGoalsService'

export interface TypingWeeklyGoalCardProps {
  userId?: string
  onGoalUpdated?: () => void
  onGoalMet?: () => void
  className?: string
}

export function TypingWeeklyGoalCard({
  userId,
  onGoalUpdated,
  onGoalMet,
  className = '',
}: TypingWeeklyGoalCardProps) {
  const [summary, setSummary] = useState<WeeklyGoalSummary | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false)
  const [saving, setSaving] = useState<boolean>(false)
  const [celebrated, setCelebrated] = useState<boolean>(false)

  // Campos do formulário de edição
  const [formSessions, setFormSessions] = useState<number>(15)
  const [formMinutes, setFormMinutes] = useState<number>(30)
  const [formWpm, setFormWpm] = useState<number>(40)
  const [formAccuracy, setFormAccuracy] = useState<number>(95)

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await syncWeeklyGoalProgress(userId)
      if (data) {
        setSummary(data)
        setFormSessions(data.currentGoal.target_sessions || 15)
        setFormMinutes(data.currentGoal.target_minutes || 30)
        setFormWpm(data.currentGoal.target_wpm || 40)
        setFormAccuracy(data.currentGoal.target_accuracy || 95)

        // Se acabou de bater e ainda não celebrou
        if (data.isAchieved && !celebrated) {
          setCelebrated(true)
          if (onGoalMet) onGoalMet()
        }
      }
    } catch (err) {
      console.warn('Erro ao carregar meta semanal:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [userId])

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!summary?.currentGoal?.id) return

    setSaving(true)
    try {
      await saveWeeklyGoalTargets(summary.currentGoal.id, {
        target_sessions: Math.max(1, formSessions),
        target_minutes: Math.max(1, formMinutes),
        target_wpm: Math.max(0, formWpm),
        target_accuracy: Math.min(100, Math.max(0, formAccuracy)),
      })
      toast.success('Metas de treino semanais atualizadas com sucesso!')
      setIsEditModalOpen(false)
      await loadData()
      if (onGoalUpdated) onGoalUpdated()
    } catch (err) {
      console.error('Erro ao salvar metas:', err)
      toast.error('Não foi possível salvar as metas.')
    } finally {
      setSaving(false)
    }
  }

  if (loading && !summary) {
    return (
      <div
        className={`p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 animate-pulse h-32 ${className}`}
      />
    )
  }

  const goal = summary?.currentGoal
  const isAchieved = summary?.isAchieved || false
  const completedSessions = goal?.completed_sessions || 0
  const targetSessions = goal?.target_sessions || 15
  const completedMinutes = goal?.completed_minutes || 0
  const targetMinutes = goal?.target_minutes || 30
  const pct = summary?.progressSessionsPct ?? 0

  return (
    <div
      className={`p-5 rounded-2xl border transition-all relative overflow-hidden shadow-xs ${
        isAchieved
          ? 'bg-gradient-to-br from-emerald-50 via-white to-teal-50/40 dark:from-emerald-950/20 dark:via-neutral-900 dark:to-neutral-900 border-emerald-300 dark:border-emerald-800'
          : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800'
      } ${className}`}
    >
      {/* Efeito de Celebração Visual Inline ao Bater Meta */}
      {isAchieved && (
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
      )}

      {/* Header do Card */}
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shadow-2xs ${
              isAchieved
                ? 'bg-emerald-600 text-white'
                : 'bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300'
            }`}
          >
            {isAchieved ? <Trophy className="w-5 h-5" /> : <Target className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black text-neutral-900 dark:text-white uppercase tracking-wider">
                Meta de Treino Semanal
              </h3>
              {isAchieved ? (
                <Badge className="bg-emerald-600 text-white text-[10px] gap-1 font-black">
                  <Sparkles className="w-3 h-3" /> Meta Batida!
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="text-violet-700 dark:text-violet-300 border-violet-300 text-[10px]"
                >
                  {goal?.year_week ? formatYearWeekLabel(goal.year_week) : 'Semana Atual'}
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Constância de digitação calculada automaticamente a cada treino.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsEditModalOpen(true)}
          className="h-8 px-2.5 rounded-xl text-xs font-bold gap-1 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900"
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Ajustar Metas</span>
        </Button>
      </div>

      {/* Barra de Progresso Principal: Sessões */}
      <div className="space-y-1.5 mb-4">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
            <CheckCircle2
              className={`w-4 h-4 ${isAchieved ? 'text-emerald-600' : 'text-violet-600'}`}
            />
            Sessões Completadas na Semana
          </span>
          <span className="font-black text-neutral-900 dark:text-white text-sm">
            {completedSessions} / {targetSessions}{' '}
            <span className="text-[11px] font-normal text-neutral-400">({pct}%)</span>
          </span>
        </div>

        {/* Barra Visual */}
        <div className="h-3 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden p-0.5 border border-neutral-200/60 dark:border-neutral-700/60">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              isAchieved
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 shadow-xs'
                : 'bg-gradient-to-r from-violet-600 to-indigo-500'
            }`}
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
      </div>

      {/* Mini Métricas de Apoio: Minutos, Melhor WPM e Precisão Média */}
      <div className="grid grid-cols-3 gap-2.5 pt-1 border-t border-neutral-100 dark:border-neutral-800">
        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 text-center space-y-0.5">
          <div className="text-[10px] font-bold text-neutral-400 flex items-center justify-center gap-1">
            <Clock className="w-3 h-3" /> Minutos
          </div>
          <div className="text-xs font-black text-neutral-900 dark:text-white">
            {completedMinutes} / {targetMinutes} min
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 text-center space-y-0.5">
          <div className="text-[10px] font-bold text-neutral-400 flex items-center justify-center gap-1">
            <Zap className="w-3 h-3" /> Melhor WPM
          </div>
          <div className="text-xs font-black text-violet-700 dark:text-violet-300">
            {goal?.best_wpm || 0}{' '}
            <span className="text-[10px] font-normal text-neutral-400">
              (alvo {goal?.target_wpm || 40})
            </span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 text-center space-y-0.5">
          <div className="text-[10px] font-bold text-neutral-400 flex items-center justify-center gap-1">
            <TrendingUp className="w-3 h-3" /> Precisão Média
          </div>
          <div className="text-xs font-black text-emerald-600 dark:text-emerald-400">
            {goal?.avg_accuracy || 0}%{' '}
            <span className="text-[10px] font-normal text-neutral-400">
              (alvo {goal?.target_accuracy || 95}%)
            </span>
          </div>
        </div>
      </div>

      {/* Histórico das Últimas Semanas (Bateu / Não Bateu) */}
      {summary?.history && summary.history.length > 1 && (
        <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[11px] font-bold text-neutral-500 mb-2">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Histórico Semanal Anterior
            </span>
            <span>Bateu / Não Bateu</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {summary.history.slice(1, 7).map((h, i) => (
              <div
                key={i}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border ${
                  h.achieved
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-neutral-50 dark:bg-neutral-800/40 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
                }`}
                title={`${formatYearWeekLabel(h.year_week)}: ${h.completed_sessions}/${h.target_sessions} sessões · ${h.best_wpm} WPM`}
              >
                <span>{h.year_week.replace(/^\d{4}-/, '')}:</span>
                <span>{h.achieved ? '🏆 Bateu' : `${h.completed_sessions} sessões`}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal de Ajuste das Metas */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-md bg-white dark:bg-neutral-900 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Target className="w-5 h-5 text-violet-600" />
              Configurar Metas de Treino Semanal
            </DialogTitle>
            <DialogDescription className="text-xs">
              Defina suas metas para manter consistência e evolução contínua no teclado.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveGoal} className="space-y-3.5 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Sessões por Semana</Label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={formSessions}
                  onChange={(e) => setFormSessions(Number(e.target.value))}
                  className="rounded-xl h-9 text-xs"
                />
                <span className="text-[10px] text-neutral-400">Ex.: 15 treinos/semana</span>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Minutos de Prática</Label>
                <Input
                  type="number"
                  min={5}
                  max={600}
                  value={formMinutes}
                  onChange={(e) => setFormMinutes(Number(e.target.value))}
                  className="rounded-xl h-9 text-xs"
                />
                <span className="text-[10px] text-neutral-400">Ex.: 30 minutos</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Velocidade Alvo (WPM)</Label>
                <Input
                  type="number"
                  min={10}
                  max={200}
                  value={formWpm}
                  onChange={(e) => setFormWpm(Number(e.target.value))}
                  className="rounded-xl h-9 text-xs"
                />
                <span className="text-[10px] text-neutral-400">Pico mínimo almejado</span>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Precisão Mínima (%)</Label>
                <Input
                  type="number"
                  min={80}
                  max={100}
                  value={formAccuracy}
                  onChange={(e) => setFormAccuracy(Number(e.target.value))}
                  className="rounded-xl h-9 text-xs"
                />
                <span className="text-[10px] text-neutral-400">Taxa mínima de acerto</span>
              </div>
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditModalOpen(false)}
                className="rounded-xl text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white"
              >
                {saving ? 'Salvando...' : 'Salvar Metas'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
