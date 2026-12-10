// Painel do Admin Master do Typing Lab: métricas agregadas reais do PocketBase.
// Fontes: typing_sessions (critério confiável: duration_seconds>=5 && correct_chars>0,
// NUNCA o campo completed), typing_texts, lab_practice_materials e lab_programs.
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  EmptyState,
  PortalCard,
  SectionHeading,
  SkeletonCardRows,
} from '@/components/design/PortalPrimitives'
import { RankingExportButton } from '@/components/typing/RankingExportButton'
import { TypingStudentEvolutionPanel, type StudentOption } from './TypingStudentEvolutionPanel'
import { listTypingTexts, type TypingTextRecord } from '@/services/typingTextsService'
import { fetchPortalLabMetrics, type PortalLabMetrics } from '@/services/labPortalIntegration'
import {
  listLabPracticeMaterials,
  listLabPrograms,
  type LabPracticeMaterialRecord,
  type LabProgramRecord,
} from '@/services/labConfig'

export interface LabAdminSessionRow {
  id: string
  user: string
  user_name: string
  user_email: string
  turma: string
  licao: string
  modulo: string
  programa: string
  material_id: string
  wpm: number
  accuracy: number
  errors: number
  correct_chars: number
  duration_seconds: number
  created: string
}

interface Props {
  sessions: LabAdminSessionRow[] | null
  loadingSessions: boolean
  onTextsChanged?: () => void
  /** Ranking de alunos e dados do portal só aparecem para o Admin Master. */
  isAdminMaster?: boolean
}

function isReliable(s: LabAdminSessionRow) {
  // WPM > 0: sessões sem velocidade computável não entram em rankings.
  return Math.round(s.wpm) > 0 && s.duration_seconds >= 5 && s.correct_chars > 0
}

function avg(sum: number, count: number) {
  return count > 0 ? Math.round((sum / count) * 10) / 10 : 0
}

function fmtDate(d?: string) {
  return d ? new Date(d).toLocaleDateString('pt-BR') : '—'
}

function fmtDateTime(d?: string) {
  return d
    ? new Date(d).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <PortalCard className="p-3.5">
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-black text-foreground">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
    </PortalCard>
  )
}

function MetricTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border">
      <table className="w-full min-w-[520px] text-left text-xs">
        <thead>
          <tr className="border-b bg-muted/50">
            {head.map((h) => (
              <th
                key={h}
                className="px-3 py-2.5 font-bold uppercase tracking-wide text-muted-foreground"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-2.5 text-foreground/90">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DeltaBadge({ current, previous }: { current: number; previous: number }) {
  if (previous <= 0 && current <= 0) return null
  if (previous <= 0) {
    return <Badge className="text-[10px] font-bold bg-emerald-100 text-emerald-700">novo</Badge>
  }
  const pct = Math.round(((current - previous) / previous) * 1000) / 10
  const up = pct >= 0
  return (
    <Badge
      className={
        up
          ? 'text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
          : 'text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
      }
    >
      {up ? '▲' : '▼'} {Math.abs(pct)}% vs período anterior
    </Badge>
  )
}

const PERIOD_OPTIONS: { key: string; label: string; days: number }[] = [
  { key: '7', label: '7 dias', days: 7 },
  { key: '30', label: '30 dias', days: 30 },
  { key: '90', label: '90 dias', days: 90 },
]

const MAX_SESSIONS = 500

export function LabAdminDashboard({
  sessions,
  loadingSessions,
  onTextsChanged,
  isAdminMaster = false,
}: Props) {
  const [periodDays, setPeriodDays] = useState(30)
  const [texts, setTexts] = useState<TypingTextRecord[] | null>(null)
  const [portal, setPortal] = useState<PortalLabMetrics | null>(null)
  const [portalLoading, setPortalLoading] = useState(isAdminMaster)
  const [materials, setMaterials] = useState<LabPracticeMaterialRecord[]>([])
  const [programs, setPrograms] = useState<LabProgramRecord[]>([])
  const [loadingMeta, setLoadingMeta] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoadingMeta(true)
      try {
        const t = await listTypingTexts(false)
        if (!cancelled) setTexts(t.filter((x) => !x.id.startsWith('fallback-')))
      } catch {
        if (!cancelled) setTexts([])
      }
      try {
        const m = await listLabPracticeMaterials('digitacao', false)
        if (!cancelled) setMaterials(m)
      } catch {
        if (!cancelled) setMaterials([])
      }
      try {
        const p = await listLabPrograms('digitacao')
        if (!cancelled) setPrograms(p)
      } catch {
        if (!cancelled) setPrograms([])
      }
      if (!cancelled) setLoadingMeta(false)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  // Sessões dentro do período selecionado
  const cutoff = useMemo(() => Date.now() - periodDays * 24 * 60 * 60 * 1000, [periodDays])
  const inPeriod = useMemo(
    () => (sessions || []).filter((s) => new Date(s.created).getTime() >= cutoff),
    [sessions, cutoff],
  )
  const inPrevPeriod = useMemo(() => {
    const prevStart = cutoff - periodDays * 24 * 60 * 60 * 1000
    return (sessions || []).filter((s) => {
      const t = new Date(s.created).getTime()
      return t >= prevStart && t < cutoff
    })
  }, [sessions, cutoff, periodDays])

  const validCurrent = useMemo(() => inPeriod.filter(isReliable), [inPeriod])
  const validPrev = useMemo(() => inPrevPeriod.filter(isReliable), [inPrevPeriod])

  const activeUsersCurrent = useMemo(
    () => new Set(validCurrent.map((s) => s.user)).size,
    [validCurrent],
  )
  const activeUsersPrev = useMemo(() => new Set(validPrev.map((s) => s.user)).size, [validPrev])

  const avgWpmCurrent = useMemo(
    () =>
      avg(
        validCurrent.reduce((a, s) => a + s.wpm, 0),
        validCurrent.length,
      ),
    [validCurrent],
  )
  const avgWpmPrev = useMemo(
    () =>
      avg(
        validPrev.reduce((a, s) => a + s.wpm, 0),
        validPrev.length,
      ),
    [validPrev],
  )

  const avgAccCurrent = useMemo(
    () =>
      avg(
        validCurrent.reduce((a, s) => a + s.accuracy, 0),
        validCurrent.length,
      ),
    [validCurrent],
  )

  // Distribuição por módulo (programa) nas sessões confiáveis do período
  const byModule = useMemo(() => {
    const map = new Map<string, { sessions: number; users: Set<string>; wpmSum: number }>()
    for (const s of validCurrent) {
      const key = s.programa || s.modulo || 'Sem módulo'
      const cur = map.get(key) || { sessions: 0, users: new Set<string>(), wpmSum: 0 }
      cur.sessions++
      cur.users.add(s.user)
      cur.wpmSum += s.wpm
      map.set(key, cur)
    }
    const total = validCurrent.length
    return [...map.entries()]
      .map(([name, d]) => ({
        name,
        sessions: d.sessions,
        users: d.users.size,
        avgWpm: avg(d.wpmSum, d.sessions),
        pct: total > 0 ? Math.round((d.sessions / total) * 100) : 0,
      }))
      .sort((a, b) => b.sessions - a.sessions)
  }, [validCurrent])

  // Últimos usuários que praticaram (com data e WPM médio)
  const recentUsers = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string
        email: string
        last: string
        sessions: number
        wpmSum: number
        wpmCount: number
      }
    >()
    for (const s of validCurrent) {
      const cur = map.get(s.user) || {
        name: s.user_name || 'Sem nome',
        email: s.user_email || '',
        last: s.created,
        sessions: 0,
        wpmSum: 0,
        wpmCount: 0,
      }
      cur.sessions++
      cur.wpmSum += s.wpm
      cur.wpmCount++
      if (s.created > cur.last) cur.last = s.created
      map.set(s.user, cur)
    }
    return [...map.values()].sort((a, b) => b.last.localeCompare(a.last)).slice(0, 10)
  }, [validCurrent])

  // Cartão de conversão: dados reais do portal (course_payments, crm_leads, central_post_events)
  useEffect(() => {
    if (!isAdminMaster) return
    let cancelled = false
    setPortalLoading(true)
    fetchPortalLabMetrics(periodDays)
      .then((m) => {
        if (!cancelled) setPortal(m)
      })
      .catch(() => {
        if (!cancelled) setPortal(null)
      })
      .finally(() => {
        if (!cancelled) setPortalLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isAdminMaster, periodDays, reloadKey])

  // Distribuição por dificuldade: join das sessões com typing_texts via material_id
  const byDifficulty = useMemo(() => {
    const difficultyOf = new Map(texts?.map((t) => [t.id, t.difficulty || 'iniciante']) ?? [])
    const ORDER = ['iniciante', 'intermediario', 'avancado']
    const map = new Map<string, { sessions: number; users: Set<string>; wpmSum: number }>()
    let semTexto = 0
    for (const s of validCurrent) {
      if (!s.material_id) continue
      const diff = difficultyOf.get(s.material_id) || 'sem texto'
      if (diff === 'sem texto') {
        semTexto++
        continue
      }
      const cur = map.get(diff) || { sessions: 0, users: new Set<string>(), wpmSum: 0 }
      cur.sessions++
      cur.users.add(s.user)
      cur.wpmSum += s.wpm
      map.set(diff, cur)
    }
    const total = validCurrent.filter((s) => s.material_id).length
    const rows = [...map.entries()]
      .map(([difficulty, d]) => ({
        difficulty,
        sessions: d.sessions,
        users: d.users.size,
        avgWpm: avg(d.wpmSum, d.sessions),
        pct: total > 0 ? Math.round((d.sessions / total) * 100) : 0,
      }))
      .sort((a, b) => ORDER.indexOf(a.difficulty) - ORDER.indexOf(b.difficulty))
    return { rows, semTexto, total }
  }, [validCurrent, texts])

  // Ranking de alunos (Admin Master): melhor WPM, média e sessões no período
  const studentRanking = useMemo(() => {
    const map = new Map<
      string,
      { name: string; turma: string; sessions: number; bestWpm: number; wpmSum: number }
    >()
    for (const s of validCurrent) {
      const cur = map.get(s.user) || {
        name: s.user_name || 'Sem nome',
        turma: s.turma || '—',
        sessions: 0,
        bestWpm: 0,
        wpmSum: 0,
      }
      cur.sessions++
      cur.bestWpm = Math.max(cur.bestWpm, s.wpm)
      cur.wpmSum += s.wpm
      map.set(s.user, cur)
    }
    return [...map.entries()]
      .map(([user, d]) => ({
        user,
        ...d,
        avgWpm: avg(d.wpmSum, d.sessions),
      }))
      .sort((a, b) => b.bestWpm - a.bestWpm)
      .slice(0, 10)
  }, [validCurrent])

  // Opções de alunos para o painel "Evolução por aluno" (todos com sessão válida)
  const studentOptions: StudentOption[] = useMemo(() => {
    const map = new Map<string, StudentOption>()
    for (const s of validCurrent) {
      if (!map.has(s.user)) {
        map.set(s.user, {
          userId: s.user,
          userName: s.user_name || 'Sem nome',
          turma: s.turma || undefined,
        })
      }
    }
    return [...map.values()].sort((a, b) => a.userName.localeCompare(b.userName, 'pt-BR'))
  }, [validCurrent])

  // Contagem de uso por texto (via material_id das sessões)
  const textUsage = useMemo(() => {
    const map = new Map<
      string,
      { sessions: number; wpmSum: number; wpmCount: number; accSum: number }
    >()
    for (const s of validCurrent) {
      if (!s.material_id) continue
      const cur = map.get(s.material_id) || { sessions: 0, wpmSum: 0, wpmCount: 0, accSum: 0 }
      cur.sessions++
      cur.wpmSum += s.wpm
      cur.wpmCount++
      cur.accSum += s.accuracy
      map.set(s.material_id, cur)
    }
    return map
  }, [validCurrent])

  if (loadingSessions || loadingMeta) return <SkeletonCardRows rows={5} />

  if (!sessions) {
    return (
      <EmptyState
        title="Não foi possível carregar as métricas do laboratório"
        description="Houve falha de comunicação com o banco de dados. Tente novamente em instantes."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => setReloadKey((k) => k + 1)}
            className="min-h-[44px] rounded-xl text-xs font-bold gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-5">
      <SectionHeading
        title="Dashboard Admin do Typing Lab"
        description={`Métricas reais dos últimos ${periodDays} dias — sessões confiáveis (duração ≥ 5s e acertos > 0).`}
        right={
          <div className="flex flex-wrap items-center gap-2">
            {PERIOD_OPTIONS.map((p) => (
              <Button
                key={p.key}
                type="button"
                variant={periodDays === p.days ? 'default' : 'outline'}
                onClick={() => setPeriodDays(p.days)}
                aria-pressed={periodDays === p.days}
                className="min-h-[44px] sm:min-h-[36px] rounded-xl px-3 text-xs font-bold"
              >
                {p.label}
              </Button>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setReloadKey((k) => k + 1)
                onTextsChanged?.()
              }}
              aria-label="Recarregar métricas"
              className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl p-0"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Stat
            label="Sessões válidas"
            value={validCurrent.length}
            hint={`${inPeriod.length} registradas`}
          />
          <DeltaBadge current={validCurrent.length} previous={validPrev.length} />
        </div>
        <div className="space-y-1">
          <Stat
            label="WPM médio geral"
            value={avgWpmCurrent}
            hint={`Precisão média ${avgAccCurrent}%`}
          />
          <DeltaBadge current={avgWpmCurrent} previous={avgWpmPrev} />
        </div>
        <div className="space-y-1">
          <Stat label="Usuários ativos" value={activeUsersCurrent} />
          <DeltaBadge current={activeUsersCurrent} previous={activeUsersPrev} />
        </div>
        <Stat label="Textos cadastrados" value={texts?.length ?? 0} hint="coleção typing_texts" />
        <Stat label="Materiais de prática" value={materials.length} hint="lab_practice_materials" />
        <Stat
          label="Programas ativos"
          value={programs.filter((p) => p.active).length}
          hint={`${programs.length} no total`}
        />
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-black text-foreground">Distribuição por dificuldade</h4>
        {byDifficulty.rows.length === 0 ? (
          <EmptyState
            title="Nenhuma prática por texto no período"
            description="A distribuição por dificuldade aparece quando há sessões ligadas a textos cadastrados (material_id)."
          />
        ) : (
          <MetricTable
            head={['Dificuldade', 'Sessões', '% do uso', 'Usuários', 'WPM médio']}
            rows={byDifficulty.rows.map((d) => [
              d.difficulty,
              d.sessions,
              `${d.pct}%`,
              d.users,
              d.avgWpm,
            ])}
          />
        )}
      </div>

      {isAdminMaster && (
        <div className="space-y-2">
          <h4 className="text-sm font-black text-foreground">Conversão do portal (Admin Master)</h4>
          {portalLoading ? (
            <SkeletonCardRows rows={2} />
          ) : portal ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat
                label="Pagamentos"
                value={portal.payments}
                hint={`R$ ${portal.paymentsSum.toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />
              <Stat label="Leads (CRM)" value={portal.leads} hint="crm_leads no período" />
              <Stat
                label="Eventos do feed"
                value={portal.centralEvents}
                hint="central_post_events"
              />
              <Stat
                label="Sessões do lab"
                value={validCurrent.length}
                hint="typing_sessions válidas"
              />
            </div>
          ) : (
            <EmptyState
              title="Não foi possível carregar os dados do portal"
              description="Falha ao consultar course_payments, crm_leads ou central_post_events. Tente recarregar."
            />
          )}
        </div>
      )}

      <div className="space-y-2">
        <h4 className="text-sm font-black text-foreground">Uso por módulo / programa</h4>
        {byModule.length === 0 ? (
          <EmptyState
            title="Nenhuma sessão válida no período"
            description="Assim que houver prática real no laboratório, a distribuição por módulo aparece aqui."
          />
        ) : (
          <MetricTable
            head={['Módulo / Programa', 'Sessões', '% do uso', 'Usuários', 'WPM médio']}
            rows={byModule.map((m) => [m.name, m.sessions, `${m.pct}%`, m.users, m.avgWpm])}
          />
        )}
      </div>

      {isAdminMaster && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-black text-foreground">
              Ranking de alunos (por melhor WPM)
            </h4>
            <RankingExportButton
              items={studentRanking}
              columns={[
                { header: 'Posição', value: (_s, i) => i + 1 },
                { header: 'Aluno', value: (s) => s.name },
                { header: 'Turma', value: (s) => s.turma },
                { header: 'Sessões', value: (s) => s.sessions },
                { header: 'Melhor WPM', value: (s) => s.bestWpm },
                { header: 'WPM médio', value: (s) => s.avgWpm },
              ]}
              fileBase={`ranking_alunos_${periodDays}d`}
              ariaLabel="Exportar ranking de alunos em PDF"
            />
          </div>
          {studentRanking.length === 0 ? (
            <EmptyState
              title="Nenhum aluno praticou no período"
              description="O ranking aparece assim que houver sessões válidas no período selecionado."
            />
          ) : (
            <MetricTable
              head={['#', 'Aluno', 'Turma', 'Sessões', 'Melhor WPM', 'WPM médio']}
              rows={studentRanking.map((s, i) => [
                i + 1,
                s.name,
                s.turma,
                s.sessions,
                s.bestWpm,
                s.avgWpm,
              ])}
            />
          )}
        </div>
      )}

      {isAdminMaster && (
        <TypingStudentEvolutionPanel
          students={studentOptions}
          className="border-violet-200 dark:border-violet-900/60"
        />
      )}

      <div className="space-y-2">
        <h4 className="text-sm font-black text-foreground">Últimos usuários que praticaram</h4>
        {recentUsers.length === 0 ? (
          <EmptyState
            title="Nenhum usuário praticou no período"
            description="Convide os alunos para treinar — a atividade recente aparece aqui."
          />
        ) : (
          <MetricTable
            head={['Aluno', 'E-mail', 'Sessões', 'WPM médio', 'Última prática']}
            rows={recentUsers.map((u) => [
              u.name,
              u.email || '—',
              u.sessions,
              avg(u.wpmSum, u.wpmCount),
              fmtDateTime(u.last),
            ])}
          />
        )}
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-black text-foreground">Textos mais usados</h4>
        {texts && texts.length > 0 ? (
          <MetricTable
            head={['Texto', 'Tópico', 'Sessões no período', 'WPM médio', 'Precisão média']}
            rows={[...texts]
              .map((t) => {
                const u = textUsage.get(t.id)
                return {
                  t,
                  sessions: u?.sessions ?? 0,
                  wpm: u ? avg(u.wpmSum, u.wpmCount) : 0,
                  acc: u ? avg(u.accSum, u.sessions) : 0,
                }
              })
              .sort((a, b) => b.sessions - a.sessions)
              .slice(0, 10)
              .map(({ t, sessions: n, wpm, acc }) => [
                t.title,
                t.topic || '—',
                n,
                n > 0 ? wpm : '—',
                n > 0 ? `${acc}%` : '—',
              ])}
          />
        ) : (
          <EmptyState
            title="Nenhum texto cadastrado"
            description="Cadastre textos na Gestão de Textos para acompanhar o uso por texto."
            action={
              <Link to="/typing-lab">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px] rounded-xl text-xs font-bold"
                >
                  Ir ao Typing Lab
                </Button>
              </Link>
            }
          />
        )}
      </div>

      <p className="text-[11px] text-muted-foreground">
        Fontes: typing_sessions ({MAX_SESSIONS} sessões mais recentes), typing_texts,
        lab_practice_materials e lab_programs do PocketBase. O campo <code>completed</code> não é
        usado como critério de confiabilidade.
      </p>
    </div>
  )
}

export default LabAdminDashboard
