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
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Clock,
  Layers,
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

  const selectedComp =
    report.competencies.find((c) => c.id === selectedCompId) || report.competencies[0]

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
        {/* Grid de Competências com Nível e Histórico */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {report.competencies.map((comp) => {
            const isSelected = comp.id === selectedComp?.id
            const diffFromPrev =
              comp.historicalLevel !== undefined ? comp.level - comp.historicalLevel : 0

            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => setSelectedCompId(comp.id)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  isSelected
                    ? 'border-violet-500 bg-violet-50/50 dark:bg-violet-950/20 shadow-xs ring-1 ring-violet-500'
                    : 'border-border/70 hover:border-violet-200 dark:hover:border-zinc-700 bg-card'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-foreground flex items-center gap-1.5">
                    {comp.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="font-black text-sm text-violet-600 dark:text-violet-400">
                      {comp.level}%
                    </span>
                    {diffFromPrev > 0 && (
                      <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px] px-1.5 py-0 h-4 font-bold flex items-center gap-0.5">
                        <ArrowUpRight className="h-2.5 w-2.5" />+{diffFromPrev}%
                      </Badge>
                    )}
                  </div>
                </div>

                <Progress value={comp.level} className="h-2 mb-2" />

                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="capitalize">{comp.category || 'Técnica'}</span>
                  <span>
                    Histórico:{' '}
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
