import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarClock, Flag, Loader2, Plus, Swords, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { EmptyState } from '@/components/design/PortalPrimitives'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  createGroupChallenge,
  joinGroupChallenge,
  listGroupChallengeStandings,
  listOpenGroupChallengesForClass,
  type GroupChallengeStanding,
  type TypingGroupChallenge,
} from '@/services/typingGroupChallengesService'

interface TypingGroupChallengeCardProps {
  userId?: string
  /** Turma do usuário (typing_sessions.turma; fallback enrollments → course_classes). */
  turmaId: string
  /** Verdadeiro quando o usuário pode criar desafios para a turma. */
  canCreate?: boolean
  refreshKey?: number
}

function formatDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

function challengeClosed(ch: TypingGroupChallenge): boolean {
  const ends = ch.ends_at ? new Date(ch.ends_at).getTime() : 0
  return ch.status === 'encerrado' || (ends > 0 && ends <= Date.now())
}

/**
 * Frente 4: desafios de grupo da turma — lista desafios ativos, placar com melhor valor
 * por aluno e criação de desafio (admin/professor). Participação com um clique.
 */
export function TypingGroupChallengeCard({
  userId,
  turmaId,
  canCreate = false,
  refreshKey = 0,
}: TypingGroupChallengeCardProps) {
  const [challenges, setChallenges] = useState<TypingGroupChallenge[]>([])
  const [standings, setStandings] = useState<Record<string, GroupChallengeStanding[]>>({})
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    title: '',
    metric: 'wpm' as 'wpm' | 'accuracy',
    targetValue: 50,
    days: 7,
  })

  const load = useCallback(async () => {
    if (!turmaId) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const list = await listOpenGroupChallengesForClass(turmaId)
      setChallenges(list)
      const entries = await Promise.all(
        list.map(async (ch) => {
          try {
            return [ch.id, await listGroupChallengeStandings(ch.id, ch.metric, turmaId)] as const
          } catch {
            return [ch.id, [] as GroupChallengeStanding[]] as const
          }
        }),
      )
      setStandings(Object.fromEntries(entries))
    } catch {
      setChallenges([])
    } finally {
      setLoading(false)
    }
  }, [turmaId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  const join = async (challengeId: string) => {
    if (!userId || joining) return
    setJoining(challengeId)
    try {
      await joinGroupChallenge(challengeId, userId)
      await load()
    } catch {
      /* mantém estado */
    } finally {
      setJoining(null)
    }
  }

  const submitCreate = async () => {
    if (!userId || !turmaId || creating) return
    setCreating(true)
    try {
      const deadline = new Date(Date.now() + Math.max(1, form.days) * 24 * 60 * 60 * 1000)
      await createGroupChallenge({
        turmaId,
        createdBy: userId,
        title:
          form.title.trim() ||
          (form.metric === 'wpm' ? 'Desafio de velocidade' : 'Desafio de precisão'),
        metric: form.metric,
        targetValue: Math.max(1, Math.round(form.targetValue || 0)),
        deadlineIso: deadline.toISOString(),
      })
      setCreateOpen(false)
      setForm({ title: '', metric: 'wpm', targetValue: 50, days: 7 })
      await load()
    } catch {
      /* mantém diálogo aberto para tentar de novo */
    } finally {
      setCreating(false)
    }
  }

  const myStandings = useMemo(() => {
    const map: Record<string, { rank: number; reached: boolean; best: number }> = {}
    for (const [chId, rows] of Object.entries(standings)) {
      const idx = rows.findIndex((r) => r.userId === userId)
      if (idx >= 0)
        map[chId] = { rank: idx + 1, reached: rows[idx].reached, best: rows[idx].bestValue }
    }
    return map
  }, [standings, userId])

  return (
    <div className="rounded-[20px] border border-sky-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 flex items-center justify-center shadow-2xs">
            <Swords className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-black text-neutral-900 dark:text-white">
              Desafios da Turma
            </h4>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {loading
                ? 'Carregando desafios…'
                : challenges.length > 0
                  ? `${challenges.length} desafio(s) ativo(s) na turma`
                  : 'Nenhum desafio ativo no momento'}
            </p>
          </div>
        </div>
        {canCreate && (
          <Button
            type="button"
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="min-h-[44px] sm:min-h-[36px] h-9 rounded-xl text-xs font-black px-3 shrink-0 bg-gradient-to-r from-sky-600 to-violet-600 text-white border-transparent"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Criar
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-20 rounded-xl bg-neutral-100 dark:bg-neutral-800 animate-pulse"
            />
          ))}
        </div>
      ) : challenges.length === 0 ? (
        <EmptyState
          icon={<Swords className="w-5 h-5" />}
          title="Sem desafios de grupo ativos"
          description={
            turmaId
              ? 'Quando um desafio for criado para a sua turma, ele aparece aqui para você competir com os colegas.'
              : 'Entre em uma turma para participar dos desafios de grupo.'
          }
          className="py-4"
        />
      ) : (
        <div className="space-y-3">
          {challenges.map((ch) => {
            const rows = standings[ch.id] || []
            const mine = myStandings[ch.id]
            const unit = ch.metric === 'wpm' ? 'WPM' : '%'
            const target = ch.target_value || 0
            const pct =
              target > 0 ? Math.min(100, Math.round(((mine?.best || 0) / target) * 100)) : 0
            return (
              <div
                key={ch.id}
                className="rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 p-3 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-neutral-900 dark:text-white truncate">
                      {ch.title || 'Desafio'}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <Flag className="w-3 h-3" />
                        Meta: {target}
                        {unit}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        até {formatDate(ch.ends_at)}
                      </span>
                    </div>
                  </div>
                  {challengeClosed(ch) ? (
                    <Badge className="bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 text-[10px] font-black px-2 py-0.5 rounded-full shrink-0">
                      Encerrado
                    </Badge>
                  ) : mine?.reached ? (
                    <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 text-[10px] font-black px-2 py-0.5 rounded-full shrink-0">
                      <Trophy className="w-3 h-3 mr-1" />
                      Atingido!
                    </Badge>
                  ) : null}
                </div>

                {mine ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-neutral-500 dark:text-neutral-400">
                        Você: {mine.best}
                        {unit} ·{' '}
                        {mine.reached
                          ? 'meta atingida'
                          : `faltam ${Math.max(0, target - mine.best)}${unit}`}
                      </span>
                      <span className="text-sky-600 dark:text-sky-400">
                        {mine.rank}º de {rows.length}
                      </span>
                    </div>
                    <Progress value={pct} className="h-2.5" />
                  </div>
                ) : (
                  !challengeClosed(ch) && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={!userId || joining === ch.id}
                      onClick={() => void join(ch.id)}
                      className="min-h-[44px] sm:min-h-[36px] w-full rounded-xl text-xs font-black bg-sky-600 hover:bg-sky-700 text-white"
                    >
                      {joining === ch.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        'Participar do desafio'
                      )}
                    </Button>
                  )
                )}

                {rows.length > 0 && (
                  <div className="space-y-1">
                    {rows.slice(0, 3).map((row, idx) => (
                      <div
                        key={row.userId}
                        className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11px] font-bold ${
                          row.userId === userId
                            ? 'bg-violet-100/70 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200'
                            : 'text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {row.name}
                          {row.userId === userId ? ' (você)' : ''}
                        </span>
                        <span className="shrink-0 inline-flex items-center gap-1">
                          {row.bestValue}
                          {unit}
                          {row.reached && <Trophy className="w-3 h-3 text-amber-500" />}
                        </span>
                      </div>
                    ))}
                    {rows.length > 3 && (
                      <div className="text-[10px] text-neutral-400 font-bold px-2">
                        + {rows.length - 3} participante(s)
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-black">Novo desafio da turma</DialogTitle>
            <DialogDescription className="text-xs">
              Defina a métrica e a meta: quem participar vai competir com o melhor resultado de cada
              teste no prazo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-neutral-600 dark:text-neutral-300">
                Título
              </label>
              <Input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ex.: Maratona de WPM da turma"
                className="min-h-[44px] rounded-xl text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-neutral-600 dark:text-neutral-300">
                  Métrica
                </label>
                <div className="flex gap-1.5">
                  {(['wpm', 'accuracy'] as const).map((m) => (
                    <Button
                      key={m}
                      type="button"
                      size="sm"
                      variant={form.metric === m ? 'default' : 'outline'}
                      onClick={() =>
                        setForm((f) => ({ ...f, metric: m, targetValue: m === 'wpm' ? 50 : 95 }))
                      }
                      className={`min-h-[44px] flex-1 rounded-xl text-xs font-black ${
                        form.metric === m
                          ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white border-transparent'
                          : ''
                      }`}
                    >
                      {m === 'wpm' ? 'WPM' : 'Precisão'}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-neutral-600 dark:text-neutral-300">
                  Meta ({form.metric === 'wpm' ? 'WPM' : '%'})
                </label>
                <Input
                  type="number"
                  min={1}
                  value={form.targetValue}
                  onChange={(e) => setForm((f) => ({ ...f, targetValue: Number(e.target.value) }))}
                  className="min-h-[44px] rounded-xl text-sm"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-neutral-600 dark:text-neutral-300">
                Prazo (dias)
              </label>
              <Input
                type="number"
                min={1}
                value={form.days}
                onChange={(e) => setForm((f) => ({ ...f, days: Number(e.target.value) }))}
                className="min-h-[44px] rounded-xl text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
              className="min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-black"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={creating}
              onClick={() => void submitCreate()}
              className="min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-black bg-gradient-to-r from-sky-600 to-violet-600 text-white border-transparent"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar desafio'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
