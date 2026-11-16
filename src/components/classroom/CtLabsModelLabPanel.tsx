import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FlaskConical,
  LineChart,
  GitCompareArrows,
  FileDown,
  Copy,
  RefreshCw,
  Loader2,
  ChevronDown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { AiModelRunRecord } from '@/services/aiModelRuns'
import { listAiModelRuns } from '@/services/aiModelRuns'
import CtLabsHyperparamLab, {
  type HyperparamTrialValues,
} from '@/components/classroom/CtLabsHyperparamLab'
import CtLabsLearningCurve from '@/components/classroom/CtLabsLearningCurve'
import CtLabsModelCompare from '@/components/classroom/CtLabsModelCompare'

type LabTab = 'hiperparametros' | 'curva' | 'comparar' | 'relatorio'

type Props = {
  courseId: string
  courseTitle: string
  lessonTitle: string
  moduleTitle: string
  /** Executa UMA geração real com os parâmetros dados (mesmo motor do MagicAuthor) */
  runGeneration: (params: HyperparamTrialValues) => Promise<Record<string, string>>
  /** Aplica uma execução vencedora (o host decide o que fazer — ex.: preencher o preview) */
  onApplyRun?: (run: AiModelRunRecord) => void
}

const TABS: { key: LabTab; label: string; icon: typeof FlaskConical }[] = [
  { key: 'hiperparametros', label: 'Hiperparâmetros', icon: FlaskConical },
  { key: 'curva', label: 'Curva de Aprendizado', icon: LineChart },
  { key: 'comparar', label: 'Comparar', icon: GitCompareArrows },
  { key: 'relatorio', label: 'Relatório', icon: FileDown },
]

function fmtDate(iso?: string): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
  } catch {
    return iso
  }
}

/** Monta o relatório em texto (usado para .md, cópia e preview) */
function buildReportMarkdown(runs: AiModelRunRecord[], courseTitle: string): string {
  const lines: string[] = []
  lines.push(`# Relatório do Laboratório de Modelos IA — ${courseTitle || 'Curso'}`)
  lines.push('')
  lines.push(`Gerado em: ${fmtDate(new Date().toISOString())}`)
  lines.push(`Execuções salvas: ${runs.length}`)
  if (runs.length > 0) {
    const best = runs.reduce((a, b) => (b.score > a.score ? b : a))
    const avg = Math.round(runs.reduce((acc, r) => acc + (r.score || 0), 0) / runs.length)
    lines.push(`Melhor pontuação: ${best.score} pts (${best.lessonTitle})`)
    lines.push(`Pontuação média: ${avg} pts`)
  }
  lines.push('')
  lines.push(
    '| # | Data | Aula | Módulo | Temperatura | Blocos | Detalhe | Exercícios | Completude | Palavras | Pontuação |',
  )
  lines.push('|---|---|---|---|---|---|---|---|---|---|---|')
  runs
    .slice()
    .reverse()
    .forEach((r, i) => {
      lines.push(
        [
          `| ${i + 1}`,
          fmtDate(r.created),
          (r.lessonTitle || '—').replace(/\|/g, '/'),
          ((r.params?.module_title as string) || '—').replace(/\|/g, '/'),
          String(r.params?.temperature ?? '—'),
          String(r.params?.blockCount ?? '—'),
          String(r.params?.detailLevel ?? '—'),
          String(r.params?.exerciseCount ?? '—'),
          r.metrics?.completenessPct != null ? `${r.metrics.completenessPct}%` : '—',
          String(r.metrics?.wordCount ?? '—'),
          `${r.score} pts |`,
        ].join(' | '),
      )
    })
  if (runs.length === 0) {
    lines.push('_Nenhuma execução salva ainda — rode a Busca de Hiperparâmetros para gerar dados._')
  }
  return lines.join('\n')
}

/** Linhas tabulares simples para o preview do relatório (sem depender de markdown) */
function buildReportText(runs: AiModelRunRecord[], courseTitle: string): string {
  const lines: string[] = []
  lines.push(`RELATÓRIO DO LABORATÓRIO DE MODELOS IA — ${courseTitle || 'Curso'}`)
  lines.push(`Gerado em: ${fmtDate(new Date().toISOString())}`)
  lines.push(`Execuções salvas: ${runs.length}`)
  if (runs.length > 0) {
    const best = runs.reduce((a, b) => (b.score > a.score ? b : a))
    lines.push(`Melhor: ${best.score} pts — ${best.lessonTitle}`)
  }
  lines.push('')
  runs
    .slice()
    .reverse()
    .forEach((r, i) => {
      lines.push(
        `${i + 1}. [${fmtDate(r.created)}] ${r.lessonTitle || '—'} — temp. ${r.params?.temperature ?? '—'}, blocos ${r.params?.blockCount ?? '—'}, detalhe ${r.params?.detailLevel ?? '—'}, exercícios ${r.params?.exerciseCount ?? '—'} → ${r.metrics?.completenessPct ?? '—'}% completude, ${r.metrics?.wordCount ?? '—'} palavras, ${r.score} pts`,
      )
    })
  return lines.join('\n')
}

