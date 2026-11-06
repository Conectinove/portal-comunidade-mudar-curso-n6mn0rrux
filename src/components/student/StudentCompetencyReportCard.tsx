import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import {
  TrendingUp,
  Award,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Clock,
  Layers,
  Flame,
  AlertTriangle,
  History,
} from 'lucide-react'
import {
  calculateStudentCompetencies,
  type StudentCompetencyReport,
  type StudentCompetencyItem,
  type CompetencyRecommendation,
  type CompetencyScore,
} from '@/services/studentCompetencyService'
import { getStudentPerformance } from '@/services/studentPerformanceService'
import { listUserLessonProgress } from '@/services/community'

interface StudentCompetencyReportCardProps {
  studentId: string
  studentName?: string
  className?: string
  compact?: boolean
}

export function StudentCompetencyReportCard({
  studentId,
  studentName,
  className,
  compact = false,
}: StudentCompetencyReportCardProps) {
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<StudentCompetencyReport | null>(null)
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    async function load() {
      if (!studentId) return
      setLoading(true)
      try {
        const [perf, progressList] = await Promise.all([
          getStudentPerformance(studentId).catch(() => null),
          listUserLessonProgress().catch(() => []),
        ])

        const res = await calculateStudentCompetencies(studentId, perf, progressList)
        if (isMounted) {
          setReport(res)
          if (res.competencies.length > 0) {
            setSelectedCompId(res.competencies[0].id)
          }
        }
      } catch (err) {
        console.warn('Erro ao carregar relatório de competências:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void load()

    return () => {
      isMounted = false
    }
  }, [studentId])

  // Filtros no lado cliente (declarados incondicionalmente no topo)
  const [levelRangeFilter, setLevelRangeFilter] = useState<
    'todos' | 'crescimento' | 'estavel' | 'atencao'
  >('todos')
  const [searchQuery, setSearchQuery] = useState('')
  const [historyPeriodWeeks, setHistoryPeriodWeeks] = useState<'2' | '4' | '8'>('4')

  if (loading) {
    return (
      <Card className={`rounded-3xl border-border bg-card p-6 shadow-xs ${className || ''}`}>
        <div className="flex items-center gap-3 animate-pulse">
          <div className="h-10 w-10 rounded-2xl bg-muted" />
          <div className="space-y-2 flex-1">
            <div className="h-4 w-48 rounded-md bg-muted" />
            <div className="h-3 w-32 rounded-md bg-muted" />
          </div>
        </div>
      </Card>
    )
  }

  if (!report || report.competencies.length === 0) {
    return null
  }

  // Aplicação dos filtros sobre as competências carregadas
  const filteredCompetencies = (report.competencies || []).filter((comp) => {
    // 1. Busca por nome
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      const matchName = comp.name.toLowerCase().includes(q)
      const matchCat = (comp.category || '').toLowerCase().includes(q)
      if (!matchName && !matchCat) return false
    }

    // 2. Filtro por faixa de nível / status
    if (levelRangeFilter === 'crescimento') {
      const isGrowing = (comp.weeklyDelta || 0) > 0 || comp.score >= 70
      if (!isGrowing) return false
    } else if (levelRangeFilter === 'estavel') {
      const isStable = (comp.weeklyDelta || 0) === 0 && comp.score >= 50 && comp.score < 70
      if (!isStable) return false
    } else if (levelRangeFilter === 'atencao') {
      const isAttention = comp.score < 50 || (comp.weeklyDelta || 0) < 0
      if (!isAttention) return false
    }

    return true
  })

  const selectedComp =
    filteredCompetencies.find((c) => c.id === selectedCompId) ||
    filteredCompetencies[0] ||
    report.competencies[0]

  return (
    <Card
      className={`rounded-3xl border-border bg-card shadow-xs overflow-hidden ${className || ''}`}
    >
      <CardHeader className="bg-gradient-to-r from-violet-500/10 via-indigo-500/10 to-transparent pb-4 border-b border-border/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-xs">
              <TrendingUp className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="text-lg font-black text-foreground flex items-center gap-2">
                Relatório de Evolução de Competências
                <Badge
                  variant="outline"
                  className="bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300 border-violet-200"
                >
                  Índice Geral: {report.overallAverage}%
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Acompanhamento contínuo do radar prático, teórico e comportamental de{' '}
                {studentName || 'você'}
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Resumo no topo: Crescimento vs Atenção e Destaques da Semana */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/50 dark:border-emerald-950 dark:bg-emerald-950/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
                <TrendingUp className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                  Em Crescimento
                </p>
                <p className="text-sm font-black text-emerald-950 dark:text-emerald-100">
                  {report.growingCount ??
                    report.competencies.filter((c) => (c.weeklyDelta || 0) > 0 || c.score >= 70)
                      .length}{' '}
                  competências
                </p>
              </div>
            </div>
            <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-0 text-[10px] font-bold">
              Subindo
            </Badge>
          </div>

          <div className="p-3.5 rounded-2xl border border-amber-200/70 bg-amber-50/50 dark:border-amber-950 dark:bg-amber-950/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                  Em Atenção
                </p>
                <p className="text-sm font-black text-amber-950 dark:text-amber-100">
                  {report.attentionCount ??
                    report.competencies.filter((c) => c.score < 50 || (c.weeklyDelta || 0) <= 0)
                      .length}{' '}
                  competências
                </p>
              </div>
            </div>
            <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border-0 text-[10px] font-bold">
              Priorizar
            </Badge>
          </div>

          {/* Destaque: Maior Avanço */}
          {report.biggestAdvance && (
            <div className="p-3.5 rounded-2xl border border-violet-200/70 bg-violet-50/50 dark:border-violet-950 dark:bg-violet-950/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300 shrink-0">
                  <Flame className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-violet-800 dark:text-violet-300">
                    Maior Avanço
                  </p>
                  <p className="text-xs font-black text-violet-950 dark:text-violet-100 truncate">
                    {report.biggestAdvance.name}
                  </p>
                </div>
              </div>
              <Badge className="bg-violet-600 text-white border-0 text-[10px] font-black shrink-0">
                +{report.biggestAdvance.weeklyDelta ?? 5}%
              </Badge>
            </div>
          )}

          {/* Destaque: Maior Ponto de Foco */}
          {report.weakest && (
            <div className="p-3.5 rounded-2xl border border-rose-200/70 bg-rose-50/50 dark:border-rose-950 dark:bg-rose-950/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300 shrink-0">
                  <AlertCircle className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-rose-800 dark:text-rose-300">
                    Ponto de Atenção
                  </p>
                  <p className="text-xs font-black text-rose-950 dark:text-rose-100 truncate">
                    {report.weakest.name}
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className="border-rose-300 text-rose-700 dark:border-rose-800 dark:text-rose-300 text-[10px] font-black shrink-0"
              >
                {report.weakest.score}%
              </Badge>
            </div>
          )}
        </div>

        {/* Barra de Filtros: Nível, Busca e Período do Histórico */}
        <div className="p-4 rounded-2xl bg-muted/30 border border-border/70 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar competência pelo nome..."
                className="w-full h-9 rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground font-bold"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Faixas de nível */}
            <div className="flex items-center gap-1 bg-background border border-border rounded-xl p-1 text-xs">
              <button
                type="button"
                onClick={() => setLevelRangeFilter('todos')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  levelRangeFilter === 'todos'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Todas ({report.competencies.length})
              </button>
              <button
                type="button"
                onClick={() => setLevelRangeFilter('crescimento')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  levelRangeFilter === 'crescimento'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Em Crescimento
              </button>
              <button
                type="button"
                onClick={() => setLevelRangeFilter('estavel')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  levelRangeFilter === 'estavel'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Estáveis
              </button>
              <button
                type="button"
                onClick={() => setLevelRangeFilter('atencao')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  levelRangeFilter === 'atencao'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Atenção
              </button>
            </div>

            {/* Alternância de período histórico (2, 4 ou 8 semanas) */}
            <div className="flex items-center gap-1 bg-background border border-border rounded-xl p-1 text-xs">
              <span className="text-[10px] text-muted-foreground font-semibold px-1.5 flex items-center gap-1">
                <History className="h-3 w-3" /> Histórico:
              </span>
              {(['2', '4', '8'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setHistoryPeriodWeeks(w)}
                  className={`px-2 py-0.5 rounded-lg font-bold transition-all text-xs ${
                    historyPeriodWeeks === w
                      ? 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title={`Ver histórico das últimas ${w} semanas`}
                >
                  {w} sem.
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mensagem de nenhum resultado se filtros esconderem tudo */}
        {filteredCompetencies.length === 0 && (
          <div className="p-8 text-center rounded-2xl border border-dashed border-border bg-muted/10 space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Nenhuma competência encontrada com os filtros atuais.
            </p>
            <p className="text-xs text-muted-foreground">
              Tente limpar a busca ou selecionar a faixa "Todas".
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('')
                setLevelRangeFilter('todos')
              }}
              className="rounded-xl mt-2"
            >
              Limpar Filtros
            </Button>
          </div>
        )}

        {/* Grid de Competências com Nível e Mini-Histórico */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredCompetencies.map((comp) => {
            const isSelected = comp.id === selectedComp?.id
            const diffFromPrev = comp.weeklyDelta !== undefined ? comp.weeklyDelta : 0

            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => setSelectedCompId(comp.id)}
                className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-violet-500 bg-violet-50/50 dark:bg-violet-950/20 shadow-xs ring-1 ring-violet-500'
                    : 'border-border/70 hover:border-violet-200 dark:hover:border-zinc-700 bg-card'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2 gap-2">
                    <span className="font-bold text-sm text-foreground leading-tight">
                      {comp.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-black text-sm text-violet-600 dark:text-violet-400">
                        {comp.level}%
                      </span>
                      {diffFromPrev > 0 ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px] px-1.5 py-0 h-4 font-bold flex items-center gap-0.5">
                          <ArrowUpRight className="h-2.5 w-2.5" />+{diffFromPrev}%
                        </Badge>
                      ) : diffFromPrev < 0 ? (
                        <Badge className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-0 text-[10px] px-1.5 py-0 h-4 font-bold flex items-center gap-0.5">
                          <ArrowDownRight className="h-2.5 w-2.5" />
                          {diffFromPrev}%
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1 py-0 h-4 text-muted-foreground border-border"
                        >
                          0%
                        </Badge>
                      )}
                    </div>
                  </div>

                  <Progress value={comp.level} className="h-2 mb-2" />

                  {/* Mini-Histórico com período selecionado (2, 4 ou 8 semanas) em barras verticais */}
                  {comp.weeklyHistory &&
                    comp.weeklyHistory.length > 0 &&
                    (() => {
                      const count = parseInt(historyPeriodWeeks, 10)
                      const slice = comp.weeklyHistory.slice(-count)
                      return (
                        <div className="mb-3 pt-1 border-t border-border/40">
                          <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                            <span className="flex items-center gap-1 font-semibold">
                              <History className="h-2.5 w-2.5" /> {historyPeriodWeeks} sem.
                            </span>
                            <span className="font-mono text-[9px]">
                              {slice.map((v) => `${v}%`).join(' → ')}
                            </span>
                          </div>
                          <div
                            className="gap-1 h-3.5 items-end"
                            style={{
                              display: 'grid',
                              gridTemplateColumns: `repeat(${slice.length}, minmax(0, 1fr))`,
                            }}
                          >
                            {slice.map((val, idx) => (
                              <div
                                key={idx}
                                title={`Semana -${slice.length - 1 - idx}: ${val}%`}
                                className={`rounded-xs w-full transition-all ${
                                  idx === slice.length - 1
                                    ? 'bg-violet-600 dark:bg-violet-400'
                                    : 'bg-muted-foreground/30 hover:bg-violet-300'
                                }`}
                                style={{ height: `${Math.max(20, Math.min(100, val))}%` }}
                              />
                            ))}
                          </div>
                        </div>
                      )
                    })()}
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                  <span className="capitalize">{comp.category || 'Técnica'}</span>
                  <span>
                    Semana anterior:{' '}
                    <strong className="text-foreground">
                      {comp.historicalLevel !== undefined
                        ? `${comp.historicalLevel}%`
                        : `${comp.level}%`}
                    </strong>
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Detalhe da Competência Selecionada com Recomendações Instrutivas */}
        {selectedComp && (
          <div className="rounded-2xl border border-border bg-muted/20 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-black text-base text-foreground flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                  Plano para Elevar: {selectedComp.name}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Nível atual: <strong>{selectedComp.level}%</strong> | Meta sugerida:{' '}
                  <strong>{Math.min(100, Math.max(selectedComp.level + 20, 80))}%</strong>
                </p>
              </div>

              <Badge className="self-start sm:self-auto bg-violet-600 text-white font-bold text-xs">
                {selectedComp.level >= 80
                  ? 'Nível Avançado'
                  : selectedComp.level >= 50
                    ? 'Nível Intermediário'
                    : 'Em Construção'}
              </Badge>
            </div>

            {/* Recomendação Instrutiva */}
            <div className="rounded-xl border border-violet-200 dark:border-violet-900/40 bg-violet-50/50 dark:bg-violet-950/30 p-4 space-y-2">
              <div className="flex items-start gap-2.5">
                <Lightbulb className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h5 className="font-bold text-sm text-foreground">
                    O que fazer para subir esta competência:
                  </h5>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {selectedComp.recommendation?.whatToDoNext ||
                      `Pratique os módulos práticos e exercícios de laboratório de ${selectedComp.name} para consolidar seus conhecimentos e subir para o próximo nível.`}
                  </p>
                </div>
              </div>

              {selectedComp.recommendation?.recommendedLessonTrack && (
                <div className="pt-2 border-t border-violet-200/50 dark:border-violet-900/30 flex items-center gap-2 text-xs text-violet-700 dark:text-violet-300 font-semibold">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Trilha recomendada: {selectedComp.recommendation.recommendedLessonTrack}
                  </span>
                </div>
              )}
            </div>

            {/* Ações / Dicas Rápidas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-2 p-2 rounded-xl bg-background border border-border/60">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Entregar pelo menos 1 projeto prático da trilha</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl bg-background border border-border/60">
                <Clock className="h-4 w-4 text-violet-500 shrink-0" />
                <span>Revisar aulas com nota inferior a 70%</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
