import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Users,
  Repeat,
  Activity,
  Clock,
  Zap,
  TrendingUp,
  TrendingDown,
  Download,
  Calendar,
  Sparkles,
  Award,
  Flame,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import {
  fetchAdvancedEngagementMetrics,
  exportEngagementReportCsv,
  type AdvancedEngagementStats,
} from '@/services/advancedEngagementService'
import { toast } from 'sonner'

interface AdvancedEngagementSectionProps {
  stats: AdvancedEngagementStats | null
  loading?: boolean
  periodLabel?: string
  daysCount?: number
}

export function AdvancedEngagementSection({
  stats: initialStats,
  loading: initialLoading = false,
  periodLabel = 'Últimos 30 dias',
  daysCount = 30,
}: AdvancedEngagementSectionProps) {
  const [selectedDays, setSelectedDays] = useState<number>(daysCount)
  const [stats, setStats] = useState<AdvancedEngagementStats | null>(initialStats)
  const [loading, setLoading] = useState(initialLoading)
  const [isExpanded, setIsExpanded] = useState(false)

  // Atualiza quando mudar props ou filtro de dias interno
  useEffect(() => {
    let mounted = true
    async function loadStats() {
      setLoading(true)
      try {
        const data = await fetchAdvancedEngagementMetrics(selectedDays)
        if (mounted) setStats(data)
      } catch (err) {
        console.warn('Erro ao atualizar métricas de engajamento:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    // Se o selectedDays for igual ao daysCount original e initialStats já tiver dados enriquecidos
    if (selectedDays === daysCount && initialStats?.dailyEvolution) {
      setStats(initialStats)
      setLoading(false)
    } else {
      void loadStats()
    }

    return () => {
      mounted = false
    }
  }, [selectedDays, daysCount, initialStats])

  const handleExportCsv = () => {
    if (!stats) return
    try {
      exportEngagementReportCsv(stats, `${selectedDays} dias`)
      toast.success('Relatório CSV de engajamento exportado com sucesso!')
    } catch {
      toast.error('Erro ao exportar arquivo CSV.')
    }
  }

  if (loading && !stats) {
    return (
      <Card className="border-border/60 bg-card">
        <CardContent className="py-8 text-center text-xs text-muted-foreground animate-pulse">
          Calculando relatório completo de engajamento, heatmap e evolução diária...
        </CardContent>
      </Card>
    )
  }

  if (!stats) return null

  const comp = stats.comparison

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 shadow-sm overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-black text-foreground">
                  Relatório Detalhado de Engajamento
                </CardTitle>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-primary/5 text-primary border-primary/20 font-bold"
                >
                  Dados Reais da Base
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Retenção, frequência, cadência de retorno, evolução diária e horários nobres de
                publicação
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Seletor de Período 7d / 30d / 90d */}
            <div className="flex items-center p-0.5 rounded-lg border bg-background/80 text-[11px] font-bold">
              {[
                { label: '7D', value: 7 },
                { label: '30D', value: 30 },
                { label: '90D', value: 90 },
              ].map((btn) => (
                <button
                  key={btn.value}
                  type="button"
                  onClick={() => setSelectedDays(btn.value)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    selectedDays === btn.value
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="h-8 text-xs font-bold rounded-xl gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded((p) => !p)}
              className="h-8 text-xs font-bold rounded-xl gap-1"
            >
              {isExpanded ? (
                <>
                  Menos <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Detalhar <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* 4 Cards de Métricas Principais com Comparação Período Anterior */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Taxa de Retenção */}
          <div className="p-3.5 rounded-xl border border-border/60 bg-muted/20 space-y-1 relative">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span className="font-semibold">Taxa de Retenção</span>
              <Users className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="flex items-baseline justify-between">
              <div className="text-2xl font-black text-foreground">
                {stats.retentionRatePercent}%
              </div>
              {comp && (
                <span
                  className={`text-[11px] font-bold flex items-center gap-0.5 ${
                    comp.retentionChangePercent >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {comp.retentionChangePercent >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {comp.retentionChangePercent > 0
                    ? `+${comp.retentionChangePercent}%`
                    : `${comp.retentionChangePercent}%`}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {stats.activeMembersInPeriod} de {stats.totalMembers} membros ativos
            </p>
          </div>

          {/* 2. Frequência de Participação */}
          <div className="p-3.5 rounded-xl border border-border/60 bg-muted/20 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span className="font-semibold">Frequência de Posts</span>
              <Activity className="w-4 h-4 text-sky-500" />
            </div>
            <div className="flex items-baseline justify-between">
              <div className="text-2xl font-black text-foreground">
                {stats.participationFrequency}{' '}
                <span className="text-xs font-normal text-muted-foreground">posts/membro</span>
              </div>
              {comp && (
                <span
                  className={`text-[11px] font-bold flex items-center gap-0.5 ${
                    comp.postsChangePercent >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {comp.postsChangePercent >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {comp.postsChangePercent > 0
                    ? `+${comp.postsChangePercent}%`
                    : `${comp.postsChangePercent}%`}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {stats.totalPostsInPeriod} publicações no período ({selectedDays} dias)
            </p>
          </div>

          {/* 3. Taxa de Retorno */}
          <div className="p-3.5 rounded-xl border border-border/60 bg-muted/20 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span className="font-semibold">Taxa de Retorno</span>
              <Repeat className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-foreground">{stats.returnRatePercent}%</div>
            <p className="text-[11px] text-muted-foreground">
              Membros que postaram em múltiplos dias distintos
            </p>
          </div>

          {/* 4. Cadência entre Posts */}
          <div className="p-3.5 rounded-xl border border-border/60 bg-muted/20 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span className="font-semibold">Cadência entre Posts</span>
              <Clock className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl font-black text-foreground">
              {stats.avgHoursBetweenPosts > 0 ? (
                <>
                  {stats.avgHoursBetweenPosts >= 24
                    ? `${(stats.avgHoursBetweenPosts / 24).toFixed(1)} dias`
                    : `${stats.avgHoursBetweenPosts}h`}
                </>
              ) : (
                <span className="text-sm font-normal text-muted-foreground">Intervalo único</span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Tempo médio decorrido entre postagens do mesmo membro
            </p>
          </div>
        </div>

        {/* SEÇÃO EXPANSÍVEL: Evolução Diária + Heatmap + Top Membros + Top Posts */}
        {(isExpanded || selectedDays <= 30) && (
          <div className="space-y-4 pt-2 border-t border-border/40">
            {/* Gráfico Visual de Evolução Diária */}
            {stats.dailyEvolution && stats.dailyEvolution.length > 0 && (
              <div className="p-4 rounded-xl border border-border/60 bg-background/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    <h4 className="text-xs font-black text-foreground">
                      Evolução Diária de Publicações & Engajamento
                    </h4>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    Últimos {selectedDays} dias
                  </span>
                </div>

                <div className="h-28 flex items-end gap-1.5 pt-4 overflow-x-auto pb-1">
                  {(() => {
                    const maxP = Math.max(1, ...stats.dailyEvolution.map((d) => d.posts))
                    return stats.dailyEvolution.map((d, i) => {
                      const heightPct = Math.max(12, Math.round((d.posts / maxP) * 100))
                      return (
                        <div
                          key={i}
                          className="flex-1 min-w-[20px] flex flex-col items-center gap-1 group relative"
                        >
                          {/* Tooltip flutuante */}
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-popover text-popover-foreground border text-[10px] px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap z-10 pointer-events-none">
                            {d.dayLabel}: {d.posts} posts, {d.likes} curtidas
                          </div>
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full rounded-t-sm transition-all ${
                              d.posts > 0
                                ? 'bg-gradient-to-t from-primary/80 to-primary hover:from-primary hover:to-primary/90'
                                : 'bg-muted/40'
                            }`}
                          />
                          <span className="text-[9px] text-muted-foreground truncate w-full text-center">
                            {i % Math.ceil(stats.dailyEvolution!.length / 10) === 0
                              ? d.dayLabel
                              : ''}
                          </span>
                        </div>
                      )
                    })
                  })()}
                </div>
              </div>
            )}

            {/* Heatmap de Melhores Dias e Horários */}
            {stats.heatmap && stats.heatmap.length > 0 && (
              <div className="p-4 rounded-xl border border-border/60 bg-background/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-amber-500" />
                    <h4 className="text-xs font-black text-foreground">
                      Heatmap: Melhores Dias & Horários para Postar
                    </h4>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    Concentração de atividade dos membros
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 pt-1">
                  {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((dayName, dayIdx) => (
                    <div key={dayName} className="space-y-1">
                      <div className="text-center text-[10px] font-bold text-muted-foreground pb-0.5">
                        {dayName}
                      </div>
                      {[0, 1, 2, 3].map((hIdx) => {
                        const slot = stats.heatmap!.find(
                          (h) => h.dayOfWeek === dayIdx && h.hourIndex === hIdx,
                        )
                        const score = slot?.score || 0
                        const count = slot?.count || 0
                        const labels = ['00h-06h', '06h-12h', '12h-18h', '18h-24h']
                        return (
                          <div
                            key={hIdx}
                            title={`${dayName} (${labels[hIdx]}): ${count} publicações`}
                            className={`h-7 rounded-md flex items-center justify-center text-[10px] font-bold transition-colors ${
                              score >= 70
                                ? 'bg-amber-500 text-white shadow-xs'
                                : score >= 40
                                  ? 'bg-amber-400/70 text-slate-900'
                                  : score >= 15
                                    ? 'bg-amber-200/50 text-slate-700 dark:bg-amber-950/40 dark:text-amber-200'
                                    : 'bg-muted/30 text-muted-foreground/60'
                            }`}
                          >
                            {count > 0 ? count : '-'}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1">
                  <span>
                    Horários: Manhã (06-12h), Tarde (12-18h), Noite (18-24h), Madrugada (00-06h)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-xs bg-muted/40" /> Baixa
                    <span className="h-2 w-2 rounded-xs bg-amber-300" /> Média
                    <span className="h-2 w-2 rounded-xs bg-amber-500" /> Alta
                  </div>
                </div>
              </div>
            )}

            {/* Grid 2 Colunas: Top Membros Engajados + Top Posts com Maior Repercussão */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {/* TOP MEMBROS */}
              <div className="p-3.5 rounded-xl border border-border/60 bg-background/50 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                    <Award className="h-4 w-4 text-violet-500" />
                    <span>Top Membros Ativos</span>
                  </div>
                  <Badge variant="outline" className="text-[9px]">
                    Frequência & Retorno
                  </Badge>
                </div>

                {stats.topMembers && stats.topMembers.length > 0 ? (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {stats.topMembers.slice(0, 5).map((m, idx) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between p-2 rounded-lg border border-border/50 bg-card text-xs hover:border-violet-300 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="h-5 w-5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-[10px] font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-foreground truncate text-xs">{m.name}</p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {m.postsCount} posts em {m.distinctDays} dias distintos
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                            {m.totalLikes} likes
                          </span>
                          <p className="text-[10px] text-muted-foreground">
                            {m.frequency} posts/dia
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Nenhum membro ativo registrado no período.
                  </p>
                )}
              </div>

              {/* TOP POSTS */}
              <div className="p-3.5 rounded-xl border border-border/60 bg-background/50 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                    <Sparkles className="h-4 w-4 text-pink-500" />
                    <span>Top Posts Mais Engajados</span>
                  </div>
                  <Badge variant="outline" className="text-[9px]">
                    Curtidas & Interações
                  </Badge>
                </div>

                {stats.topPosts && stats.topPosts.length > 0 ? (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {stats.topPosts.slice(0, 5).map((p, idx) => (
                      <div
                        key={p.id}
                        className="p-2 rounded-lg border border-border/50 bg-card text-xs hover:border-pink-300 transition-colors space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-foreground line-clamp-1 text-xs">
                            {idx + 1}. {p.title}
                          </p>
                          <span className="text-[10px] font-black text-pink-600 dark:text-pink-400 shrink-0">
                            {p.likes} likes
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>Por {p.authorName}</span>
                          <span>
                            {p.views > 0 ? `${p.views} views` : ''}{' '}
                            {p.comments > 0 ? `• ${p.comments} com.` : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Nenhuma postagem encontrada para o período selecionado.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