export function CtLabsModelLabPanel({
  courseId,
  courseTitle,
  lessonTitle,
  moduleTitle,
  runGeneration,
  onApplyRun,
}: Props) {
  const [tab, setTab] = useState<LabTab>('hiperparametros')
  const [runs, setRuns] = useState<AiModelRunRecord[]>([])
  const [loadingRuns, setLoadingRuns] = useState(true)
  const [reportText, setReportText] = useState('')

  const refreshRuns = useCallback(async () => {
    setLoadingRuns(true)
    const list = await listAiModelRuns(courseId || undefined, 100)
    setRuns(list)
    setLoadingRuns(false)
  }, [courseId])

  useEffect(() => {
    void refreshRuns()
  }, [refreshRuns])

  const markdown = useMemo(() => buildReportMarkdown(runs, courseTitle), [runs, courseTitle])

  const handleCopy = async () => {
    const text = reportText || buildReportText(runs, courseTitle)
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Relatório copiado para a área de transferência.')
    } catch {
      // Fallback: seleção manual
      setReportText(text)
      toast.error(
        'Não foi possível copiar automaticamente — o texto foi aberto abaixo, selecione e copie (Ctrl+C).',
      )
    }
  }

  const handleDownload = () => {
    try {
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const slug =
        (courseTitle || 'laboratorio-modelos')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'laboratorio-modelos'
      a.href = url
      a.download = `relatorio-laboratorio-modelos-${slug}.md`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Relatório .md baixado.')
    } catch {
      toast.error('Falha ao gerar o download do relatório.')
    }
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho do laboratório */}
      <div className="rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-bold text-foreground sm:text-lg">
            <FlaskConical className="h-5 w-5 text-violet-600" />
            Laboratório de Modelos IA
          </h3>
          <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
            {loadingRuns ? (
              <>
                <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Carregando…
              </>
            ) : (
              `${runs.length} execução(ões)`
            )}
          </Badge>
        </div>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Busque os melhores hiperparâmetros, acompanhe a curva de aprendizado, compare execuções
          lado a lado e exporte um relatório — tudo gravado em <code>ai_model_runs</code>.
        </p>

        {/* Sub-abas */}
        <div
          role="tablist"
          aria-label="Seções do laboratório de modelos"
          className="mt-3 flex gap-1 overflow-x-auto rounded-xl bg-muted/60 p-1"
        >
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm',
                tab === t.key
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conteúdo das sub-abas */}
      {tab === 'hiperparametros' && (
        <CtLabsHyperparamLab
          runGeneration={runGeneration}
          initialRuns={runs}
          onApplyRun={(run) => {
            onApplyRun?.(run)
            void refreshRuns()
          }}
          courseId={courseId}
          courseTitle={courseTitle}
          lessonTitle={lessonTitle}
          moduleTitle={moduleTitle}
        />
      )}

      {tab === 'curva' && (
        <CtLabsLearningCurve runs={runs} onRefreshRuns={() => void refreshRuns()} />
      )}

      {tab === 'comparar' && (
        <CtLabsModelCompare
          runs={runs}
          onApplyRun={(run) => {
            onApplyRun?.(run)
            void refreshRuns()
          }}
        />
      )}

      {tab === 'relatorio' && (
        <div className="space-y-4">
          <div className="rounded-2xl border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
                <FileDown className="h-4 w-4 text-violet-600" /> Exportar Relatório
              </h4>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="outline"
                  className="h-11 min-h-[44px] gap-1.5"
                  onClick={handleCopy}
                >
                  <Copy className="h-4 w-4" /> Copiar texto
                </Button>
                <Button className="h-11 min-h-[44px] gap-1.5" onClick={handleDownload}>
                  <FileDown className="h-4 w-4" /> Baixar .md
                </Button>
                <Button
                  variant="ghost"
                  className="h-11 min-h-[44px] gap-1.5"
                  onClick={() => void refreshRuns()}
                >
                  <RefreshCw className="h-4 w-4" /> Atualizar
                </Button>
              </div>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              O relatório reúne todas as {runs.length} execução(ões) salva(s){' '}
              {courseTitle ? `do curso “${courseTitle}”` : 'deste usuário'} com parâmetros, métricas
              e pontuações — copiável em PT-BR e baixável em Markdown.
            </p>

            {loadingRuns ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl border bg-background p-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Carregando execuções…
              </div>
            ) : runs.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                Nenhuma execução salva ainda. Rode a <strong>Busca de Hiperparâmetros</strong> na
                primeira sub-aba para gerar dados para o relatório.
              </div>
            ) : (
              <>
                <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border bg-muted/30 p-3 text-xs leading-relaxed text-foreground">
                  {reportText || buildReportText(runs, courseTitle)}
                </pre>
                <details className="mt-2">
                  <summary className="flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                    <ChevronDown className="h-3.5 w-3.5" /> Ver versão Markdown (tabela)
                  </summary>
                  <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border bg-muted/30 p-3 text-[11px] leading-relaxed text-muted-foreground">
                    {markdown}
                  </pre>
                </details>
              </>
            )}
          </div>

          {/* Últimas execuções — visão rápida */}
          {!loadingRuns && runs.length > 0 && (
            <div className="rounded-2xl border bg-card p-4 sm:p-5">
              <h4 className="text-sm font-bold text-foreground">Últimas execuções</h4>
              <ul className="mt-2 space-y-2">
                {runs.slice(0, 5).map((r) => (
                  <li
                    key={r.id}
                    className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 rounded-xl border bg-background/60 px-3 py-2 text-xs"
                  >
                    <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                      {r.lessonTitle || '—'}
                      <span className="ml-1.5 font-normal text-muted-foreground">
                        {fmtDate(r.created)}
                      </span>
                    </span>
                    <Badge variant="outline" className="shrink-0 font-bold">
                      {r.score} pts
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default CtLabsModelLabPanel
