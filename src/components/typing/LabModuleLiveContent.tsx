// src/components/typing/LabModuleLiveContent.tsx
// Conteúdo REAL dos módulos do /typing-lab (Pedagógico e Admin Master).
// Todos os dados vêm do PocketBase: typing_sessions, typing_texts, lab_configs,
// lab_practice_materials e lab_programs. Nenhum dado fictício: sem banco não há
// números, apenas EmptyState honesto com ação.
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  EmptyState,
  PortalCard,
  SectionHeading,
  SkeletonCardRows,
} from '@/components/design/PortalPrimitives'
import {
  getLabConfig,
  listLabPracticeMaterials,
  listLabPrograms,
  type LabConfigRecord,
  type LabPracticeMaterialRecord,
  type LabProgramRecord,
} from '@/services/labConfig'
import { listTypingTexts, type TypingTextRecord } from '@/services/typingTextsService'
import { Download, Keyboard, Printer } from 'lucide-react'

interface SessionRow {
  id: string
  user: string
  user_name: string
  user_email: string
  turma: string
  licao: string
  modulo: string
  programa: string
  wpm: number
  wpm_peak: number
  accuracy: number
  errors: number
  correct_chars: number
  total_chars: number
  duration_seconds: number
  created: string
}

const SESSION_SLUGS = new Set([
  'tutor-ia',
  'avaliacoes-provas',
  'turmas-alunos',
  'ranking-geral',
  'dashboard-professor',
  'correcoes-erros',
  'relatorios-escolares',
  'dashboard-admin',
  'exportacao-dados',
])
const TEXTS_SLUGS = new Set([
  'textos-exercicios',
  'textos-oficiais',
  'manifesto-movimento',
  'editor-aulas',
  'conteudos-escola',
  'dashboard-admin',
  'exportacao-dados',
])
const CONFIG_SLUGS = new Set([
  'personalizacao-tema',
  'configuracoes-globais',
  'perfil-coordenador',
  'avaliacoes-provas',
  'dashboard-admin',
  'conteudos-escola',
])
const MATERIALS_SLUGS = new Set(['biblioteca-arquivos', 'dashboard-admin'])
const PROGRAMS_SLUGS = new Set(['conteudos-escola', 'dashboard-admin'])

function isReliable(s: SessionRow) {
  // Critério consolidado do projeto: duração >= 5s e ao menos 1 caractere correto.
  return s.duration_seconds >= 5 && s.correct_chars > 0
}

function fmtDate(d?: string) {
  return d ? new Date(d).toLocaleDateString('pt-BR') : '—'
}

function avg(sum: number, count: number) {
  return count > 0 ? Math.round((sum / count) * 10) / 10 : 0
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'))
    .join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <PortalCard className="p-3.5">
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-black text-foreground">{value}</p>
    </PortalCard>
  )
}

function BackToLabAction() {
  return (
    <Link to="/typing-lab">
      <Button size="sm" className="h-9 min-h-[36px] gap-1.5 rounded-xl text-xs font-bold">
        <Keyboard className="h-3.5 w-3.5" />
        Ir praticar no Typing Lab
      </Button>
    </Link>
  )
}

function EmptyNoData({ what }: { what: string }) {
  return (
    <EmptyState
      title={`Nenhum registro de ${what} ainda`}
      description="Os dados aparecem aqui assim que houver uso real do laboratório — nada é inventado ou pré-carregado."
      action={<BackToLabAction />}
    />
  )
}

function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border">
      <table className="w-full min-w-[480px] text-left text-xs">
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

const SHORTCUTS: [string, string][] = [
  ['Ctrl + C / V / X', 'Copiar, colar e recortar'],
  ['Ctrl + Z / Y', 'Desfazer e refazer'],
  ['Ctrl + A', 'Selecionar tudo'],
  ['Ctrl + S', 'Salvar documento'],
  ['Ctrl + F', 'Localizar na página'],
  ['Ctrl + Home / End', 'Ir ao início / fim do documento'],
  ['Shift + Setas', 'Selecionar caractere a caractere'],
  ['Alt + Tab', 'Alternar entre janelas abertas'],
  ['Win + L', 'Bloquear o computador'],
  ['F2', 'Renomear arquivo no explorador'],
]

