/**
 * Frente 2 — seção de estatísticas de avaliações do instrutor no
 * /instrutor/metricas. Recebe os dados já agregados pelo hook
 * instructor_metrics (POST /backend/v1/instructor-metrics).
 */
import { MessageSquareQuote, Send } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StarsDisplay } from '@/components/ratings/RatingStars'
import type { InstructorReviewStats } from '@/services/instructorMetrics'

function formatDatePtBr(iso: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export function ReviewStatsSection({ stats }: { stats: InstructorReviewStats | null }) {
  if (!stats) return null

  const dist: { star: 1 | 2 | 3 | 4 | 5; count: number }[] = [
    { star: 5, count: stats.distribution[5] || 0 },
    { star: 4, count: stats.distribution[4] || 0 },
    { star: 3, count: stats.distribution[3] || 0 },
    { star: 2, count: stats.distribution[2] || 0 },
    { star: 1, count: stats.distribution[1] || 0 },
  ]
  const maxCount = Math.max(1, ...dist.map((d) => d.count))

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base font-black">
          <MessageSquareQuote className="h-5 w-5 text-amber-500" aria-hidden="true" />
          Estatísticas de avaliações
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {stats.total === 0 ? (
          <p className="text-sm font-semibold text-muted-foreground">
            Nenhuma avaliação recebida ainda. As estatísticas aparecem quando seus alunos avaliarem
            os cursos.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Total de avaliações
                </p>
                <p className="text-xl font-black">{stats.total}</p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Média geral
                </p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <p className="text-xl font-black">{stats.average.toFixed(1)}</p>
                  <StarsDisplay value={stats.average} size="h-4 w-4" />
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Respondidas
                </p>
                <p className="text-xl font-black">
                  {stats.answered}
                  <span className="text-xs font-bold text-muted-foreground"> de {stats.total}</span>
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Respondidas (%)
                </p>
                <p className="text-xl font-black">
                  {stats.total > 0 ? Math.round((stats.answered / stats.total) * 100) : 0}%
                </p>
              </div>
            </div>

            {/* Distribuição por nota (barras) */}
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-wide text-muted-foreground">
                Distribuição por nota
              </p>
              <div className="space-y-1.5">
                {dist.map((d) => (
                  <div key={d.star} className="flex items-center gap-2">
                    <span className="w-8 shrink-0 text-right text-xs font-black">{d.star}★</span>
                    <div
                      className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"
                      role="meter"
                      aria-valuenow={d.count}
                      aria-valuemin={0}
                      aria-valuemax={stats.total}
                      aria-label={`${d.count} avaliações com ${d.star} estrelas`}
                    >
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${(d.count / maxCount) * 100}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-xs font-bold text-muted-foreground">
                      {d.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Últimas avaliações com comentário */}
            {stats.latest_comments && stats.latest_comments.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-black uppercase tracking-wide text-muted-foreground">
                  Últimas avaliações com comentário
                </p>
                <ul className="space-y-2">
                  {stats.latest_comments.map((c, i) => (
                    <li key={i} className="rounded-lg border p-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <StarsDisplay value={c.rating} size="h-3.5 w-3.5" />
                        <span className="text-xs font-black">{c.author}</span>
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          em {c.course_title} • {formatDatePtBr(c.created)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm">{c.comment}</p>
                      {c.instructor_reply ? (
                        <p className="mt-1 flex items-start gap-1 rounded-md bg-muted/50 px-2 py-1 text-xs font-semibold text-muted-foreground">
                          <Send className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                          Sua resposta: {c.instructor_reply}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}
