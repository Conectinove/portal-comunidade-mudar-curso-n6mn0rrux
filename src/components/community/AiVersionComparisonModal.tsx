import React from 'react'
import { ArrowLeftRight, Check, X, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import type { AiSummaryVersion } from './DashboardAdvancedAiCard'

import { ThumbsUp, ThumbsDown } from 'lucide-react'

interface AiVersionComparisonModalProps {
  isOpen: boolean
  onClose: () => void
  versionA: AiSummaryVersion | null
  versionB: AiSummaryVersion | null
  onRestore: (version: AiSummaryVersion) => void
  onFeedback?: (versionId: string, feedback: 'useful' | 'not_useful') => void
}

export const AiVersionComparisonModal: React.FC<AiVersionComparisonModalProps> = ({
  isOpen,
  onClose,
  versionA,
  versionB,
  onRestore,
  onFeedback,
}) => {
  if (!versionA || !versionB) return null

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-bold"
            >
              <ArrowLeftRight className="mr-1 h-3.5 w-3.5" />
              Comparador Lado a Lado
            </Badge>
          </div>
          <DialogTitle className="text-base sm:text-lg font-black text-foreground mt-1">
            Comparação de Versões do Resumo de IA
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Compare o diagnóstico executivo, tendências e recomendações entre duas versões geradas
            no histórico.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-3">
          {/* Coluna Versão A */}
          <div className="p-4 rounded-2xl border border-violet-200 bg-violet-50/20 dark:bg-violet-950/10 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div>
                <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                  Versão A{' '}
                  {versionA.feedback === 'useful'
                    ? '👍'
                    : versionA.feedback === 'not_useful'
                      ? '👎'
                      : ''}
                </span>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(versionA.timestamp).toLocaleDateString('pt-BR')} às{' '}
                  {versionA.formattedTime} ({versionA.periodLabel})
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {onFeedback && (
                  <div className="flex items-center border rounded-lg p-0.5 bg-background">
                    <button
                      type="button"
                      onClick={() => onFeedback(versionA.id, 'useful')}
                      className={`p-1 rounded text-xs transition ${
                        versionA.feedback === 'useful'
                          ? 'bg-emerald-100 text-emerald-700 font-bold dark:bg-emerald-950 dark:text-emerald-300'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                      title="Útil"
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onFeedback(versionA.id, 'not_useful')}
                      className={`p-1 rounded text-xs transition ${
                        versionA.feedback === 'not_useful'
                          ? 'bg-rose-100 text-rose-700 font-bold dark:bg-rose-950 dark:text-rose-300'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                      title="Não útil"
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] rounded-lg border-violet-300"
                  onClick={() => {
                    onRestore(versionA)
                    onClose()
                  }}
                >
                  Ativar
                </Button>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-violet-600">
                Visão Geral
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {versionA.sections.visaoGeral || versionA.fullText.slice(0, 200)}
              </p>

              <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-sky-600 pt-1">
                Tendências
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {versionA.sections.tendencias || 'Não detalhado'}
              </p>

              <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-emerald-600 pt-1">
                Canais
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {versionA.sections.canais || 'Não detalhado'}
              </p>

              {versionA.sections.recomendacoes?.length > 0 && (
                <div className="pt-1">
                  <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-amber-600 mb-1">
                    Recomendações
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    {versionA.sections.recomendacoes.slice(0, 3).map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Coluna Versão B */}
          <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div>
                <span className="text-xs font-bold text-foreground">
                  Versão B{' '}
                  {versionB.feedback === 'useful'
                    ? '👍'
                    : versionB.feedback === 'not_useful'
                      ? '👎'
                      : ''}
                </span>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(versionB.timestamp).toLocaleDateString('pt-BR')} às{' '}
                  {versionB.formattedTime} ({versionB.periodLabel})
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {onFeedback && (
                  <div className="flex items-center border rounded-lg p-0.5 bg-background">
                    <button
                      type="button"
                      onClick={() => onFeedback(versionB.id, 'useful')}
                      className={`p-1 rounded text-xs transition ${
                        versionB.feedback === 'useful'
                          ? 'bg-emerald-100 text-emerald-700 font-bold dark:bg-emerald-950 dark:text-emerald-300'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                      title="Útil"
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onFeedback(versionB.id, 'not_useful')}
                      className={`p-1 rounded text-xs transition ${
                        versionB.feedback === 'not_useful'
                          ? 'bg-rose-100 text-rose-700 font-bold dark:bg-rose-950 dark:text-rose-300'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                      title="Não útil"
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] rounded-lg"
                  onClick={() => {
                    onRestore(versionB)
                    onClose()
                  }}
                >
                  Ativar
                </Button>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-violet-600">
                Visão Geral
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {versionB.sections.visaoGeral || versionB.fullText.slice(0, 200)}
              </p>

              <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-sky-600 pt-1">
                Tendências
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {versionB.sections.tendencias || 'Não detalhado'}
              </p>

              <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-emerald-600 pt-1">
                Canais
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {versionB.sections.canais || 'Não detalhado'}
              </p>

              {versionB.sections.recomendacoes?.length > 0 && (
                <div className="pt-1">
                  <div className="font-bold text-foreground text-[11px] uppercase tracking-wider text-amber-600 mb-1">
                    Recomendações
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    {versionB.sections.recomendacoes.slice(0, 3).map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
export default AiVersionComparisonModal
