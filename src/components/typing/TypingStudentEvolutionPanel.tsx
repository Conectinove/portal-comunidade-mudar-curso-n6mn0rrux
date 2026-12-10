// Painel do professor/admin do Lab: gráfico de evolução por aluno.
// Seleciona um aluno (das turmas/rankings) e mostra a linha do tempo das
// sessões confiáveis dele (WPM + precisão), com exportação CSV.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, TrendingUp, User as UserIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { buildCsv, csvDateSuffix, downloadCsv } from '@/lib/csv'
import { StudentEvolutionChart, type EvolutionPoint } from './StudentEvolutionChart'
import { fetchStudentEvolutionSessions } from '@/services/typingStudentEvolution'
import type { TypingSessionRecord } from '@/services/typingSpeedRankingService'

export interface StudentOption {
  userId: string
  userName: string
  turma?: string
}

interface TypingStudentEvolutionPanelProps {
  students: StudentOption[]
  className?: string
}

const PAGE_SIZE = 40

export function TypingStudentEvolutionPanel({
  students,
  className,
}: TypingStudentEvolutionPanelProps) {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<StudentOption | null>(null)
  const [sessions, setSessions] = useState<TypingSessionRecord[] | null>(null)
  const [loading, setLoading] = useState(false)

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase()
    const base = students.slice(0, 200)
    if (!q) return base
    return base.filter(
      (s) => s.userName.toLowerCase().includes(q) || (s.turma || '').toLowerCase().includes(q),
    )
  }, [students, search])

  const load = useCallback(async (student: StudentOption) => {
    setLoading(true)
    try {
      const list = await fetchStudentEvolutionSessions(student.userId)
      setSessions(list)
    } catch {
      setSessions([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!selected) return
    load(selected)
  }, [selected, load])

  const points: EvolutionPoint[] = useMemo(() => {
    if (!sessions) return []
    return sessions
      .slice()
      .sort((a, b) => (a.created || '').localeCompare(b.created || ''))
      .map((s) => ({
        label: (s.created || '').slice(5, 10).split('-').reverse().join('/'),
        wpm: Math.round(s.wpm || 0),
        accuracy: Math.round(s.accuracy || 0),
      }))
  }, [sessions])

  const avgWpm = points.length
    ? Math.round(points.reduce((a, p) => a + p.wpm, 0) / points.length)
    : 0
  const lastWpm = points.length ? points[points.length - 1].wpm : 0
  const firstWpm = points.length ? points[0].wpm : 0
  const delta = lastWpm - firstWpm

  const handleExport = () => {
    if (!selected || !sessions || sessions.length === 0) return
    const csv = buildCsv(
      [
        'Data',
        'Hora',
        'WPM',
        'Precisão (%)',
        'Duração (s)',
        'Acertos (chars)',
        'Total (chars)',
        'Erros',
        'Turma',
        'Aula',
      ],
      sessions.map((s) => {
        const d = s.created ? new Date(s.created) : null
        const p = (n: number) => String(n).padStart(2, '0')
        return [
          d ? `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}` : '',
          d ? `${p(d.getHours())}:${p(d.getMinutes())}` : '',
          Math.round(s.wpm || 0),
          Math.round(s.accuracy || 0),
          Math.round(s.duration_seconds || 0),
          s.correct_chars ?? '',
          s.total_chars ?? '',
          s.errors ?? '',
          s.turma || '',
          s.licao || '',
        ]
      }),
    )
    const safeName = selected.userName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .toLowerCase()
    downloadCsv(`evolucao_${safeName}_${csvDateSuffix()}.csv`, csv)
  }

  const selectedListId = selected ? 'evolution-student-selected' : undefined

  return (
    <div
      className={cn(
        'rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900',
        className,
      )}
    >
      <h4 className="flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-white">
        <TrendingUp className="h-4 w-4 text-violet-600" />
        Evolução por aluno
      </h4>
      <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
        Selecione um aluno para ver a linha do tempo de WPM e precisão das sessões confiáveis.
      </p>

      {/* Seleção do aluno */}
      <div className="mt-3 space-y-2">
        <label htmlFor="evolution-student-search" className="sr-only">
          Buscar aluno
        </label>
        <Input
          id="evolution-student-search"
          type="search"
          placeholder="Buscar aluno por nome ou turma…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 text-xs"
          autoComplete="off"
        />
        {selectedListId && (
          <label htmlFor={selectedListId} className="sr-only">
            Aluno selecionado
          </label>
        )}
        <ul
          id={selectedListId}
          className="max-h-44 divide-y divide-neutral-100 overflow-y-auto rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800"
          role="listbox"
          aria-label="Alunos disponíveis"
        >
          {filteredStudents.length === 0 && (
            <li className="px-3 py-3 text-center text-[11px] text-neutral-400">
              Nenhum aluno encontrado.
            </li>
          )}
          {filteredStudents.map((s) => (
            <li key={s.userId}>
              <button
                type="button"
                role="option"
                aria-selected={selected?.userId === s.userId}
                onClick={() => setSelected(s)}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800/60',
                  selected?.userId === s.userId && 'bg-violet-50 dark:bg-violet-950/40',
                )}
              >
                <UserIcon className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <span className="min-w-0 flex-1 truncate font-medium text-neutral-700 dark:text-neutral-200">
                  {s.userName}
                </span>
                {s.turma && (
                  <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                    {s.turma}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Gráfico */}
      {selected && (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-neutral-700 dark:text-neutral-200">
              {selected.userName}
              {selected.turma && (
                <span className="ml-1 font-normal text-neutral-400">· turma {selected.turma}</span>
              )}
            </p>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'font-mono text-[11px] font-bold',
                  delta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500',
                )}
              >
                {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)} WPM no período
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={loading || !sessions || sessions.length === 0}
                className="min-h-[36px] px-3 text-[11px] font-bold"
              >
                Exportar CSV
              </Button>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-neutral-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando sessões…
            </div>
          )}

          {!loading && points.length === 0 && (
            <p className="rounded-xl bg-neutral-50 px-3 py-6 text-center text-xs text-neutral-500 dark:bg-neutral-800/60">
              Este aluno ainda não tem sessões confiáveis (mínimo 5s com acertos).
            </p>
          )}

          {!loading && points.length > 0 && (
            <>
              <StudentEvolutionChart points={points} className="w-full" />
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-neutral-500">
                <span className="flex items-center gap-1">
                  <span className="h-0.5 w-4 rounded bg-violet-600" /> WPM
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-0.5 w-4 rounded bg-emerald-500" /> Precisão (%)
                </span>
                <span>
                  {points.length} sess{points.length === 1 ? 'ão' : 'ões'} · média {avgWpm} WPM
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
