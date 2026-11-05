import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  Calendar,
  Eye,
  Heart,
  MessageSquare,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import pb from '@/lib/pocketbase/client'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { CustomDashboardReportsSection } from './CustomDashboardReportsSection'
import { DashboardAdvancedAiCard } from './DashboardAdvancedAiCard'
import { CommunityDashboardReportBlock } from './CommunityDashboardReportBlock'
import { SalesReportDashboardBlock } from './SalesReportDashboardBlock'
import { AdvancedEngagementSection } from './AdvancedEngagementSection'
import { VisualSalesFunnelBlock } from './VisualSalesFunnelBlock'
import { FeedGoogleAnalyticsSection } from './FeedGoogleAnalyticsSection'
import { DashboardCustomizerModal } from './DashboardCustomizerModal'
import {
  getDashboardLayout,
  DEFAULT_DASHBOARD_BLOCKS,
  type DashboardBlockConfig,
} from '@/services/dashboardCustomizationService'
import {
  fetchAdvancedEngagementMetrics,
  type AdvancedEngagementStats,
} from '@/services/advancedEngagementService'
import { FeedDateFilter, type DateFilterValue } from './FeedDateFilter'
import { FeedGoogleAdsSection } from './FeedGoogleAdsSection'
import { FeedTikTokAdsSection } from './FeedTikTokAdsSection'
import { FeedLinkedInAdsSection } from './FeedLinkedInAdsSection'
import { FeedUnifiedAdsComparison } from './FeedUnifiedAdsComparison'
import { ConsolidatedMarketingReportSection } from './ConsolidatedMarketingReportSection'
import { AudienceSegmentationBlock } from './AudienceSegmentationBlock'
import type { SegmentItem } from '@/services/audienceSegmentationService'
import {
  FeedMetricFilterSelector,
  DEFAULT_VISIBLE_METRICS,
  type FeedMetricKey,
} from './FeedMetricFilterSelector'
import {
  getGoogleAdsFunnelData,
  type GoogleAdsFunnelSummary,
} from '@/services/googleAdsFunnelService'
import type { PostRecord, UserRecord } from '@/types/community'

export interface DailyStat {
  date: string // YYYY-MM-DD
  label: string // DD/MM
  posts: number
  views: number
  likes: number
  comments: number
}

export interface AuthorStat {
  userId: string
  name: string
  avatar?: string
  postsCount: number
  totalLikes: number
  totalViews: number
}

const METRICS_STORAGE_KEY = 'mudarcurso_feed_visible_metrics_v1'

