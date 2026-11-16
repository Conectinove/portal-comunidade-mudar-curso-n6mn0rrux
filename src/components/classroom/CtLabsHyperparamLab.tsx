import { useState } from 'react'
import { Loader2, Play, Trophy, FlaskConical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { AiModelRunRecord, AiModelRunInput } from '@/services/aiModelRuns'
import { saveAiModelRun } from '@/services/aiModelRuns'

export type HyperparamTrialValues = {
  temperature: number
  blockCount: number
  detailLevel: number
  exerciseCount: number
}

export type HyperparamTrial = {
  params: HyperparamTrialValues
  run: AiModelRunRecord | null
  ok: boolean
  error?: string
}

type Props = {
  /** Executa UMA geração real com os parâmetros e devolve o conteúdo gerado por seção */
  runGeneration: (params: HyperparamTrialValues) => Promise<Record<string, string>>
  /** Carga inicial das execuções salvas (para compor a lista de tentativas com histórico) */
  initialRuns: AiModelRunRecord[]
  onApplyRun: (run: AiModelRunRecord) => void
  courseId?: string
  courseTitle?: string
  lessonId?: string
  lessonTitle?: string
  moduleTitle?: string
}

const PARAM_DEFS: {
  key: keyof HyperparamTrialValues
  label: string
  hint: string
  min: number
  max: number
  step: number
}[] = [
  {
    key: 'temperature',
    label: 'Temperatura (criatividade)',
    hint: 'Faixa base — ex.: 0,6',
    min: 0,
    max: 2,
    step: 0.1,
  },
  {
    key: 'blockCount',
    label: 'Tamanho (blocos por seção)',
    hint: 'Base — ex.: 3',
    min: 1,
    max: 8,
    step: 1,
  },
  {
    key: 'detailLevel',
    label: 'Nível de detalhe (1–5)',
    hint: '1 = resumido · 5 = aprofundado',
    min: 1,
    max: 5,
    step: 1,
  },
  {
    key: 'exerciseCount',
    label: 'Nº de exercícios',
    hint: 'Base — ex.: 4',
    min: 1,
    max: 10,
    step: 1,
  },
]

/**
 * Combinações testadas: a temperatura e o nº de blocos variam em torno do valor base
 * (base − desvio, base, base + desvio); nível de detalhe e nº de exercícios ficam fixos
 * no valor definido — limita a busca a 9 tentativas rápidas e legíveis.
 */
export function buildCombinations(base: HyperparamTrialValues): HyperparamTrialValues[] {
  const temps = [
    Math.max(0, Math.round((base.temperature - 0.3) * 10) / 10),
    base.temperature,
    Math.min(2, Math.round((base.temperature + 0.3) * 10) / 10),
  ]
  const blocks = [
    Math.max(1, base.blockCount - 1),
    base.blockCount,
    Math.min(8, base.blockCount + 1),
  ]
  const combos: HyperparamTrialValues[] = []
  for (const temperature of [...new Set(temps)]) {
    for (const blockCount of [...new Set(blocks)]) {
      combos.push({
        temperature,
        blockCount,
        detailLevel: Math.min(5, Math.max(1, Math.round(base.detailLevel))),
        exerciseCount: Math.min(10, Math.max(1, Math.round(base.exerciseCount))),
      })
    }
  }
  return combos
}

/** Pontuação local (0–100): completude das seções, estrutura e contagem de palavras */
export function scoreGeneratedContent(
  content: Record<string, string>,
  expectedSections: number,
): {
  score: number
  completenessPct: number
  wordCount: number
  structuredSections: number
} {
  const entries = Object.entries(content)
  const nonEmpty = entries.filter(([, v]) => (v || '').trim().length > 0)
  const completenessPct =
    expectedSections > 0
      ? Math.round((nonEmpty.length / expectedSections) * 100)
      : nonEmpty.length > 0
        ? 100
        : 0
  const wordCount = nonEmpty.reduce(
    (acc, [, v]) => acc + v.trim().split(/\s+/).filter(Boolean).length,
    0,
  )
  const structuredSections = nonEmpty.filter(
    ([, v]) =>
      /(\n\s*[-*•]|\n\s*\d+[.)]|##|<li>|<h[1-4])/i.test(v) || v.trim().split(/\s+/).length >= 40,
  ).length
  // Pesos: 50% completude, 30% volume (ideal ~120+ palavras por seção não vazia), 20% estrutura
  const volumePerSection = nonEmpty.length > 0 ? wordCount / nonEmpty.length : 0
  const volumeScore = Math.min(100, Math.round((volumePerSection / 120) * 100))
  const structureScore =
    nonEmpty.length > 0 ? Math.round((structuredSections / nonEmpty.length) * 100) : 0
  const score = Math.round(completenessPct * 0.5 + volumeScore * 0.3 + structureScore * 0.2)
  return { score, completenessPct, wordCount, structuredSections }
}

type CtLabsHyperparamLabProps = Props

export function CtLabsHyperparamLab({
  runGeneration,
  initialRuns,
  onApplyRun,
  courseId,
  courseTitle,
  lessonId,
  lessonTitle,
  moduleTitle,
}: CtLabsHyperparamLabProps) {
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [trials, setTrials] = useState<HyperparamTrial[]>([])
  const [base, setBase] = useState<HyperparamTrialValues>({
    temperature: 0.6,
    blockCount: 3,
    detailLevel: 3,
    exerciseCount: 4,
  })

  const okTrials = trials.filter((t) => t.ok && t.run)
  const bestTrial = okTrials.length
    ? okTrials.reduce((a, b) => ((b.run?.score ?? 0) > (a.run?.score ?? 0) ? b : a))
    : null

  const handleRunSearch = async () => {
    setRunning(true)
    setProgress({ done: 0, total: 0 })
    const combos = buildCombinations(base)
    setProgress({ done: 0, total: combos.length })
    const results: HyperparamTrial[] = []
    for (const params of combos) {
      try {
        const content = await runGeneration(params)
        const expected = Math.max(1, Object.keys(content).length)
        const { score, completenessPct, wordCount, structuredSections } = scoreGeneratedContent(
          content,
          expected,
        )
        const saved = await saveAiModelRun({
          courseId: courseId || '',
          courseTitle: courseTitle || '',
          lessonId: lessonId || '',
          lessonTitle: lessonTitle || '—',
          moduleTitle: moduleTitle || '—',
          params: { ...params },
          metrics: { completenessPct, wordCount, structuredSections },
          sections: content,
          score,
        })
        results.push({ params, run: saved, ok: !!saved })
        if (!saved)
          toast.warning(
            `Tentativa (temp. ${params.temperature}) gerou conteúdo, mas não foi possível salvar no PocketBase.`,
          )
      } catch (err) {
        console.error('[CtLabs] Falha na tentativa de geração:', err)
        results.push({ params, run: null, ok: false, error: 'Falha na geração' })
      }
      setProgress({ done: results.length, total: combos.length })
    }
    setTrials(results)
    setRunning(false)
    setProgress(null)
    const okCount = results.filter((r) => r.ok).length
    if (okCount === 0) {
      toast.error('Nenhuma tentativa foi concluída. Verifique a conexão e tente novamente.')
    } else {
      toast.success(
        `Busca concluída: ${okCount} de ${combos.length} tentativas salvas com pontuação.`,
      )
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-card p-4 sm:p-5">
        <h4 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
          <FlaskConical className="h-4 w-4 text-violet-600" />
          Faixas de parâmetros
        </h4>
        <p className="mt-1 text-xs text-muted-foreground">
          Defina o ponto base de cada parâmetro — a busca varia a temperatura e o tamanho em torno
          dele e executa até 9 combinações reais de geração, salvando cada tentativa no PocketBase.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PARAM_DEFS.map((p) => (
            <div key={p.key}>
              <label className="text-xs font-bold text-foreground" htmlFor={`hyperparam-${p.key}`}>
                {p.label}
              </label>
              <Input
                id={`hyperparam-${p.key}`}
                type="number"
                inputMode="decimal"
                min={p.min}
                max={p.max}
                step={p.step}
                value={base[p.key]}
                onChange={(e) => {
                  const num = Number(e.target.value)
                  if (!Number.isNaN(num)) setBase((b) => ({ ...b, [p.key]: num }))
                }}
                className="mt-1 h-11 bg-background text-sm"
                placeholder={p.hint}
              />
            </div>
          ))}
        </div>
        <Button
          className="mt-4 h-11 w-full gap-1.5 sm:w-auto sm:min-w-[240px]"
          disabled={running}
          onClick={() => void handleRunSearch()}
        >
          {running ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Executando {progress ? `${progress.done}/${progress.total}` : '…'}
            </>
          ) : (
            <>
              <Play className="h-4 w-4" /> Rodar busca de hiperparâmetros
            </>
          )}
        </Button>
      </div>

      {okTrials.length === 0 && !running && trials.length > 0 && (
        <div className="rounded-2xl border border-dashed bg-card p-6 text-center">
          <p className="text-xs text-muted-foreground">
            Nenhuma tentativa foi concluída com sucesso. Ajuste os parâmetros e rode a busca
            novamente — cada tentativa só entra na tabela quando a geração e o salvamento funcionam.
          </p>
        </div>
      )}

      {trials.length > 0 && okTrials.length > 0 && (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
            <h4 className="text-sm font-bold text-foreground">Tentativas da busca</h4>
            <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Trophy className="mr-1 h-3 w-3" /> Melhor: {bestTrial?.run?.score ?? 0} pts
            </Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-bold">#</th>
                  <th className="px-3 py-2 font-bold">Temperatura</th>
                  <th className="px-3 py-2 font-bold">Blocos</th>
                  <th className="px-3 py-2 font-bold">Detalhe</th>
                  <th className="px-3 py-2 font-bold">Exercícios</th>
                  <th className="px-3 py-2 font-bold">Completude</th>
                  <th className="px-3 py-2 font-bold">Palavras</th>
                  <th className="px-3 py-2 font-bold">Pontuação</th>
                  <th className="px-3 py-2 font-bold">Ação</th>
                </tr>
              </thead>
              <tbody>
                {trials.map((t, i) => {
                  const isBest = !!bestTrial && t.ok && t.run?.id === bestTrial.run?.id
                  return (
                    <tr
                      key={i}
                      className={cn(
                        'border-t',
                        isBest ? 'bg-emerald-50/70 dark:bg-emerald-500/10' : 'bg-background',
                      )}
                    >
                      <td className="px-3 py-2 font-semibold">
                        {i + 1}
                        {isBest && <span title="Melhor tentativa"> 🏆</span>}
                      </td>
                      <td className="px-3 py-2">{t.params.temperature}</td>
                      <td className="px-3 py-2">{t.params.blockCount}</td>
                      <td className="px-3 py-2">{t.params.detailLevel}</td>
                      <td className="px-3 py-2">{t.params.exerciseCount}</td>
                      <td className="px-3 py-2">{t.run?.metrics?.completenessPct ?? '—'}%</td>
                      <td className="px-3 py-2">{t.run?.metrics?.wordCount ?? '—'}</td>
                      <td className="px-3 py-2">
                        {t.ok ? (
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 font-bold',
                              isBest
                                ? 'bg-emerald-600 text-white'
                                : 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
                            )}
                          >
                            {t.run?.score ?? 0} pts
                          </span>
                        ) : (
                          <span className="text-red-500">{t.error || 'Falha'}</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {t.run ? (
                          <Button
                            size="sm"
                            variant={isBest ? 'default' : 'outline'}
                            className="h-11 min-h-[44px] px-3 text-xs"
                            onClick={() => onApplyRun(t.run!)}
                          >
                            Aplicar
                          </Button>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default CtLabsHyperparamLab
