/**
 * Seção de Métricas de Comentários para o Relatório de Engajamento da Central.
 * Exibe: total de comentários, comentaristas únicos, taxa de comentários,
 * média de respostas, comentário mais engajado e os comentaristas mais ativos.
 */
import { MessageCircle, Users, Reply, Flame, Sparkles } from 'lucide-react'
import type { PostCommentMetrics } from '@/services/centralCommentMetricsService'

interface CentralCommentMetricsSectionProps {
  metrics: PostCommentMetrics | null
}

export function CentralCommentMetricsSection({ metrics }: CentralCommentMetricsSectionProps) {
  if (!metrics || metrics.totalComments === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/80 p-5 bg-card text-center space-y-2">
        <div className="mx-auto h-9 w-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <MessageCircle className="h-4 w-4" />
        </div>
        <h4 className="text-xs font-black text-foreground">Nenhum comentário registrado ainda</h4>
        <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
          Incentive a comunidade a comentar nas redes ou no feed para gerar discussões e dados de
          engajamento profundo.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-gradient-to-br from-amber-500/[0.03] to-orange-500/[0.04] p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300">
            <MessageCircle className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-black text-foreground flex items-center gap-1.5">
              Métricas de Comentários
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1">
                <Sparkles className="h-2.5 w-2.5" />
                Interação Real
              </span>
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Comportamento e profundidade do debate gerado na comunidade
            </p>
          </div>
        </div>

        {/* 4 KPIs em linha */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-background/80 dark:bg-background/40 p-2 rounded-xl border border-border/60 text-center">
          <div className="px-2">
            <span className="text-[9px] uppercase font-bold text-muted-foreground block">
              Total
            </span>
            <span className="text-xs sm:text-sm font-black text-foreground">
              {metrics.totalComments}
            </span>
          </div>
          <div className="px-2 border-l border-border/60">
            <span className="text-[9px] uppercase font-bold text-muted-foreground block">
              Únicos
            </span>
            <span className="text-xs sm:text-sm font-black text-violet-700 dark:text-violet-300">
              {metrics.uniqueCommenters}
            </span>
          </div>
          <div className="px-2 border-l border-border/60">
            <span className="text-[9px] uppercase font-bold text-muted-foreground block">
              Taxa Coment.
            </span>
            <span className="text-xs sm:text-sm font-black text-amber-600">
              {metrics.commentRatePercent}%
            </span>
          </div>
          <div className="px-2 border-l border-border/60">
            <span className="text-[9px] uppercase font-bold text-muted-foreground block">
              Média Resp.
            </span>
            <span className="text-xs sm:text-sm font-black text-emerald-600">
              {metrics.avgRepliesPerComment}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Comentário Mais Engajado */}
        <div className="p-4 rounded-xl border border-border/80 bg-background/90 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-black text-foreground">
            <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <Flame className="h-4 w-4 fill-amber-500 text-amber-500" />
              Comentário Mais Engajado
            </span>
            {metrics.mostEngagedComment && (
              <span className="text-[10px] font-mono bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-full text-amber-800 dark:text-amber-300">
                {metrics.mostEngagedComment.repliesCount} resposta(s)
              </span>
            )}
          </div>

          {metrics.mostEngagedComment ? (
            <div className="space-y-1.5 text-xs bg-muted/40 p-3 rounded-lg border border-border/50">
              <div className="flex items-center justify-between">
                <span className="font-black text-foreground text-[11px]">
                  {metrics.mostEngagedComment.authorName}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {new Date(metrics.mostEngagedComment.created).toLocaleDateString('pt-BR')}
                </span>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed italic line-clamp-3">
                "{metrics.mostEngagedComment.content}"
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Nenhum comentário de destaque ainda.</p>
          )}
        </div>

        {/* Lista dos Comentaristas Mais Ativos */}
        <div className="p-4 rounded-xl border border-border/80 bg-background/90 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-black text-foreground">
            <span className="flex items-center gap-1.5 text-violet-700 dark:text-violet-400">
              <Users className="h-4 w-4 text-violet-600" />
              Comentaristas Mais Ativos
            </span>
            <span className="text-[10px] text-muted-foreground font-medium">Top 5</span>
          </div>

          <div className="space-y-2">
            {metrics.topCommenters.map((user, idx) => (
              <div
                key={user.authorId}
                className="flex items-center justify-between p-2 rounded-lg bg-muted/30 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-violet-600/10 text-violet-700 dark:text-violet-300 font-black text-[10px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-foreground text-[11px] truncate max-w-[150px] sm:max-w-[200px]">
                    {user.name}
                  </span>
                </div>
                <span className="text-[11px] font-black text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60 px-2 py-0.5 rounded-md">
                  {user.commentsCount} {user.commentsCount === 1 ? 'comentário' : 'comentários'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
export default CentralCommentMetricsSection