export function FeedAnalyticsDashboard() {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isAdminMaster = perms.isAdminMaster

  const [advancedEngagementStats, setAdvancedEngagementStats] =
    useState<AdvancedEngagementStats | null>(null)
  const [loadingEngagement, setLoadingEngagement] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedAudienceSegment, setSelectedAudienceSegment] = useState<SegmentItem | null>(null)
  const [dateFilter, setDateFilter] = useState<DateFilterValue>(() => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    d.setHours(0, 0, 0, 0)
    return {
      type: '30d',
      daysCount: 30,
      startDate: d.toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      label: 'Últimos 30 dias',
    }
  })

  // Filtros de Métricas Visíveis no Dashboard (chips/toggles persistidos em localStorage)
  const [visibleMetrics, setVisibleMetrics] = useState<FeedMetricKey[]>(() => {
    try {
      const stored = localStorage.getItem(METRICS_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {
      // Ignora erro de JSON
    }
    return DEFAULT_VISIBLE_METRICS
  })

  const handleUpdateVisibleMetrics = (newMetrics: FeedMetricKey[]) => {
    setVisibleMetrics(newMetrics)
    try {
      localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(newMetrics))
    } catch {
      // localStorage indisponível
    }
  }

  const handleResetVisibleMetrics = () => {
    setVisibleMetrics(DEFAULT_VISIBLE_METRICS)
    try {
      localStorage.removeItem(METRICS_STORAGE_KEY)
    } catch {
      // localStorage indisponível
    }
  }

  const [chartMetric, setChartMetric] = useState<'posts' | 'views' | 'engagement'>('views')

  const [rawPosts, setRawPosts] = useState<PostRecord[]>([])
  const [globalCounters, setGlobalCounters] = useState({
    totalLikes: 0,
    totalComments: 0,
    totalSaved: 0,
    postsTotalItems: 0,
  })

  const [googleAdsSummary, setGoogleAdsSummary] = useState<GoogleAdsFunnelSummary | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  // Layout customizável dos blocos do dashboard
  const [dashboardBlocks, setDashboardBlocks] =
    useState<DashboardBlockConfig[]>(DEFAULT_DASHBOARD_BLOCKS)
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false)

  // Carrega layout personalizado do usuário / app_settings / localStorage
  useEffect(() => {
    let isMounted = true
    getDashboardLayout(user?.id)
      .then((layout) => {
        if (isMounted && layout && layout.length > 0) {
          setDashboardBlocks(layout)
        }
      })
      .catch(() => {
        // mantém DEFAULT_DASHBOARD_BLOCKS
      })
    return () => {
      isMounted = false
    }
  }, [user?.id])

  const loadFeedAnalytics = useCallback(async () => {
    try {
      // 1. Carregar posts publicados mais recentes (até 250 registros para agregação real)
      const postsResult = await pb.collection('posts').getList(1, 250, {
        filter: 'hidden=false',
        sort: '-created',
        expand: 'author,community',
        requestKey: null,
      })

      const posts = (postsResult.items || []) as unknown as PostRecord[]

      // 2. Contagens totais de interações nas coleções de apoio
      const [likesPage, commentsPage, savedPage] = await Promise.all([
        pb
          .collection('post_likes')
          .getList(1, 1, { requestKey: null })
          .catch(() => ({ totalItems: 0 })),
        pb
          .collection('comments')
          .getList(1, 1, { requestKey: null })
          .catch(() => ({ totalItems: 0 })),
        pb
          .collection('saved_posts')
          .getList(1, 1, { requestKey: null })
          .catch(async () => {
            return pb
              .collection('user_post_states')
              .getList(1, 1, { filter: 'saved=true', requestKey: null })
              .catch(() => ({ totalItems: 0 }))
          }),
      ])

      // Fallback para likes caso post_likes tenha menos que a soma dos contadores de posts
      const sumLikesFromPosts = posts.reduce((acc, p) => acc + (Number(p.likes_count) || 0), 0)
      const totalLikes = Math.max(likesPage.totalItems || 0, sumLikesFromPosts)

      // Fallback para comentários caso a coleção contenha menos que o somatório
      const sumCommentsFromPosts = posts.reduce(
        (acc, p) => acc + (Number(p.comments_count) || 0),
        0,
      )
      const totalComments = Math.max(commentsPage.totalItems || 0, sumCommentsFromPosts)

      // Total de salvamentos
      const totalSaved = Math.max(
        savedPage.totalItems || 0,
        posts.reduce((acc, p) => acc + (Number(p.shares_count) || 0), 0),
      )

      setRawPosts(posts)
      setGlobalCounters({
        totalLikes,
        totalComments,
        totalSaved,
        postsTotalItems: postsResult.totalItems || posts.length,
      })

      // Carregar resumo Google Ads para o período selecionado
      try {
        const adsData = await getGoogleAdsFunnelData(dateFilter.daysCount)
        setGoogleAdsSummary(adsData)
      } catch (adsErr) {
        console.warn('Erro ao carregar Google Ads para o período:', adsErr)
      }

      setLastUpdated(new Date())
    } catch (err) {
      console.warn('Erro ao carregar métricas analíticas do Feed:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [dateFilter.daysCount])

  // Carregar métricas avançadas de engajamento para admin_master
  useEffect(() => {
    if (!isAdminMaster) return
    let isCancelled = false
    setLoadingEngagement(true)
    fetchAdvancedEngagementMetrics(dateFilter.daysCount || 30)
      .then((res) => {
        if (!isCancelled) setAdvancedEngagementStats(res)
      })
      .catch((err) => {
        console.warn('Erro ao carregar métricas de engajamento avançado:', err)
      })
      .finally(() => {
        if (!isCancelled) setLoadingEngagement(false)
      })
    return () => {
      isCancelled = true
    }
  }, [isAdminMaster, dateFilter.daysCount])

  useEffect(() => {
    void loadFeedAnalytics()
  }, [loadFeedAnalytics])

  // Recalcular métricas de acordo com o filtro de data (dateFilter)
  const filteredMetricsData = useMemo(() => {
    const startMs = dateFilter.startDate
      ? new Date(`${dateFilter.startDate}T00:00:00`).getTime()
      : Date.now() - dateFilter.daysCount * 86400000
    const endMs = dateFilter.endDate
      ? new Date(`${dateFilter.endDate}T23:59:59`).getTime()
      : Date.now()

    // Posts filtrados dentro do período
    const postsInPeriod = rawPosts.filter((p) => {
      const pTime = new Date(p.created).getTime()
      return pTime >= startMs && pTime <= endMs
    })

    const viewsInPeriod = postsInPeriod.reduce((acc, p) => acc + (Number(p.views_count) || 0), 0)
    const likesInPeriod = postsInPeriod.reduce((acc, p) => acc + (Number(p.likes_count) || 0), 0)
    const commentsInPeriod = postsInPeriod.reduce(
      (acc, p) => acc + (Number(p.comments_count) || 0),
      0,
    )
    const savedInPeriod = postsInPeriod.reduce((acc, p) => acc + (Number(p.shares_count) || 0), 0)

    // Taxa de engajamento no período
    const engagementRate =
      viewsInPeriod > 0
        ? ((likesInPeriod + commentsInPeriod) / viewsInPeriod) * 100
        : postsInPeriod.length > 0
          ? ((likesInPeriod + commentsInPeriod) / postsInPeriod.length) * 10
          : 0

    // Top 5 posts no período
    const topPostsList = [...(postsInPeriod.length > 0 ? postsInPeriod : rawPosts)]
      .sort((a, b) => (Number(b.views_count) || 0) - (Number(a.views_count) || 0))
      .slice(0, 5)

    // Autores no período (Top 10 completo para alimentar relatórios e cards)
    const authorMap = new Map<string, AuthorStat>()
    const postsForAuthors = postsInPeriod.length > 0 ? postsInPeriod : rawPosts
    postsForAuthors.forEach((post) => {
      const authorObj = post.expand?.author as UserRecord | undefined
      const authorId = post.author || authorObj?.id || 'desconhecido'
      const authorName =
        authorObj?.name ||
        (authorObj as any)?.username ||
        (authorId === 'desconhecido' ? 'Autor Anônimo' : `Usuário #${authorId.slice(0, 5)}`)

      const currentAuthor = authorMap.get(authorId) || {
        userId: authorId,
        name: authorName,
        avatar: authorObj?.avatar,
        postsCount: 0,
        totalLikes: 0,
        totalViews: 0,
      }
      currentAuthor.postsCount += 1
      currentAuthor.totalLikes += Number(post.likes_count) || 0
      currentAuthor.totalViews += Number(post.views_count) || 0
      authorMap.set(authorId, currentAuthor)
    })

    const topAuthorsList = Array.from(authorMap.values())
      .sort((a, b) => b.postsCount - a.postsCount || b.totalLikes - a.totalLikes)
      .slice(0, 10)

    // Gráfico de evolução ajustado ao período (máximo de 14 barras distribuídas ou diárias)
    const displayDays = Math.min(dateFilter.daysCount, 14)
    const timeline: DailyStat[] = []
    const stepMs = (endMs - startMs) / displayDays

    for (let i = 0; i < displayDays; i++) {
      const bucketStart = startMs + i * stepMs
      const bucketEnd = bucketStart + stepMs
      const bucketDate = new Date(bucketStart)
      const label = `${String(bucketDate.getDate()).padStart(2, '0')}/${String(
        bucketDate.getMonth() + 1,
      ).padStart(2, '0')}`

      const bucketPosts = rawPosts.filter((p) => {
        const pt = new Date(p.created).getTime()
        return pt >= bucketStart && pt < bucketEnd
      })

      timeline.push({
        date: bucketDate.toISOString().split('T')[0],
        label,
        posts: bucketPosts.length,
        views: bucketPosts.reduce((acc, p) => acc + (Number(p.views_count) || 0), 0),
        likes: bucketPosts.reduce((acc, p) => acc + (Number(p.likes_count) || 0), 0),
        comments: bucketPosts.reduce((acc, p) => acc + (Number(p.comments_count) || 0), 0),
      })
    }

    return {
      metrics: {
        totalPosts: postsInPeriod.length || globalCounters.postsTotalItems,
        postsLastPeriod: postsInPeriod.length,
        totalLikes: likesInPeriod || globalCounters.totalLikes,
        totalComments: commentsInPeriod || globalCounters.totalComments,
        totalSaved: savedInPeriod || globalCounters.totalSaved,
        totalViews: viewsInPeriod,
        engagementRate: Number(engagementRate.toFixed(1)),
      },
      topPosts: topPostsList,
      topAuthors: topAuthorsList,
      dailyTimeline: timeline,
    }
  }, [rawPosts, globalCounters, dateFilter])

  const handleRefresh = () => {
    setRefreshing(true)
    void loadFeedAnalytics()
  }

  // Se a métrica ativa do gráfico for escondida pelo filtro de métricas, fazer fallback
  useEffect(() => {
    if (chartMetric === 'views' && !visibleMetrics.includes('views')) {
      if (visibleMetrics.includes('posts')) setChartMetric('posts')
      else if (
        visibleMetrics.includes('likes') ||
        visibleMetrics.includes('comments') ||
        visibleMetrics.includes('engagement')
      ) {
        setChartMetric('engagement')
      }
    } else if (chartMetric === 'posts' && !visibleMetrics.includes('posts')) {
      if (visibleMetrics.includes('views')) setChartMetric('views')
      else if (visibleMetrics.includes('engagement')) setChartMetric('engagement')
    } else if (
      chartMetric === 'engagement' &&
      !visibleMetrics.includes('engagement') &&
      !visibleMetrics.includes('likes')
    ) {
      if (visibleMetrics.includes('views')) setChartMetric('views')
      else if (visibleMetrics.includes('posts')) setChartMetric('posts')
    }
  }, [visibleMetrics, chartMetric])

  // Máximo do gráfico para escala
  const chartData = useMemo(() => {
    return filteredMetricsData.dailyTimeline.map((item) => {
      let value = 0
      if (chartMetric === 'posts') value = item.posts
      else if (chartMetric === 'views') value = item.views
      else value = item.likes + item.comments
      return { ...item, value }
    })
  }, [filteredMetricsData.dailyTimeline, chartMetric])

  const maxChartValue = useMemo(() => {
    const maxVal = Math.max(...chartData.map((d) => d.value), 0)
    return maxVal === 0 ? 5 : Math.ceil(maxVal * 1.2)
  }, [chartData])

  return (
    <section
      aria-label="Painel de Analíticos do Feed"
      className="rounded-3xl border border-violet-200/90 bg-gradient-to-br from-white via-violet-50/20 to-fuchsia-50/20 p-5 shadow-sm dark:border-violet-900/50 dark:bg-card/90 dark:from-card dark:via-violet-950/10 dark:to-fuchsia-950/10 sm:p-6 space-y-6"
    >
      {/* Cabeçalho do Bloco Analítico */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-violet-100 dark:border-violet-900/40 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/20">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-foreground sm:text-lg">
                Analíticos do Feed da Comunidade
              </h2>
              <Badge
                variant="outline"
                className="border-violet-300 bg-violet-100/60 text-violet-800 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-300 text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded-full"
              >
                Admin Master
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Métricas agregadas em tempo real com anúncios Google Ads, TikTok Ads e autores
            </p>
          </div>
        </div>

        {/* Filtro de Datas + Filtro de Métricas + Ações */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <FeedDateFilter value={dateFilter} onChange={setDateFilter} />

          {/* Filtro de Métricas Visíveis */}
          <FeedMetricFilterSelector
            visibleMetrics={visibleMetrics}
            onChange={handleUpdateVisibleMetrics}
            onReset={handleResetVisibleMetrics}
          />

          {/* Botão de Personalização do Layout do Dashboard */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCustomizerOpen(true)}
            className="h-8 rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-100/50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/50"
            title="Personalizar layout e ordem dos blocos"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" />
            Personalizar
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="h-8 rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-100/50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/50"
          >
            <RefreshCw
              className={cn('h-3.5 w-3.5 mr-1.5', (refreshing || loading) && 'animate-spin')}
            />
            Atualizar
          </Button>
          <Button
            asChild
            size="sm"
            className="h-8 rounded-xl bg-violet-600 px-3 text-xs font-bold text-white shadow-xs hover:bg-violet-700 dark:bg-violet-600 dark:hover:bg-violet-700"
          >
            <Link to="/comunidade/feed">
              Ir para o Feed <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Grid de Cards Resumo: Filtro Dinâmico de Métricas Visíveis */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* 1. Posts no Período */}
        {visibleMetrics.includes('posts') && (
          <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-violet-300 dark:border-violet-900/40 dark:bg-card/90">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Posts</span>
              <div className="grid h-7 w-7 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
                <Activity className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 text-xl font-black text-foreground">
              {loading ? '—' : filteredMetricsData.metrics.postsLastPeriod.toLocaleString('pt-BR')}
            </div>
            <span className="text-[10px] text-muted-foreground mt-0.5 block">
              {dateFilter.label}
            </span>
          </div>
        )}

        {/* 2. Visualizações no Período */}
        {visibleMetrics.includes('views') && (
          <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-indigo-300 dark:border-violet-900/40 dark:bg-card/90">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Visualizações</span>
              <div className="grid h-7 w-7 place-items-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                <Eye className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 text-xl font-black text-indigo-600 dark:text-indigo-400">
              {loading ? '—' : filteredMetricsData.metrics.totalViews.toLocaleString('pt-BR')}
            </div>
            <span className="text-[10px] text-muted-foreground mt-0.5 block">No período</span>
          </div>
        )}

        {/* 3. Curtidas no Período */}
        {visibleMetrics.includes('likes') && (
          <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-rose-300 dark:border-violet-900/40 dark:bg-card/90">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Curtidas</span>
              <div className="grid h-7 w-7 place-items-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                <Heart className="h-3.5 w-3.5 fill-rose-500/20" />
              </div>
            </div>
            <div className="mt-2 text-xl font-black text-rose-600 dark:text-rose-400">
              {loading ? '—' : filteredMetricsData.metrics.totalLikes.toLocaleString('pt-BR')}
            </div>
            <span className="text-[10px] text-muted-foreground mt-0.5 block">Reações</span>
          </div>
        )}

        {/* 4. Comentários no Período */}
        {visibleMetrics.includes('comments') && (
          <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-sky-300 dark:border-violet-900/40 dark:bg-card/90">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Comentários</span>
              <div className="grid h-7 w-7 place-items-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
                <MessageSquare className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 text-xl font-black text-sky-600 dark:text-sky-400">
              {loading ? '—' : filteredMetricsData.metrics.totalComments.toLocaleString('pt-BR')}
            </div>
            <span className="text-[10px] text-muted-foreground mt-0.5 block">Respostas</span>
          </div>
        )}

        {/* 5. Salvos no Período */}
        {visibleMetrics.includes('saved') && (
          <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-amber-300 dark:border-violet-900/40 dark:bg-card/90">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Salvos</span>
              <div className="grid h-7 w-7 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                <Bookmark className="h-3.5 w-3.5 fill-amber-500/20" />
              </div>
            </div>
            <div className="mt-2 text-xl font-black text-amber-600 dark:text-amber-400">
              {loading ? '—' : filteredMetricsData.metrics.totalSaved.toLocaleString('pt-BR')}
            </div>
            <span className="text-[10px] text-muted-foreground mt-0.5 block">Guardados</span>
          </div>
        )}

        {/* 6. Taxa de Engajamento */}
        {visibleMetrics.includes('engagement') && (
          <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-600 to-fuchsia-600 p-3.5 text-white shadow-xs">
            <div className="flex items-center justify-between text-white/80">
              <span className="text-[11px] font-black uppercase tracking-wider">Engajamento</span>
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            </div>
            <div className="mt-2 text-xl font-black text-white">
              {loading ? '—' : `${filteredMetricsData.metrics.engagementRate}%`}
            </div>
            <span className="text-[10px] text-white/80 mt-0.5 block">(Likes+Comms)/Views</span>
          </div>
        )}
      </div>

      {/* Bloco 0A: Relatório Consolidado de Marketing (Visão Unificada Orgânico vs Pago + Matriz de Funil + Exportação) */}
      <ConsolidatedMarketingReportSection
        days={dateFilter.daysCount || 30}
        periodLabel={dateFilter.label}
        organicPostsCount={filteredMetricsData.metrics.totalPosts}
        organicViews={filteredMetricsData.metrics.totalViews}
        organicEngagementRate={filteredMetricsData.metrics.engagementRate}
      />

      {/* Bloco 0B: Visão Unificada Comparativa de Todos os Anúncios */}
      <FeedUnifiedAdsComparison
        days={dateFilter.daysCount}
        dateLabel={dateFilter.label}
        visibleMetrics={visibleMetrics}
      />

      {/* Renderização Dinâmica e Ordenada dos Blocos Customizáveis do Dashboard */}
      {[...dashboardBlocks]
        .sort((a, b) => a.order - b.order)
        .map((block) => {
          if (!block.visible) return null

          switch (block.id) {
            case 'ai_executive_summary':
              return (
                <DashboardAdvancedAiCard
                  key={block.id}
                  metrics={{
                    totalPosts: filteredMetricsData.metrics.totalPosts,
                    postsLastPeriod: filteredMetricsData.metrics.postsLastPeriod,
                    totalViews: filteredMetricsData.metrics.totalViews,
                    totalLikes: filteredMetricsData.metrics.totalLikes,
                    totalComments: filteredMetricsData.metrics.totalComments,
                    totalSaved: filteredMetricsData.metrics.totalSaved,
                    engagementRate: filteredMetricsData.metrics.engagementRate,
                  }}
                  googleAdsSummary={googleAdsSummary}
                  periodLabel={dateFilter.label}
                  daysCount={dateFilter.daysCount || 30}
                  topAuthors={filteredMetricsData.topAuthors}
                />
              )

            case 'audience_segmentation':
              return (
                <AudienceSegmentationBlock
                  key={block.id}
                  days={dateFilter.daysCount || 30}
                  selectedSegmentId={selectedAudienceSegment?.id || null}
                  onSelectSegment={(seg) => setSelectedAudienceSegment(seg)}
                />
              )

            case 'visual_sales_funnel':
              return (
                <VisualSalesFunnelBlock
                  key={block.id}
                  daysCount={dateFilter.daysCount || 30}
                  periodLabel={dateFilter.label}
                />
              )

            case 'sales_report':
              return isAdminMaster ? (
                <SalesReportDashboardBlock key={block.id} isAdminMaster={isAdminMaster} />
              ) : null

            case 'advanced_engagement':
              return isAdminMaster ? (
                <AdvancedEngagementSection
                  key={block.id}
                  stats={advancedEngagementStats}
                  loading={loadingEngagement}
                  periodLabel={dateFilter.label}
                />
              ) : null

            case 'community_reports':
              return (
                <CommunityDashboardReportBlock
                  key={block.id}
                  initialDays={dateFilter.daysCount || 30}
                />
              )

            case 'google_analytics':
              return (
                <FeedGoogleAnalyticsSection
                  key={block.id}
                  days={dateFilter.daysCount}
                  dateLabel={dateFilter.label}
                />
              )

            case 'ads_channels':
              return (
                <div key={block.id} className="grid gap-4 lg:grid-cols-3">
                  <FeedGoogleAdsSection days={dateFilter.daysCount} />
                  <FeedTikTokAdsSection days={dateFilter.daysCount} />
                  <FeedLinkedInAdsSection />
                </div>
              )

            default:
              return null
          }
        })}

      {/* Gráfico de Evolução no Período - SVG/CSS puro */}
      <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-4 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <strong className="text-xs font-black uppercase tracking-wider text-foreground">
              Evolução no Período ({dateFilter.label})
            </strong>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-violet-50/70 p-1 dark:bg-violet-950/40">
            {visibleMetrics.includes('views') && (
              <button
                type="button"
                onClick={() => setChartMetric('views')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-[11px] font-bold transition',
                  chartMetric === 'views'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Visualizações
              </button>
            )}
            {visibleMetrics.includes('posts') && (
              <button
                type="button"
                onClick={() => setChartMetric('posts')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-[11px] font-bold transition',
                  chartMetric === 'posts'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Novos Posts
              </button>
            )}
            {(visibleMetrics.includes('likes') ||
              visibleMetrics.includes('comments') ||
              visibleMetrics.includes('engagement')) && (
              <button
                type="button"
                onClick={() => setChartMetric('engagement')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-[11px] font-bold transition',
                  chartMetric === 'engagement'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Interações
              </button>
            )}
          </div>
        </div>

        {/* Gráfico de Barras SVG Responsivo e Acessível */}
        <div className="pt-2">
          <div className="h-40 w-full flex items-end gap-1.5 sm:gap-2 px-1">
            {chartData.map((day) => {
              const heightPct = Math.max(8, Math.round((day.value / maxChartValue) * 100))
              return (
                <div
                  key={day.date}
                  className="group relative flex flex-1 flex-col items-center h-full justify-end"
                >
                  {/* Tooltip Hover Aprimorado */}
                  <div className="pointer-events-none absolute -top-12 z-20 hidden rounded-xl bg-zinc-950/95 border border-zinc-800 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-xl group-hover:flex flex-col items-center whitespace-nowrap backdrop-blur-md">
                    <span className="text-violet-300 font-extrabold">
                      {day.label}: {day.value.toLocaleString('pt-BR')} {chartMetric}
                    </span>
                    <span className="text-[9px] text-zinc-400 font-medium">
                      {day.posts} posts · {day.views.toLocaleString('pt-BR')} views · {day.likes}{' '}
                      curtidas
                    </span>
                  </div>

                  {/* Barra */}
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={cn(
                      'w-full max-w-[28px] rounded-t-lg transition-all duration-300 group-hover:opacity-90',
                      day.value > 0
                        ? 'bg-gradient-to-t from-violet-600 to-fuchsia-500 shadow-xs'
                        : 'bg-violet-100 dark:bg-violet-950/40',
                    )}
                  />

                  {/* Label do Dia */}
                  <span className="mt-2 text-[9px] font-medium text-muted-foreground truncate w-full text-center">
                    {day.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Grid: Top 5 Posts por Views + Top 5 Autores Mais Ativos */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Top 5 Posts por Views */}
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-4 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <strong className="text-xs font-black uppercase tracking-wider text-foreground">
                Top 5 Posts Mais Visualizados
              </strong>
            </div>
            <span className="text-[10px] text-muted-foreground font-bold">Por audiência</span>
          </div>

          <div className="space-y-2">
            {filteredMetricsData.topPosts.map((post, idx) => {
              const authorObj = post.expand?.author as UserRecord | undefined
              const authorName =
                authorObj?.name || (post.author ? `Usuário #${post.author.slice(0, 5)}` : 'Anônimo')
              const postTitle =
                post.title?.trim() || post.content?.slice(0, 55) || 'Publicação sem título'

              return (
                <Link
                  key={post.id}
                  to={`/comunidade/feed?post=${post.id}`}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-violet-100/80 bg-violet-50/20 p-2.5 transition hover:border-violet-300 hover:bg-violet-50/60 dark:border-violet-900/40 dark:bg-background/40 dark:hover:bg-violet-950/30"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        'grid h-6 w-6 shrink-0 place-items-center rounded-lg text-xs font-black',
                        idx === 0
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
                      )}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground group-hover:text-violet-600 transition">
                        {postTitle}
                      </p>
                      <span className="text-[10px] text-muted-foreground">Por {authorName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-right">
                    <div className="text-[11px] font-black text-indigo-600 dark:text-indigo-400">
                      {(Number(post.views_count) || 0).toLocaleString('pt-BR')}{' '}
                      <span className="text-[9px] font-normal text-muted-foreground">views</span>
                    </div>
                    <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                      <Heart className="h-2.5 w-2.5 fill-rose-500/20" />
                      {Number(post.likes_count) || 0}
                    </div>
                  </div>
                </Link>
              )
            })}

            {filteredMetricsData.topPosts.length === 0 && !loading && (
              <p className="text-center py-4 text-xs text-muted-foreground">
                Nenhum post registrado no período selecionado.
              </p>
            )}
          </div>
        </div>

        {/* Top 5 Autores */}
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-4 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <strong className="text-xs font-black uppercase tracking-wider text-foreground">
                Top 5 Autores Mais Ativos
              </strong>
            </div>
            <span className="text-[10px] text-muted-foreground font-bold">Por volume de posts</span>
          </div>

          <div className="space-y-2">
            {filteredMetricsData.topAuthors.slice(0, 5).map((author, idx) => (
              <div
                key={author.userId}
                className="flex items-center justify-between gap-3 rounded-xl border border-violet-100/80 bg-violet-50/20 p-2.5 dark:border-violet-900/40 dark:bg-background/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={cn(
                      'grid h-6 w-6 shrink-0 place-items-center rounded-lg text-xs font-black',
                      idx === 0
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
                    )}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-foreground">{author.name}</p>
                    <span className="text-[10px] text-muted-foreground">
                      {author.totalViews.toLocaleString('pt-BR')} views geradas
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant="secondary"
                    className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 text-[10px] font-black rounded-lg"
                  >
                    {author.postsCount} {author.postsCount === 1 ? 'post' : 'posts'}
                  </Badge>
                  <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                    <Heart className="h-2.5 w-2.5 fill-rose-500/20" />
                    {author.totalLikes}
                  </span>
                </div>
              </div>
            ))}

            {filteredMetricsData.topAuthors.length === 0 && !loading && (
              <p className="text-center py-4 text-xs text-muted-foreground">
                Nenhum autor registrado no período selecionado.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bloco 3: Relatórios Customizados (com suporte a Agrupamento por Autor e Exportação PDF) */}
      <CustomDashboardReportsSection
        currentMetrics={{
          totalPosts: filteredMetricsData.metrics.totalPosts,
          postsLastPeriod: filteredMetricsData.metrics.postsLastPeriod,
          totalViews: filteredMetricsData.metrics.totalViews,
          totalLikes: filteredMetricsData.metrics.totalLikes,
          totalComments: filteredMetricsData.metrics.totalComments,
          totalSaved: filteredMetricsData.metrics.totalSaved,
          engagementRate: filteredMetricsData.metrics.engagementRate,
        }}
        googleAdsSummary={googleAdsSummary}
        periodLabel={dateFilter.label}
        daysCount={dateFilter.daysCount}
        topAuthors={filteredMetricsData.topAuthors}
      />

      {/* Modal de Personalização da Ordem e Visibilidade dos Blocos */}
      <DashboardCustomizerModal
        open={isCustomizerOpen}
        onOpenChange={setIsCustomizerOpen}
        blocks={dashboardBlocks}
        onSave={(updated) => setDashboardBlocks(updated)}
      />
    </section>
  )
}

export default FeedAnalyticsDashboard
