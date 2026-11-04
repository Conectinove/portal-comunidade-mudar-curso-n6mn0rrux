import { useState, useEffect } from 'react'
import {
  Users,
  MessageSquare,
  Heart,
  Bookmark,
  Eye,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  TrendingUp,
  Award,
  Sparkles,
  Calendar,
  BarChart3,
  Percent,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import {
  getCommunityReportData,
  exportCommunityReportCsv,
  type CommunityAggregatedMetrics,
} from '@/services/communityReportService'

interface CommunityDashboardReportBlockProps {
  initialDays?: number
}

export function CommunityDashboardReportBlock({
  initialDays = 30,
}: CommunityDashboardReportBlockProps) {
  const [days, setDays] = useState<number>(initialDays)
  const [data, setData] = useState<CommunityAggregatedMetrics | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  const loadData = async (selectedDays: number) => {
    setLoading(true)
    try {
      const res = await getCommunityReportData(selectedDays)
      setData(res)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar dados do relatório de comunidade.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(days)
  }, [days])

  const handlePrint = () => {
    window.print()
  }

  const handleExportCsv = () => {
    if (!data) return
    try {
      exportCommunityReportCsv(data)
      toast.success('Relatório CSV de Comunidade exportado com sucesso!')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao exportar CSV.')
    }
  }

  return (
    <div className="rounded-2xl border border-violet-200/90 bg-card p-4 sm:p-5 shadow-xs dark:border-violet-900/60 space-y-4 print:border-none print:shadow-none">
      {/* Topo do Bloco: Título + Filtros 7/30/90d + Botões de Ação */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <Users className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-foreground tracking-tight">
                  Relatório Oficial da Comunidade
                </h3>
                <Badge variant="secondary" className="text-[10px] font-black rounded-lg">
                  Últimos {days} dias
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Métricas agregadas de postagens, membros ativos, engajamento e top autores da rede.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Seletor de Período 7d / 30d / 90d */}
          <div className="inline-flex p-1 rounded-xl bg-muted/60 border border-border/80 text-xs font-bold">
            {[
              { label: '7d', value: 7 },
              { label: '30d', value: 30 },
              { label: '90d', value: 90 },
            ].map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setDays(p.value)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  days === p.value
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => loadData(days)}
            disabled={loading}
            className="h-8 text-xs font-bold rounded-xl border-violet-200 dark:border-violet-800 gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={!data || loading}
            className="h-8 text-xs font-bold rounded-xl border-violet-200 dark:border-violet-800 gap-1.5"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Exportar CSV
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrint}
            disabled={!data || loading}
            className="h-8 text-xs font-bold rounded-xl border-violet-200 dark:border-violet-800 gap-1.5"
          >
            <Printer className="h-3.5 w-3.5 text-violet-600" />
            Imprimir
          </Button>
        </div>
      </div>

      {loading && !data && (
        <div className="py-12 text-center space-y-2 animate-pulse">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-violet-600" />
          <p className="text-xs font-semibold text-muted-foreground">
            Consolidando dados da comunidade...
          </p>
        </div>
      )}

      {data && (
        <div className="space-y-4">
          {/* Grid de KPIs principais */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            <div className="p-3 rounded-xl border border-violet-100 bg-violet-50/40 dark:border-violet-900/40 dark:bg-card">
              <span className="text-[10px] text-muted-foreground font-bold flex items-center gap-1">
                <MessageSquare className="h-3 w-3 text-violet-600" /> Posts
              </span>
              <p className="text-lg font-black text-foreground mt-0.5">{data.totalPosts}</p>
              <span className="text-[9px] text-muted-foreground">no período</span>
            </div>

            <div className="p-3 rounded-xl border border-emerald-100 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-card">
              <span className="text-[10px] text-muted-foreground font-bold flex items-center gap-1">
                <Users className="h-3 w-3 text-emerald-600" /> Novos Membros
              </span>
              <p className="text-lg font-black text-foreground mt-0.5">{data.newMembersCount}</p>
              <span className="text-[9px] text-emerald-600 font-bold">cadastrados</span>
            </div>

            <div className="p-3 rounded-xl border border-indigo-100 bg-indigo-50/40 dark:border-indigo-900/40 dark:bg-card">
              <span className="text-[10px] text-muted-foreground font-bold flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-indigo-600" /> Membros Ativos
              </span>
              <p className="text-lg font-black text-foreground mt-0.5">{data.activeMembersCount}</p>
              <span className="text-[9px] text-muted-foreground">interagiram</span>
            </div>

            <div className="p-3 rounded-xl border border-rose-100 bg-rose-50/40 dark:border-rose-900/40 dark:bg-card">
              <span className="text-[10px] text-muted-foreground font-bold flex items-center gap-1">
                <Heart className="h-3 w-3 text-rose-500" /> Curtidas
              </span>
              <p className="text-lg font-black text-foreground mt-0.5">{data.totalLikes}</p>
              <span className="text-[9px] text-muted-foreground">reações totais</span>
            </div>

            <div className="p-3 rounded-xl border border-amber-100 bg-amber-50/40 dark:border-amber-900/40 dark:bg-card">
              <span className="text-[10px] text-muted-foreground font-bold flex items-center gap-1">
                <Bookmark className="h-3 w-3 text-amber-500" /> Salvos
              </span>
              <p className="text-lg font-black text-foreground mt-0.5">{data.totalSaved}</p>
              <span className="text-[9px] text-muted-foreground">em coleções</span>
            </div>

            <div className="p-3 rounded-xl border border-fuchsia-100 bg-fuchsia-50/40 dark:border-fuchsia-900/40 dark:bg-card">
              <span className="text-[10px] text-muted-foreground font-bold flex items-center gap-1">
                <Eye className="h-3 w-3 text-fuchsia-500" /> Visualizações
              </span>
              <p className="text-lg font-black text-foreground mt-0.5">
                {data.totalViews.toLocaleString('pt-BR')}
              </p>
              <span className="text-[9px] text-muted-foreground">alcance estimado</span>
            </div>

            <div className="p-3 rounded-xl border border-teal-200 bg-teal-50/60 dark:border-teal-900/50 dark:bg-card col-span-2 sm:col-span-1">
              <span className="text-[10px] text-teal-800 dark:text-teal-300 font-bold flex items-center gap-1">
                <Percent className="h-3 w-3 text-teal-600" /> Taxa Engajamento
              </span>
              <p className="text-lg font-black text-teal-700 dark:text-teal-400 mt-0.5">
                {data.engagementRate}%
              </p>
              <span className="text-[9px] text-muted-foreground">(likes+coment.)/views</span>
            </div>
          </div>

          {/* Gráfico de Evolução Diária */}
          <div className="rounded-xl border border-border/80 bg-background/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <div className="flex items-center gap-1.5">
                <BarChart3 className="h-4 w-4 text-violet-600" />
                <h4 className="text-xs font-black text-foreground">
                  Evolução Diária da Comunidade (Posts, Curtidas e Comentários)
                </h4>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-bold">
                <span className="flex items-center gap-1 text-violet-600">
                  <span className="w-2 h-2 rounded-full bg-violet-600 inline-block" /> Posts
                </span>
                <span className="flex items-center gap-1 text-rose-500">
                  <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> Curtidas
                </span>
                <span className="flex items-center gap-1 text-indigo-500">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" /> Comentários
                </span>
              </div>
            </div>

            {/* Barras/Colunas de evolução diária */}
            <div className="pt-2">
              {data.dailyEvolution.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">
                  Sem dados diários no período.
                </p>
              ) : (
                (() => {
                  const maxVal = Math.max(
                    1,
                    ...data.dailyEvolution.map((d) => Math.max(d.posts, d.likes, d.comments)),
                  )
                  return (
                    <div className="flex items-end gap-1.5 sm:gap-2 h-36 overflow-x-auto pb-1 pt-4 px-1">
                      {data.dailyEvolution.map((day) => {
                        const postsH = Math.max(4, Math.round((day.posts / maxVal) * 100))
                        const likesH = Math.max(4, Math.round((day.likes / maxVal) * 100))
                        const commentsH = Math.max(4, Math.round((day.comments / maxVal) * 100))

                        return (
                          <div
                            key={day.date}
                            className="flex-1 min-w-[28px] max-w-[48px] flex flex-col items-center gap-1 group relative"
                          >
                            {/* Tooltip hover */}
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none absolute -top-12 z-20 bg-popover text-popover-foreground border shadow-md text-[10px] rounded px-1.5 py-0.5 whitespace-nowrap">
                              <p className="font-bold">{day.label}</p>
                              <p>
                                {day.posts}p | {day.likes}c | {day.comments}cm
                              </p>
                            </div>

                            {/* Barrinhas lado a lado */}
                            <div className="w-full flex items-end justify-center gap-0.5 h-24 bg-muted/20 rounded-md p-0.5">
                              <div
                                style={{ height: `${day.posts > 0 ? postsH : 3}%` }}
                                className="w-1.5 sm:w-2 bg-violet-600 rounded-t transition-all"
                                title={`Posts: ${day.posts}`}
                              />
                              <div
                                style={{ height: `${day.likes > 0 ? likesH : 3}%` }}
                                className="w-1.5 sm:w-2 bg-rose-500 rounded-t transition-all"
                                title={`Curtidas: ${day.likes}`}
                              />
                              <div
                                style={{ height: `${day.comments > 0 ? commentsH : 3}%` }}
                                className="w-1.5 sm:w-2 bg-indigo-500 rounded-t transition-all"
                                title={`Comentários: ${day.comments}`}
                              />
                            </div>

                            <span className="text-[9px] font-bold text-muted-foreground truncate w-full text-center">
                              {day.label}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )
                })()
              )}
            </div>
          </div>

          {/* Duas Colunas: Top Posts e Top Autores */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top Posts */}
            <div className="rounded-xl border border-border/80 bg-background/60 p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  <h4 className="text-xs font-black text-foreground">
                    Top Posts com Mais Engajamento
                  </h4>
                </div>
                <span className="text-[10px] text-muted-foreground">Curtidas & Comentários</span>
              </div>

              <div className="space-y-2">
                {data.topPosts.map((post, idx) => (
                  <div
                    key={post.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg border border-border/60 bg-card hover:border-violet-300 transition-all text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-black text-muted-foreground w-4 shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate max-w-xs">{post.title}</p>
                        <p className="text-[10px] text-muted-foreground">por {post.authorName}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 text-[11px] font-bold">
                      <span className="flex items-center gap-0.5 text-rose-600">
                        <Heart className="h-3 w-3" /> {post.likes}
                      </span>
                      <span className="flex items-center gap-0.5 text-violet-600">
                        <MessageSquare className="h-3 w-3" /> {post.comments}
                      </span>
                    </div>
                  </div>
                ))}
                {data.topPosts.length === 0 && (
                  <p className="text-center py-4 text-xs text-muted-foreground">
                    Nenhum post registrado nos últimos {days} dias.
                  </p>
                )}
              </div>
            </div>

            {/* Top Autores & Comunidades */}
            <div className="rounded-xl border border-border/80 bg-background/60 p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <div className="flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-amber-500" />
                  <h4 className="text-xs font-black text-foreground">
                    Top Autores & Comunidades Ativas
                  </h4>
                </div>
                <span className="text-[10px] text-muted-foreground">Produção e Alcance</span>
              </div>

              <div className="space-y-2">
                {data.topAuthors.map((author, idx) => (
                  <div
                    key={author.userId}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg border border-border/60 bg-card hover:border-amber-300 transition-all text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-black text-amber-600 w-4 shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate">{author.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {author.totalViews.toLocaleString('pt-BR')} views geradas
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="secondary" className="text-[10px] font-black">
                        {author.postsCount} posts
                      </Badge>
                      <span className="text-[11px] font-bold text-rose-600 flex items-center gap-0.5">
                        <Heart className="h-2.5 w-2.5" /> {author.totalLikes}
                      </span>
                    </div>
                  </div>
                ))}

                {data.topAuthors.length === 0 && (
                  <p className="text-center py-4 text-xs text-muted-foreground">
                    Nenhum autor ativo nos últimos {days} dias.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
