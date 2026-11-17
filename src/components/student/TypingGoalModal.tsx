import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Target, Zap, CheckCircle2, Clock, Calendar, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import {
  TypingGoalData,
  saveUserTypingGoal,
  ACCURACY_GOAL_PERIOD_OPTIONS,
  type TypingAccuracyGoalPeriod,
} from '@/services/typingGoalsService'

interface TypingGoalModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  currentGoal: TypingGoalData | null
  onSaved?: (saved: TypingGoalData) => void
}

export function TypingGoalModal({
  open,
  onOpenChange,
  userId,
  currentGoal,
  onSaved,
}: TypingGoalModalProps) {
  const [targetWpm, setTargetWpm] = useState(currentGoal?.targetWpm || 55)
  const [targetAccuracy, setTargetAccuracy] = useState(currentGoal?.targetAccuracy || 95)
  const [accuracyPeriod, setAccuracyPeriod] = useState<TypingAccuracyGoalPeriod>(
    currentGoal?.accuracyPeriod || 'geral',
  )
  const [accuracyTargetDate, setAccuracyTargetDate] = useState(
    currentGoal?.accuracyTargetDate || '',
  )
  const [dailyMinutes, setDailyMinutes] = useState(currentGoal?.dailyMinutes || 15)
  const [weeklySessions, setWeeklySessions] = useState(currentGoal?.weeklySessions || 5)
  const [active, setActive] = useState(currentGoal?.active ?? true)
  const [saving, setSaving] = useState(false)

  // Atualizar inputs caso a prop mude
  const handleOpen = (isOpen: boolean) => {
    if (isOpen && currentGoal) {
      setTargetWpm(currentGoal.targetWpm || 55)
      setTargetAccuracy(currentGoal.targetAccuracy || 95)
      setAccuracyPeriod(currentGoal.accuracyPeriod || 'geral')
      setAccuracyTargetDate(currentGoal.accuracyTargetDate || '')
      setDailyMinutes(currentGoal.dailyMinutes || 15)
      setWeeklySessions(currentGoal.weeklySessions || 5)
      setActive(currentGoal.active ?? true)
    }
    onOpenChange(isOpen)
  }

  const handleSave = async () => {
    if (!userId) {
      toast.error('Aluno não autenticado')
      return
    }

    setSaving(true)
    try {
      const saved = await saveUserTypingGoal(userId, {
        targetWpm,
        targetAccuracy,
        dailyMinutes,
        weeklySessions,
        active,
        accuracyPeriod,
        accuracyTargetDate,
      })
      toast.success('Metas de digitação atualizadas com sucesso!', {
        description: `Alvo: ${targetWpm} WPM com ${targetAccuracy}% de precisão.`,
      })
      onSaved?.(saved)
      onOpenChange(false)
    } catch (err: any) {
      toast.error('Erro ao salvar meta', { description: err?.message || 'Tente novamente' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-md bg-slate-950 border-violet-900/40 text-slate-100 p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-violet-900/30 bg-gradient-to-r from-violet-950/40 to-slate-950">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                Minhas Metas de Digitação
                <Sparkles className="h-4 w-4 text-violet-400" />
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Personalize sua velocidade alvo, precisão e rotina de treino no Typing Lab.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
          {/* Status Ativo/Inativo */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="space-y-0.5">
              <Label
                htmlFor="active-goal"
                className="text-xs font-semibold text-white cursor-pointer"
              >
                Ativar Acompanhamento de Meta
              </Label>
              <p className="text-[11px] text-slate-400">
                Exibir barras de progresso no dashboard e no Typing Lab.
              </p>
            </div>
            <Switch id="active-goal" checked={active} onCheckedChange={setActive} />
          </div>

          {/* Target WPM */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-violet-400" />
                Velocidade Alvo (WPM)
              </span>
              <span className="text-sm font-bold text-violet-300">{targetWpm} WPM</span>
            </div>
            <Slider
              value={[targetWpm]}
              onValueChange={([v]) => setTargetWpm(v)}
              min={20}
              max={120}
              step={5}
              className="py-2"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>20 (Iniciante)</span>
              <span>60 (Profissional)</span>
              <span>120 (Avançado)</span>
            </div>
          </div>

          {/* Target Accuracy */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Precisão Mínima Alvo
              </span>
              <span className="text-sm font-bold text-emerald-400">{targetAccuracy}%</span>
            </div>
            <Slider
              value={[targetAccuracy]}
              onValueChange={([v]) => setTargetAccuracy(v)}
              min={80}
              max={100}
              step={1}
              className="py-2"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>80%</span>
              <span>95% (Recomendado)</span>
              <span>100% (Perfeito)</span>
            </div>
          </div>

          {/* Meta de precisão PERSONALIZADA: período e data-alvo (reusa targetAccuracy — nunca duplica) */}
          <div className="space-y-3 p-3 rounded-xl bg-emerald-950/30 border border-emerald-900/40">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Meta de Precisão Personalizada
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] text-slate-300">Período de avaliação</Label>
              <div className="grid grid-cols-2 gap-2">
                {ACCURACY_GOAL_PERIOD_OPTIONS.map((opt) => {
                  const selected = accuracyPeriod === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAccuracyPeriod(opt.value)}
                      className={`min-h-[44px] sm:min-h-[36px] rounded-lg text-xs font-bold border transition ${
                        selected
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="accuracy-target-date" className="text-[11px] text-slate-300">
                Data-alvo (opcional)
              </Label>
              <Input
                id="accuracy-target-date"
                type="date"
                value={accuracyTargetDate ? accuracyTargetDate.slice(0, 10) : ''}
                onChange={(e) => setAccuracyTargetDate(e.target.value || '')}
                className="h-9 text-xs bg-slate-950 border-slate-700 text-white"
              />
              {accuracyTargetDate && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setAccuracyTargetDate('')}
                  className="h-7 min-h-[44px] sm:min-h-[28px] text-[11px] text-slate-400 hover:text-slate-200"
                >
                  Remover data-alvo
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {/* Minutos diários */}
            <div className="space-y-1.5 p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <Label className="text-xs text-slate-300 flex items-center gap-1">
                <Clock className="h-3 w-3 text-violet-400" />
                Treino Diário
              </Label>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  min={5}
                  max={120}
                  value={dailyMinutes}
                  onChange={(e) => setDailyMinutes(Math.max(1, Number(e.target.value)))}
                  className="h-8 text-xs bg-slate-950 border-slate-700 text-white"
                />
                <span className="text-[11px] text-slate-400">min</span>
              </div>
            </div>

            {/* Sessões semanais */}
            <div className="space-y-1.5 p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <Label className="text-xs text-slate-300 flex items-center gap-1">
                <Calendar className="h-3 w-3 text-violet-400" />
                Sessões / Semana
              </Label>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  min={1}
                  max={21}
                  value={weeklySessions}
                  onChange={(e) => setWeeklySessions(Math.max(1, Number(e.target.value)))}
                  className="h-8 text-xs bg-slate-950 border-slate-700 text-white"
                />
                <span className="text-[11px] text-slate-400">dias</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-violet-900/30 bg-slate-900/50 flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="text-slate-400 hover:text-slate-200"
          >
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="bg-violet-600 hover:bg-violet-700 text-white font-medium"
          >
            {saving ? 'Salvando...' : 'Salvar Metas'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
