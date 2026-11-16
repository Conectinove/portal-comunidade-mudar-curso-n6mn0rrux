import { useCallback, useEffect, useState } from 'react'
import { Target, Trash2 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { startOfWeek, endOfWeek, toPbDate } from './studentPanelUtils'

type WeeklyMetric = 'semanal_xp' | 'semanal_aulas'

const METRIC_LABEL: Record<WeeklyMetric, string> = {
  semanal_xp: 'XP ganho',
  semanal_aulas: 'Aulas concluídas',
}

interface WeeklyGoalRecord {
  id: string
  title: string
  target_metric: WeeklyMetric
  target_value: number
  due_date: string
}

/** Meta semanal: o progresso é calculado a partir dos registros reais da semana corrente. */
export function StudentWeeklyGoalCard() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [goals, setGoals] = useState<WeeklyGoalRecord[]>([])
  const [progress, setProgress] = useState<Record<string, number>>({})
  const [metric, setMetric] = useState<WeeklyMetric>('semanal_xp')
  const [target, setTarget] = useState('100')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    if (!user?.id) return
    const now = new Date()
    const weekStart = toPbDate(startOfWeek(now))
    try {
      const records = await pb.collection('student_goals').getFullList<WeeklyGoalRecord>({
        filter: `student='${user.id}' && target_metric ~ 'semanal_' && due_date >= '${weekStart}'`,
        sort: '-created',
        requestKey: null,
      })
      setGoals(records)

      // Uma consulta por métrica (e não por meta): metas com a mesma métrica compartilham o valor
      const metrics = [...new Set(records.map((g) => g.target_metric))]
      const valuesByMetric: Partial<Record<WeeklyMetric, number>> = {}
      for (const m of metrics) {
        if (m === 'semanal_xp') {
          const xp = await pb.collection('xp_history').getFullList<{ amount: number }>({
            filter: `user='${user.id}' && amount > 0 && created >= '${weekStart}'`,
            fields: 'amount',
            requestKey: null,
          })
          valuesByMetric[m] = xp.reduce((sum, r) => sum + (r.amount || 0), 0)
        } else {
          const lessons = await pb.collection('lesson_progress').getFullList({
            filter: `user='${user.id}' && status='concluida' && completed_at >= '${weekStart}'`,
            fields: 'id',
            requestKey: null,
          })
          valuesByMetric[m] = lessons.length
        }
      }
      const values: Record<string, number> = {}
      for (const goal of records) {
        values[goal.id] = valuesByMetric[goal.target_metric] ?? 0
      }
      setProgress(values)
    } catch (err) {
      console.warn('Erro ao carregar metas semanais:', err)
    }
  }, [user?.id])

  useEffect(() => {
    load()
  }, [load])

  const hasGoalFor = (m: WeeklyMetric) => goals.some((g) => g.target_metric === m)

  const handleCreate = async () => {
    const value = Number(target)
    if (!user?.id || !Number.isFinite(value) || value < 1) {
      toast({
        title: 'Meta inválida',
        description: 'Informe um número maior que zero.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      const now = new Date()
      await pb.collection('student_goals').create({
        student: user.id,
        title: `Meta semanal: ${value} ${METRIC_LABEL[metric].toLowerCase()}`,
        description: `Meta semanal: ${value} ${METRIC_LABEL[metric].toLowerCase()}`,
        type: 'aprendizagem',
        status: 'em_andamento',
        target_metric: metric,
        target_value: value,
        current_value: 0,
        origin: 'semanal',
        due_date: toPbDate(endOfWeek(now)),
      })
      toast({
        title: 'Meta semanal criada',
        description: 'O progresso aparece aqui conforme você avança.',
      })
      await load()
    } catch (err) {
      console.error('Erro ao criar meta semanal:', err)
      toast({ title: 'Não foi possível criar a meta', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await pb.collection('student_goals').delete(id)
      await load()
    } catch (err) {
      console.error('Erro ao remover meta semanal:', err)
      toast({ title: 'Não foi possível remover a meta', variant: 'destructive' })
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" /> Meta semanal
        </CardTitle>
        <CardDescription>
          Defina uma meta para esta semana e acompanhe o progresso real.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {goals.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma meta semanal definida para esta semana.
          </p>
        ) : (
          <ul className="space-y-3">
            {goals.map((goal) => {
              const current = progress[goal.id] ?? 0
              const percent =
                goal.target_value > 0
                  ? Math.min(100, Math.round((current / goal.target_value) * 100))
                  : 0
              return (
                <li key={goal.id} className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">
                      {METRIC_LABEL[goal.target_metric]}: {current} / {goal.target_value}
                    </span>
                    <div className="flex items-center gap-2">
                      {percent >= 100 && <Badge>Concluída</Badge>}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remover meta semanal"
                        onClick={() => handleDelete(goal.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <Progress value={percent} />
                </li>
              )
            })}
          </ul>
        )}

        <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
          <div className="space-y-1">
            <Label>Métrica</Label>
            <div className="flex gap-2">
              {(Object.keys(METRIC_LABEL) as WeeklyMetric[]).map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={metric === m ? 'default' : 'outline'}
                  onClick={() => setMetric(m)}
                  disabled={hasGoalFor(m)}
                >
                  {METRIC_LABEL[m]}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="weekly-goal-target">Alvo</Label>
            <Input
              id="weekly-goal-target"
              type="number"
              min={1}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </div>
          <Button onClick={handleCreate} disabled={saving || hasGoalFor(metric)}>
            {saving ? 'Salvando...' : 'Definir meta'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
