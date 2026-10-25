/**
 * Componente de Curva de Retenção de Leitura e Horário de Pico de Interação.
 * Exibe a queda gradual de leitores por profundidade do post (0% a 100%)
 * e o horário com maior densidade de atividade.
 */
import React from 'react'
import { Surface } from '@/components/community/CommunityUI'
import { Badge } from '@/components/ui/badge'
import { BookOpen, Clock, Activity, ArrowDownRight, Sparkles } from 'lucide-react'

interface CentralRetentionAndPeakSectionProps {
  retentionCurve?: Array<{ depth: number; percentage: number; count: number }>
  peakInteractionTime?: {
    timeSlot: string
    count: number
    description: string
  }
  engagementScore?: number
}

export function CentralRetentionAndPeakSection({
  retentionCurve = [],
  peakInteractionTime,
  engagementScore = 0,
}: CentralRetentionAndPeakSectionProps) {
  const finalRetention = retentionCurve.find((p) => p.depth === 100)?.percentage ?? 0

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Curva de Retenção de Leitura (2 cols) */}
      <Surface className="lg:col-span-2 p-5 rounded-2xl border-border/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-black text-foreground flex items-center gap-2">
                <span>Curva de Retenção de Leitura</span>
                <Badge variant="outline" className="text-[10px] font-bold">
                  Profundidade de Rolagem
                </Badge>
              </h4>
              <p className="text-xs text-muted-foreground">
                Percentual de leitores ativos em cada seção do artigo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-[11px] text-muted-foreground font-semibold">Retenção final:</span>
            <Badge className="bg-emerald-600 text-white font-black text-xs">
              {finalRetention}%
            </Badge>
          </div>
        </div>

        {/* Gráfico de barras horizontais de retenção */}
        <div className="space-y-3 pt-1">
          {retentionCurve.map((point) => {
            const labelMap: Record<number, string> = {
              0: 'Início (0%)',
              25: 'Introdução (25%)',
              50: 'Meio do Artigo (50%)',
              75: 'Conclusão (75%)',
              100: 'Leitura Completa (100%)',
            }

            return (
              <div key={point.depth} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground">
                    {labelMap[point.depth] || `${point.depth}%`}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-[11px]">
                      {point.count} leitores
                    </span>
                    <span className="font-black text-violet-700 dark:text-violet-300 text-xs w-10 text-right">
                      {point.percentage}%
                    </span>
                  </div>
                </div>

                <div className="h-2.5 w-full bg-muted/60 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-violet-600 to-pink-500"
                    style={{ width: `${Math.min(100, Math.max(3, point.percentage))}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </Surface>

      {/* Horário de Pico e Score de Engajamento (1 col) */}
      <div className="space-y-4">
        {/* Horário de Pico */}
        <Surface className="p-5 rounded-2xl border-border/80 shadow-sm space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-black text-foreground">Horário de Pico</h4>
              <p className="text-[10px] text-muted-foreground">Maior volume de interações</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-200/60 dark:border-amber-800/60 space-y-1">
            <div className="text-xl font-black text-amber-800 dark:text-amber-300">
              {peakInteractionTime?.timeSlot || '14h - 16h'}
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              {peakInteractionTime?.description ||
                'Faixa com pico de visualizações e comentários neste post.'}
            </p>
          </div>
        </Surface>

        {/* Score de Engajamento */}
        <Surface className="p-5 rounded-2xl border-violet-200 dark:border-violet-800 bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-pink-500/5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-violet-600 text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <h4 className="text-sm font-black text-foreground">Score de Engajamento</h4>
            </div>
            <Badge className="bg-violet-600 text-white font-black text-xs">0 a 100</Badge>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-violet-700 dark:text-violet-300">
              {engagementScore}
            </span>
            <span className="text-xs font-bold text-muted-foreground">/ 100 pontos</span>
          </div>

          <p className="text-[11px] text-muted-foreground font-medium leading-relaxed">
            Calculado com base nas taxas de leitura completa, curtidas, comentários e
            compartilhamento nas redes sociais.
          </p>
        </Surface>
      </div>
    </div>
  )
}
export default CentralRetentionAndPeakSection
