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
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import pb from '@/lib/pocketbase/client'
import { cn } from '@/lib/utils'
import type { PostRecord, UserRecord } from '@/types/community'

interface FeedMetrics {
  totalPosts: number
  postsLast7Days: number
  postsLast30Days: number
  totalLikes: number
  totalComments: number
  totalSaved: number
  totalViews: number
  engagementRate: number
}

interface DailyStat {
  date: string // YYYY-MM-DD
  label: string // DD/MM
  posts: number
  views: number
  likes: number
  comments: number
}

interface AuthorStat {
  userId: string
  name: string
  avatar?: string
  postsCount: number
  totalLikes: number
  totalViews: number
}

export function FeedAnalyticsDashboard() {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [periodFilter, setPeriodFilter] = useState<'7d' | '14d' | '30d' | 'all'>('14d')
  const [chartMetric, setChartMetric] = useState<'posts' | 'views' | 'engagement'>('views')

  const [metrics, setMetrics] = useState<FeedMetrics>({
    totalPosts: 0,
    postsLast7Days: 0,
    postsLast30Days: 0,
    totalLikes: 0,
    totalComments: 0,
    totalSaved: 0,
    totalViews: 0,
    engagementRate: 0,
  })

  const [topPosts, setTopPosts] = useState<PostRecord[]>([])
  const [topAuthors, setTopAuthors] = useState<AuthorStat[]>([])
  const [dailyTimeline, setDailyTimeline] = useState<DailyStat[]>([])
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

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
      // post_likes, comments, saved_posts (usando getList com perPage=1 para pegar totalItems de forma ultra rápida)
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
            // Fallback para user_post_states se saved_posts estiver vazio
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

      // Total de views somado dos posts
      const totalViews = posts.reduce((acc, p) => acc + (Number(p.views_count) || 0), 0)

      // Períodos de 7 e 30 dias
      const now = new Date()
      const ms7d = now.getTime() - 7 * 86400000
      const ms30d = now.getTime() - 30 * 86400000

      let posts7d = 0
      let posts30d = 0

      // Map de autores
      const authorMap = new Map<string, AuthorStat>()

      posts.forEach((post) => {
        const postTime = new Date(post.created).getTime()
        if (postTime >= ms7d) posts7d += 1
        if (postTime >= ms30d) posts30d += 1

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

      // Taxa de engajamento = (curtidas + comentários) / views quando views > 0
      const engagementRate =
        totalViews > 0
          ? ((totalLikes + totalComments) / totalViews) * 100
          : postsResult.totalItems > 0
            ? ((totalLikes + totalComments) / postsResult.totalItems) * 10
            : 0

      setMetrics({
        totalPosts: postsResult.totalItems || posts.length,
        postsLast7Days: posts7d,
        postsLast30Days: posts30d,
        totalLikes,
        totalComments,
        totalSaved,
        totalViews,
        engagementRate: Number(engagementRate.toFixed(1)),
      })

      // Top 5 posts por views (se empate, por likes)
      const sortedByViews = [...posts].sort((a, b) => {
        const diffViews = (Number(b.views_count) || 0) - (Number(a.views_count) || 0)
        if (diffViews !== 0) return diffViews
        return (Number(b.likes_count) || 0) - (Number(a.likes_count) || 0)
      })
      setTopPosts(sortedByViews.slice(0, 5))

      // Top 5 autores por quantidade de posts publicados
      const sortedAuthors = Array.from(authorMap.values()).sort(
        (a, b) => b.postsCount - a.postsCount || b.totalLikes - a.totalLikes,
      )
      setTopAuthors(sortedAuthors.slice(0, 5))

      // Evolução diária dos últimos 14 dias
      const daysCount = 14
      const timeline: DailyStat[] = []
      for (let i = daysCount - 1; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        d.setHours(0, 0, 0, 0)
        const dateIso = d.toISOString().split('T')[0]
        const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`

        // Filtrar posts do dia
        const nextD = new Date(d)
        nextD.setDate(nextD.getDate() + 1)

        const dayPosts = posts.filter((p) => {
          const pt = new Date(p.created).getTime()
          return pt >= d.getTime() && pt < nextD.getTime()
        })

        const dayViews = dayPosts.reduce((acc, p) => acc + (Number(p.views_count) || 0), 0)
        const dayLikes = dayPosts.reduce((acc, p) => acc + (Number(p.likes_count) || 0), 0)
        const dayComments = dayPosts.reduce((acc, p) => acc + (Number(p.comments_count) || 0), 0)

        timeline.push({
          date: dateIso,
          label,
          posts: dayPosts.length,
          views: dayViews,
          likes: dayLikes,
          comments: dayComments,
        })
      }
      setDailyTimeline(timeline)
      setLastUpdated(new Date())
    } catch (err) {
      console.warn('Erro ao carregar métricas analíticas do Feed:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void loadFeedAnalytics()
  }, [loadFeedAnalytics])

  const handleRefresh = () => {
    setRefreshing(true)
    void loadFeedAnalytics()
  }

  // Máximo do gráfico para escala
  const chartData = useMemo(() => {
    return dailyTimeline.map((item) => {
      let value = 0
      if (chartMetric === 'posts') value = item.posts
      else if (chartMetric === 'views') value = item.views
      else value = item.likes + item.comments
      return { ...item, value }
    })
  }, [dailyTimeline, chartMetric])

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
              Métricas agregadas em tempo real com engajamento, visualizações e autores
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          {lastUpdated && (
            <span className="text-[11px] text-muted-foreground hidden md:inline">
              Atualizado às{' '}
              {lastUpdated.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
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

      {/* Grid de Cards Resumo: 6 Métricas Principais */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* 1. Posts Totais */}
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-violet-300 dark:border-violet-900/40 dark:bg-card/90">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Posts Totais</span>
            <div className="grid h-7 w-7 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
              <Activity className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2 text-xl font-black text-foreground">
            {loading ? '—' : metrics.totalPosts.toLocaleString('pt-BR')}
          </div>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">
            {metrics.postsLast7Days} nos últimos 7d
          </span>
        </div>

        {/* 2. Visualizações Totais */}
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-indigo-300 dark:border-violet-900/40 dark:bg-card/90">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Visualizações</span>
            <div className="grid h-7 w-7 place-items-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
              <Eye className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2 text-xl font-black text-indigo-600 dark:text-indigo-400">
            {loading ? '—' : metrics.totalViews.toLocaleString('pt-BR')}
          </div>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">Views acumuladas</span>
        </div>

        {/* 3. Total Curtidas */}
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-rose-300 dark:border-violet-900/40 dark:bg-card/90">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Curtidas</span>
            <div className="grid h-7 w-7 place-items-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <Heart className="h-3.5 w-3.5 fill-rose-500/20" />
            </div>
          </div>
          <div className="mt-2 text-xl font-black text-rose-600 dark:text-rose-400">
            {loading ? '—' : metrics.totalLikes.toLocaleString('pt-BR')}
          </div>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">Reações da rede</span>
        </div>

        {/* 4. Total Comentários */}
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-sky-300 dark:border-violet-900/40 dark:bg-card/90">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Comentários</span>
            <div className="grid h-7 w-7 place-items-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
              <MessageSquare className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2 text-xl font-black text-sky-600 dark:text-sky-400">
            {loading ? '—' : metrics.totalComments.toLocaleString('pt-BR')}
          </div>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">Respostas & fórum</span>
        </div>

        {/* 5. Total Salvos */}
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-3.5 shadow-xs transition hover:border-amber-300 dark:border-violet-900/40 dark:bg-card/90">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Salvos</span>
            <div className="grid h-7 w-7 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <Bookmark className="h-3.5 w-3.5 fill-amber-500/20" />
            </div>
          </div>
          <div className="mt-2 text-xl font-black text-amber-600 dark:text-amber-400">
            {loading ? '—' : metrics.totalSaved.toLocaleString('pt-BR')}
          </div>
          <span className="text-[10px] text-muted-foreground mt-0.5 block">Guardados p/ ler</span>
        </div>

        {/* 6. Taxa de Engajamento */}
        <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-600 to-fuchsia-600 p-3.5 text-white shadow-xs">
          <div className="flex items-center justify-between text-white/80">
            <span className="text-[11px] font-black uppercase tracking-wider">Engajamento</span>
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          </div>
          <div className="mt-2 text-xl font-black text-white">
            {loading ? '—' : `${metrics.engagementRate}%`}
          </div>
          <span className="text-[10px] text-white/80 mt-0.5 block">(Likes+Comms)/Views</span>
        </div>
      </div>

      {/* Gráfico Simples de Evolução Diária (Últimos 14 dias - SVG/CSS puro) */}
      <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-4 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <strong className="text-xs font-black uppercase tracking-wider text-foreground">
              Evolução Diária (Últimos 14 Dias)
            </strong>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-violet-50/70 p-1 dark:bg-violet-950/40">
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
                  {/* Tooltip Hover */}
                  <div className="pointer-events-none absolute -top-10 z-20 hidden rounded-lg bg-gray-900 px-2 py-1 text-[10px] font-bold text-white shadow-md group-hover:flex flex-col items-center whitespace-nowrap">
                    <span>
                      {day.label}: {day.value} {chartMetric}
                    </span>
                    <span className="text-[9px] text-gray-300">
                      ({day.posts}p, {day.views}v, {day.likes}c)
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
            {topPosts.map((post, idx) => {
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

            {topPosts.length === 0 && !loading && (
              <p className="text-center py-4 text-xs text-muted-foreground">
                Nenhum post registrado ainda.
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
            {topAuthors.map((author, idx) => (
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

            {topAuthors.length === 0 && !loading && (
              <p className="text-center py-4 text-xs text-muted-foreground">
                Nenhum autor registrado ainda.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