export function LabModuleLiveContent({ slug }: { slug: string }) {
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [sessions, setSessions] = useState<SessionRow[] | null>(null)
  const [texts, setTexts] = useState<TypingTextRecord[] | null>(null)
  const [config, setConfig] = useState<LabConfigRecord | null>(null)
  const [materials, setMaterials] = useState<LabPracticeMaterialRecord[]>([])
  const [programs, setPrograms] = useState<LabProgramRecord[]>([])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setLoadFailed(false)
      const jobs: Promise<void>[] = []
      if (SESSION_SLUGS.has(slug)) {
        jobs.push(
          pb
            .collection('typing_sessions')
            .getList<SessionRow>(1, 300, { sort: '-created', requestKey: null })
            .then((r) => {
              if (!cancelled) setSessions(r.items)
            })
            .catch(() => {
              if (!cancelled) {
                setSessions([])
                setLoadFailed(true)
              }
            }),
        )
      }
      if (TEXTS_SLUGS.has(slug)) {
        jobs.push(
          listTypingTexts(false)
            .then((t) => {
              if (!cancelled) setTexts(t)
            })
            .catch(() => {
              if (!cancelled) setTexts([])
            }),
        )
      }
      if (CONFIG_SLUGS.has(slug)) {
        jobs.push(
          getLabConfig('digitacao')
            .then((c) => {
              if (!cancelled) setConfig(c)
            })
            .catch(() => {}),
        )
      }
      if (MATERIALS_SLUGS.has(slug)) {
        jobs.push(
          listLabPracticeMaterials('digitacao', false)
            .then((m) => {
              if (!cancelled) setMaterials(m)
            })
            .catch(() => {}),
        )
      }
      if (PROGRAMS_SLUGS.has(slug)) {
        jobs.push(
          listLabPrograms('digitacao')
            .then((p) => {
              if (!cancelled) setPrograms(p)
            })
            .catch(() => {}),
        )
      }
      await Promise.all(jobs)
      if (!cancelled) setLoading(false)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [slug])

  const realTexts = useMemo(
    () => (texts || []).filter((t) => !t.id.startsWith('fallback-')),
    [texts],
  )

  const byStudent = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string
        turma: string
        sessions: number
        bestWpm: number
        sumWpm: number
        wpmCount: number
        sumAcc: number
        accCount: number
        lastDate: string
      }
    >()
    for (const s of sessions || []) {
      const cur = map.get(s.user) || {
        name: s.user_name || 'Sem nome',
        turma: s.turma || '—',
        sessions: 0,
        bestWpm: 0,
        sumWpm: 0,
        wpmCount: 0,
        sumAcc: 0,
        accCount: 0,
        lastDate: s.created,
      }
      cur.sessions++
      if (isReliable(s)) {
        cur.bestWpm = Math.max(cur.bestWpm, s.wpm)
        cur.sumWpm += s.wpm
        cur.wpmCount++
        cur.sumAcc += s.accuracy
        cur.accCount++
      }
      if (s.created > cur.lastDate) cur.lastDate = s.created
      map.set(s.user, cur)
    }
    return [...map.values()]
  }, [sessions])

  const byTurma = useMemo(() => {
    const map = new Map<
      string,
      {
        students: Set<string>
        sessions: number
        sumWpm: number
        wpmCount: number
        sumAcc: number
        accCount: number
      }
    >()
    for (const s of sessions || []) {
      const key = s.turma || 'Sem turma'
      const cur = map.get(key) || {
        students: new Set<string>(),
        sessions: 0,
        sumWpm: 0,
        wpmCount: 0,
        sumAcc: 0,
        accCount: 0,
      }
      cur.students.add(s.user)
      cur.sessions++
      if (isReliable(s)) {
        cur.sumWpm += s.wpm
        cur.wpmCount++
        cur.sumAcc += s.accuracy
        cur.accCount++
      }
      map.set(key, cur)
    }
    return [...map.entries()].sort((a, b) => b[1].sessions - a[1].sessions)
  }, [sessions])

  const byLicao = useMemo(() => {
    const map = new Map<string, { errors: number; sessions: number; chars: number }>()
    for (const s of sessions || []) {
      if (s.errors <= 0) continue
      const key = s.licao || 'Sem lição'
      const cur = map.get(key) || { errors: 0, sessions: 0, chars: 0 }
      cur.errors += s.errors
      cur.sessions++
      cur.chars += s.total_chars || 0
      map.set(key, cur)
    }
    return [...map.entries()].sort((a, b) => b[1].errors - a[1].errors).slice(0, 10)
  }, [sessions])

  if (loading) return <SkeletonCardRows rows={4} />

  if (loadFailed) {
    return (
      <EmptyState
        title="Não foi possível carregar os dados do laboratório"
        description="Houve falha de comunicação com o banco de dados. Tente novamente em instantes."
        action={<BackToLabAction />}
      />
    )
  }

  if (slug === 'textos-exercicios') {
    const active = realTexts.filter((t) => t.active)
    if (active.length === 0) return <EmptyNoData what="textos de treino" />
    return (
      <div className="space-y-3">
        <SectionHeading
          title={`${active.length} texto(s) disponível(is)`}
          description="Biblioteca real da coleção typing_texts — clique para treinar no laboratório."
        />
        {active.map((t) => (
          <PortalCard key={t.id} className="p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-foreground">{t.title}</p>
              <Badge variant="outline" className="text-[10px]">
                {t.difficulty}
              </Badge>
              <Badge variant="outline" className="text-[10px]">
                {t.topic}
              </Badge>
            </div>
            <p className="line-clamp-2 text-xs text-muted-foreground">{t.content}</p>
            <Link to="/typing-lab" className="inline-block">
              <Button
                size="sm"
                variant="outline"
                className="h-9 min-h-[36px] rounded-xl text-xs font-bold"
              >
                Treinar este texto
              </Button>
            </Link>
          </PortalCard>
        ))}
      </div>
    )
  }

  if (slug === 'tutor-ia') {
    const authRecord = (pb.authStore as unknown as { record?: { id?: string } }).record
    const mine = (sessions || []).filter((s) => s.user && s.user === authRecord?.id)
    const myReliable = mine.filter(isReliable)
    if (myReliable.length === 0) {
      return (
        <EmptyState
          title="Ainda não há sessões suas para diagnosticar"
          description="O Tutor IA analisa suas sessões reais de digitação (WPM, precisão e erros por lição). Pratique alguns minutos e volte aqui para o diagnóstico."
          action={<BackToLabAction />}
        />
      )
    }
    const avgWpm = avg(
      myReliable.reduce((a, s) => a + s.wpm, 0),
      myReliable.length,
    )
    const avgAcc = avg(
      myReliable.reduce((a, s) => a + s.accuracy, 0),
      myReliable.length,
    )
    const worst = [...myReliable].sort((a, b) => b.errors - a.errors)[0]
    const focus = avgAcc < 90 ? 'precisão' : 'velocidade'
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Diagnóstico do Tutor IA"
          description={`Baseado em ${myReliable.length} sessão(ões) reais suas. Foco recomendado agora: ${focus}.`}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="WPM médio" value={avgWpm} />
          <Stat label="Precisão média" value={`${avgAcc}%`} />
          <Stat label="Sessões válidas" value={myReliable.length} />
          <Stat label="Melhor WPM" value={Math.max(...myReliable.map((s) => s.wpm))} />
        </div>
        <PortalCard className="p-4 text-xs">
          <p className="font-bold text-foreground">Lição com mais erros: {worst.licao || '—'}</p>
          <p className="mt-1 text-muted-foreground">
            {worst.errors} erro(s) registrados em {fmtDate(worst.created)}. Recomendação: repita
            esta lição em /typing-lab priorizando precisão acima de 95% antes de acelerar.
          </p>
        </PortalCard>
      </div>
    )
  }

  if (slug === 'avaliacoes-provas') {
    const avaliacao = config?.config?.avaliacao
    const minPass = config?.config?.recursos?.sessao_fluxo?.min_pass_accuracy ?? 90
    const valid = (sessions || []).filter(isReliable)
    return (
      <div className="space-y-4">
        <SectionHeading
          title="Critérios de avaliação (lab_configs)"
          description="Regras reais de aprovação aplicadas às sessões do laboratório."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Nota mínima" value={avaliacao ? `${avaliacao.min_grade}` : '—'} />
          <Stat label="Tentativas de quiz" value={avaliacao?.quiz_attempts ?? '—'} />
          <Stat label="Limite (min)" value={avaliacao?.quiz_time_limit ?? '—'} />
          <Stat label="Precisão mínima" value={`${minPass}%`} />
        </div>
        {valid.length === 0 ? (
          <EmptyNoData what="sessões válidas de avaliação" />
        ) : (
          <DataTable
            head={['Aluno', 'Turma', 'Lição', 'WPM', 'Precisão', 'Resultado', 'Data']}
            rows={valid
              .slice(0, 30)
              .map((s) => [
                s.user_name || '—',
                s.turma || '—',
                s.licao || '—',
                s.wpm,
                `${s.accuracy}%`,
                s.accuracy >= minPass ? 'Aprovado' : 'Recuperação',
                fmtDate(s.created),
              ])}
          />
        )}
      </div>
    )
  }

  if (slug === 'turmas-alunos') {
    if (byTurma.length === 0) return <EmptyNoData what="turmas com atividade" />
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Turmas com atividade real"
          description="Agregação das sessões de digitação por turma."
        />
        <DataTable
          head={['Turma', 'Alunos', 'Sessões', 'WPM médio', 'Precisão média']}
          rows={byTurma.map(([turma, d]) => [
            turma,
            d.students.size,
            d.sessions,
            avg(d.sumWpm, d.wpmCount),
            `${avg(d.sumAcc, d.accCount)}%`,
          ])}
        />
      </div>
    )
  }

  if (slug === 'ranking-geral') {
    const ranked = [...byStudent]
      .filter((s) => s.bestWpm > 0)
      .sort((a, b) => b.bestWpm - a.bestWpm)
      .slice(0, 20)
    if (ranked.length === 0) return <EmptyNoData what="desempenho para ranquear" />
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Ranking geral por melhor WPM"
          description="Somente sessões confiáveis (duração ≥ 5s e acertos > 0)."
        />
        <DataTable
          head={['#', 'Aluno', 'Turma', 'Melhor WPM', 'WPM médio', 'Precisão média', 'Sessões']}
          rows={ranked.map((s, i) => [
            i + 1,
            s.name,
            s.turma,
            s.bestWpm,
            avg(s.sumWpm, s.wpmCount),
            `${avg(s.sumAcc, s.accCount)}%`,
            s.sessions,
          ])}
        />
      </div>
    )
  }

  if (slug === 'dashboard-professor' || slug === 'relatorios-escolares') {
    const isReport = slug === 'relatorios-escolares'
    const totalSessions = (sessions || []).length
    if (totalSessions === 0) return <EmptyNoData what="sessões de alunos" />
    const rows = [...byStudent].sort((a, b) => b.sessions - a.sessions)
    return (
      <div className="space-y-4">
        <SectionHeading
          title={isReport ? 'Boletim escolar por aluno' : 'Desempenho por aluno'}
          description={
            isReport
              ? 'Fichas individuais geradas das sessões reais — use Imprimir para arquivar em A4.'
              : 'Todas as sessões registradas no laboratório.'
          }
          right={
            isReport ? (
              <Button
                size="sm"
                variant="outline"
                className="h-9 min-h-[36px] gap-1.5 rounded-xl text-xs font-bold"
                onClick={() => window.print()}
              >
                <Printer className="h-3.5 w-3.5" /> Imprimir boletins
              </Button>
            ) : undefined
          }
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Alunos ativos" value={byStudent.length} />
          <Stat label="Sessões" value={totalSessions} />
          <Stat
            label="WPM médio (válidas)"
            value={avg(
              (sessions || []).filter(isReliable).reduce((a, s) => a + s.wpm, 0),
              (sessions || []).filter(isReliable).length,
            )}
          />
          <Stat
            label="Precisão média (válidas)"
            value={`${avg(
              (sessions || []).filter(isReliable).reduce((a, s) => a + s.accuracy, 0),
              (sessions || []).filter(isReliable).length,
            )}%`}
          />
        </div>
        <DataTable
          head={[
            'Aluno',
            'Turma',
            'Sessões',
            'Melhor WPM',
            'WPM médio',
            'Precisão',
            'Última atividade',
          ]}
          rows={rows.map((s) => [
            s.name,
            s.turma,
            s.sessions,
            s.bestWpm,
            avg(s.sumWpm, s.wpmCount),
            `${avg(s.sumAcc, s.accCount)}%`,
            fmtDate(s.lastDate),
          ])}
        />
      </div>
    )
  }

  if (slug === 'correcoes-erros') {
    if (byLicao.length === 0) return <EmptyNoData what="erros para corrigir" />
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Teclas e lições com mais falhas"
          description="Agregação real dos erros registrados por lição — prescreva treinos de recuperação nas piores posições."
        />
        <DataTable
          head={['Lição', 'Sessões com erro', 'Erros acumulados', 'Taxa de erro']}
          rows={byLicao.map(([licao, d]) => [
            licao,
            d.sessions,
            d.errors,
            d.chars > 0 ? `${Math.round((d.errors / d.chars) * 1000) / 10}%` : '—',
          ])}
        />
      </div>
    )
  }

  if (slug === 'editor-aulas') {
    return (
      <div className="space-y-4">
        <SectionHeading
          title="Textos-base das aulas"
          description="Textos reais da coleção typing_texts usados como aulas do laboratório."
        />
        <Link to="/typing-lab/editor-avancado" className="inline-block">
          <Button size="sm" className="h-9 min-h-[36px] gap-1.5 rounded-xl text-xs font-bold">
            Abrir Editor Avançado v2.0
          </Button>
        </Link>
        {realTexts.length === 0 ? (
          <EmptyNoData what="textos-base" />
        ) : (
          <DataTable
            head={['Título', 'Tópico', 'Nível', 'Ativo', 'Criado em']}
            rows={realTexts.map((t) => [
              t.title,
              t.topic,
              t.difficulty,
              t.active ? 'Sim' : 'Não',
              fmtDate(t.created),
            ])}
          />
        )}
      </div>
    )
  }

  if (slug === 'dashboard-admin') {
    const totalSessions = (sessions || []).length
    const valid = (sessions || []).filter(isReliable)
    return (
      <div className="space-y-4">
        <SectionHeading
          title="Visão executiva do Laboratório CtLabs"
          description="Números reais das coleções do banco."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Sessões registradas" value={totalSessions} />
          <Stat label="Alunos distintos" value={byStudent.length} />
          <Stat
            label="WPM médio (válidas)"
            value={avg(
              valid.reduce((a, s) => a + s.wpm, 0),
              valid.length,
            )}
          />
          <Stat label="Textos cadastrados" value={realTexts.length} />
          <Stat label="Materiais de prática" value={materials.length} />
          <Stat label="Programas ativos" value={programs.filter((p) => p.active).length} />
        </div>
      </div>
    )
  }

  if (slug === 'textos-oficiais') {
    const official = realTexts.filter((t) => {
      const hay = `${t.title} ${t.topic}`.toLowerCase()
      return hay.includes('oficial') || hay.includes('manifesto') || hay.includes('institucional')
    })
    if (official.length === 0) {
      return (
        <EmptyState
          title="Nenhum texto oficial cadastrado ainda"
          description="Crie textos institucionais com tópico 'Textos Oficiais' na Gestão de Textos ou no Editor Avançado — eles aparecem aqui automaticamente."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/typing-lab/editor-avancado">
                <Button size="sm" className="h-9 min-h-[36px] rounded-xl text-xs font-bold">
                  Abrir Editor Avançado
                </Button>
              </Link>
              <BackToLabAction />
            </div>
          }
        />
      )
    }
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Repositório oficial"
          description="Textos institucionais reais da coleção typing_texts."
        />
        {official.map((t) => (
          <PortalCard key={t.id} className="p-4 space-y-2">
            <p className="text-sm font-bold text-foreground">{t.title}</p>
            <p className="whitespace-pre-wrap text-xs text-muted-foreground">{t.content}</p>
          </PortalCard>
        ))}
      </div>
    )
  }

  if (slug === 'manifesto-movimento') {
    const manifesto = realTexts.find((t) => t.title.toLowerCase().includes('manifesto'))
    if (!manifesto) {
      return (
        <EmptyState
          title="Manifesto ainda não cadastrado"
          description="Cadastre o texto do movimento com título contendo 'Manifesto' na Gestão de Textos para que ele seja exibido aqui."
          action={<BackToLabAction />}
        />
      )
    }
    return (
      <PortalCard className="p-5 sm:p-7">
        <p className="text-sm font-black uppercase tracking-wide text-violet-600 dark:text-violet-400">
          {manifesto.title}
        </p>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {manifesto.content}
        </p>
      </PortalCard>
    )
  }

  if (slug === 'biblioteca-arquivos') {
    if (materials.length === 0) return <EmptyNoData what="materiais de prática" />
    return (
      <div className="space-y-3">
        <SectionHeading
          title={`${materials.length} material(is) de prática`}
          description="Biblioteca real da coleção lab_practice_materials — todos podem ser treinados no laboratório."
        />
        {materials.map((m) => (
          <PortalCard key={m.id} className="p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-foreground">{m.title}</p>
              <Badge variant="outline" className="text-[10px]">
                {m.level}
              </Badge>
              {m.program_name && (
                <Badge variant="outline" className="text-[10px]">
                  {m.program_name}
                </Badge>
              )}
              {m.active === false && (
                <Badge variant="outline" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <Link to="/typing-lab" className="inline-block">
              <Button
                size="sm"
                variant="outline"
                className="h-9 min-h-[36px] rounded-xl text-xs font-bold"
              >
                Praticar
              </Button>
            </Link>
          </PortalCard>
        ))}
      </div>
    )
  }

  if (slug === 'atalhos-teclado') {
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Atalhos essenciais"
          description="Referência de combinações para treino de produtividade no teclado."
        />
        <DataTable head={['Combinação', 'Função']} rows={SHORTCUTS} />
        <BackToLabAction />
      </div>
    )
  }

  if (slug === 'personalizacao-tema') {
    const tema = config?.config?.tema
    const portalTema = config?.config?.portal_tema
    if (!tema) return <EmptyNoData what="configuração de tema" />
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Tema atual do laboratório"
          description="Valores reais gravados em lab_configs. Edite pelo painel de configuração prática do Typing Lab."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <PortalCard className="p-3.5 space-y-2">
            <span
              className="block h-8 w-full rounded-lg border"
              style={{ backgroundColor: tema.primary_color }}
              aria-hidden="true"
            />
            <p className="text-xs font-bold">Primária</p>
            <p className="text-xs text-muted-foreground">{tema.primary_color}</p>
          </PortalCard>
          <PortalCard className="p-3.5 space-y-2">
            <span
              className="block h-8 w-full rounded-lg border"
              style={{ backgroundColor: tema.secondary_color }}
              aria-hidden="true"
            />
            <p className="text-xs font-bold">Secundária</p>
            <p className="text-xs text-muted-foreground">{tema.secondary_color}</p>
          </PortalCard>
          <PortalCard className="p-3.5 space-y-2">
            <span
              className="block h-8 w-full rounded-lg border"
              style={{ backgroundColor: tema.accent_color }}
              aria-hidden="true"
            />
            <p className="text-xs font-bold">Destaque</p>
            <p className="text-xs text-muted-foreground">{tema.accent_color}</p>
          </PortalCard>
          <PortalCard className="p-3.5 space-y-1">
            <p className="text-xs font-bold">Tipografia</p>
            <p className="text-xs text-muted-foreground">{tema.font_family}</p>
            <p className="text-xs text-muted-foreground">
              Raio dos cards: {tema.card_border_radius}
            </p>
            {portalTema && (
              <p className="text-xs text-muted-foreground">
                Paleta do portal: {portalTema.palette}
              </p>
            )}
          </PortalCard>
        </div>
        <BackToLabAction />
      </div>
    )
  }

  if (slug === 'configuracoes-globais') {
    const geral = config?.config?.geral
    if (!geral) return <EmptyNoData what="configuração global" />
    const flags: [string, boolean | number | string][] = [
      ['Cronômetro', geral.timer_enabled],
      ['Duração padrão (s)', geral.timer_seconds],
      ['Efeitos sonoros', geral.sound_effects],
      ['Volume', geral.sound_volume],
      ['Layout do teclado', geral.keyboard_layout],
      ['Teclado virtual', geral.virtual_keyboard_visible],
      ['Destacar tecla', geral.highlight_key],
      ['WPM ao vivo', geral.live_wpm],
      ['Precisão ao vivo', geral.live_accuracy],
      ['Penalidade de backspace', geral.backspace_penalty],
      ['Maiúsculas estritas', geral.strict_case],
    ]
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Parâmetros globais do motor de treino"
          description="Valores reais de lab_configs (campo geral)."
        />
        <DataTable
          head={['Parâmetro', 'Valor']}
          rows={flags.map(([k, v]) => [
            k,
            typeof v === 'boolean' ? (v ? 'Ativo' : 'Inativo') : String(v),
          ])}
        />
        <BackToLabAction />
      </div>
    )
  }

  if (slug === 'perfil-coordenador') {
    const prof = config?.config?.professor
    const inst = config?.config?.admin_master
    if (!prof) return <EmptyNoData what="dados do coordenador" />
    return (
      <div className="space-y-3">
        <SectionHeading
          title="Coordenação pedagógica"
          description="Dados reais registrados em lab_configs."
        />
        <PortalCard className="p-4 space-y-1.5 text-sm">
          <p>
            <span className="font-bold">Responsável:</span> {prof.responsavel || '—'}
          </p>
          <p>
            <span className="font-bold">Contato:</span> {prof.contato_suporte || '—'}
          </p>
          <p>
            <span className="font-bold">Instituição:</span> {inst?.institution_name || '—'}
          </p>
          <p>
            <span className="font-bold">CNPJ:</span> {inst?.cnpj || '—'}
          </p>
          <p className="text-xs text-muted-foreground">{prof.orientacoes}</p>
        </PortalCard>
      </div>
    )
  }

  if (slug === 'conteudos-escola') {
    const topics = new Set(realTexts.map((t) => t.topic).filter(Boolean))
    return (
      <div className="space-y-4">
        <SectionHeading
          title="Matriz curricular do laboratório"
          description="Programas e tópicos reais cadastrados no banco."
        />
        {programs.length === 0 ? (
          <EmptyNoData what="programas curriculares" />
        ) : (
          <DataTable
            head={['Programa', 'Módulos', 'Aulas', 'Ativo']}
            rows={programs.map((p) => [
              p.name,
              p.total_modules,
              p.lessons_count,
              p.active ? 'Sim' : 'Não',
            ])}
          />
        )}
        <PortalCard className="p-4">
          <p className="text-sm font-bold text-foreground">Tópicos de texto cadastrados</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[...topics].map((t) => (
              <Badge key={t} variant="outline" className="text-[10px]">
                {t}
              </Badge>
            ))}
          </div>
        </PortalCard>
      </div>
    )
  }

  if (slug === 'exportacao-dados') {
    const exportSessions = () => {
      const rows: (string | number)[][] = [
        [
          'id',
          'aluno',
          'email',
          'turma',
          'licao',
          'wpm',
          'precisao',
          'erros',
          'duracao_s',
          'criado_em',
        ],
        ...(sessions || []).map((s) => [
          s.id,
          s.user_name,
          s.user_email,
          s.turma,
          s.licao,
          s.wpm,
          s.accuracy,
          s.errors,
          s.duration_seconds,
          s.created,
        ]),
      ]
      downloadCsv('typing_sessions.csv', rows)
    }
    const exportTexts = () => {
      const rows: (string | number)[][] = [
        ['id', 'titulo', 'topico', 'nivel', 'ativo', 'criado_em'],
        ...realTexts.map((t) => [
          t.id,
          t.title,
          t.topic,
          t.difficulty,
          t.active ? 'Sim' : 'Não',
          t.created ?? '',
        ]),
      ]
      downloadCsv('typing_texts.csv', rows)
    }
    return (
      <div className="space-y-4">
        <SectionHeading
          title="Exportação de dados reais"
          description="Gera CSV a partir das coleções typing_sessions e typing_texts do banco."
        />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            className="h-10 min-h-[36px] gap-1.5 rounded-xl text-xs font-bold"
            onClick={exportSessions}
            disabled={!sessions || sessions.length === 0}
          >
            <Download className="h-3.5 w-3.5" /> Exportar sessões ({sessions?.length ?? 0})
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-10 min-h-[36px] gap-1.5 rounded-xl text-xs font-bold"
            onClick={exportTexts}
            disabled={realTexts.length === 0}
          >
            <Download className="h-3.5 w-3.5" /> Exportar textos ({realTexts.length})
          </Button>
        </div>
        {(sessions?.length ?? 0) === 0 && realTexts.length === 0 && (
          <EmptyNoData what="dados para exportar" />
        )}
      </div>
    )
  }

  return (
    <EmptyState
      title="Módulo sem conteúdo configurado"
      description="Este módulo existe no plano do laboratório, mas ainda não tem fonte de dados vinculada. Volte ao Typing Lab para praticar."
      action={<BackToLabAction />}
    />
  )
}
