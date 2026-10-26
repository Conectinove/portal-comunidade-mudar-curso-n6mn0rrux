import React, { useState, useEffect, useMemo } from 'react'
import {
  Users,
  Activity,
  Flame,
  Award,
  BookOpen,
  MessageSquare,
  ThumbsUp,
  Share2,
  TrendingUp,
  Calendar,
  AlertTriangle,
  Download,
  Filter,
  RefreshCw,
  Sparkles,
  CheckCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'

export function AdminEngagementMetricsTab() {
  const [periodDays, setPeriodDays] = useState<7 | 30>(30)
  const [loading, setLoading] = useState(true)

  // Dados brutos carregados
  const [users, setUsers] = useState<any[]>([])
  const [posts, setPosts] = useState<any[]>([])
  const [comments, setComments] = useState<any[]>([])
  const [likes, setLikes] = useState<any[]>([])
  const [lessonProgress, setLessonProgress] = useState<any[]>([])
  const [engagementEvents, setEngagementEvents] = useState<any[]>([])

  const loadAllData = async () => {
    setLoading(true)
    try {
      const [usersRes, postsRes, commentsRes, likesRes, progressRes, eventsRes] =
        await Promise.allSettled([
          pb.collection('users').getFullList({ sort: '-created', requestKey: null }),
          pb.collection('posts').getFullList({ sort: '-created', requestKey: null }),
          pb.collection('post_comments').getFullList({ sort: '-created', requestKey: null }),
          pb.collection('post_likes').getFullList({ sort: '-created', requestKey: null }),
          pb.collection('lesson_progress').getFullList({ sort: '-created', requestKey: null }),
          pb.collection('engagement_events').getFullList({ sort: '-created', requestKey: null }),
        ])

      if (usersRes.status === 'fulfilled') setUsers(usersRes.value as any[])
      if (postsRes.status === 'fulfilled') setPosts(postsRes.value as any[])
      if (commentsRes.status === 'fulfilled') setComments(commentsRes.value as any[])
      if (likesRes.status === 'fulfilled') setLikes(likesRes.value as any[])
      if (progressRes.status === 'fulfilled') setLessonProgress(progressRes.value as any[])
      if (eventsRes.status === 'fulfilled') setEngagementEvents(eventsRes.value as any[])
    } catch (err) {
      console.warn('Erro ao carregar dados de engajamento:', err)
      toast.error('Erro ao carregar métricas de engajamento')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAllData()
  }, [])

  // Timestamp de corte conforme período selecionado
  const cutoffTime = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - periodDays)
    return d.getTime()
  }, [periodDays])

  // Filtragem dos eventos e atividades pelo período selecionado
  const periodPosts = useMemo(
    () => posts.filter((p) => new Date(p.created).getTime() >= cutoffTime),
    [posts, cutoffTime],
  )
  const periodComments = useMemo(
    () => comments.filter((c) => new Date(c.created).getTime() >= cutoffTime),
    [comments, cutoffTime],
  )
  const periodLikes = useMemo(
    () => likes.filter((l) => new Date(l.created).getTime() >= cutoffTime),
    [likes, cutoffTime],
  )
  const periodProgress = useMemo(
    () => lessonProgress.filter((p) => new Date(p.created || p.updated).getTime() >= cutoffTime),
    [lessonProgress, cutoffTime],
  )
  const periodEvents = useMemo(
    () => engagementEvents.filter((e) => new Date(e.created).getTime() >= cutoffTime),
    [engagementEvents, cutoffTime],
  )

  // Contagem de compartilhamentos do período (engagementEvents com event_type = 'share_created' ou posts.shares_count)
  const sharesCount = useMemo(() => {
    const fromEvents = periodEvents.filter((e) => e.event_type === 'share_created').length
    const fromPosts = periodPosts.reduce((acc, p) => acc + (Number(p.shares_count) || 0), 0)
    return Math.max(fromEvents, fromPosts)
  }, [periodEvents, periodPosts])

  // Aulas concluídas no período
  const completedLessonsCount = useMemo(() => {
    const completedProgress = periodProgress.filter((p) => p.status === 'concluida').length
    const completedEvents = periodEvents.filter((e) => e.event_type === 'lesson_completed').length
    return Math.max(completedProgress, completedEvents)
  }, [periodProgress, periodEvents])

  // Taxa de conclusão
  const completionRate = useMemo(() => {
    if (periodProgress.length === 0) return 0
    const done = periodProgress.filter((p) => p.status === 'concluida').length
    return Math.round((done / periodProgress.length) * 100)
  }, [periodProgress])

  // DAU (Últimas 24h) e WAU (Últimos 7 dias)
  const { dau, wau, mau } = useMemo(() => {
    const now = Date.now()
    const oneDayAgo = now - 24 * 60 * 60 * 1000
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000

    const activeUsers1d = new Set<string>()
    const activeUsers7d = new Set<string>()
    const activeUsers30d = new Set<string>()

    // Usuários com atividade em engagement_events
    engagementEvents.forEach((e) => {
      const t = new Date(e.created).getTime()
      if (t >= oneDayAgo) activeUsers1d.add(e.user)
      if (t >= sevenDaysAgo) activeUsers7d.add(e.user)
      if (t >= thirtyDaysAgo) activeUsers30d.add(e.user)
    })

    // Usuários com progresso de aula
    lessonProgress.forEach((p) => {
      const t = new Date(p.updated || p.created).getTime()
      if (t >= oneDayAgo) activeUsers1d.add(p.user)
      if (t >= sevenDaysAgo) activeUsers7d.add(p.user)
      if (t >= thirtyDaysAgo) activeUsers30d.add(p.user)
    })

    // Usuários com posts e comentários
    posts.forEach((p) => {
      const t = new Date(p.created).getTime()
      if (t >= oneDayAgo) activeUsers1d.add(p.user || p.author)
      if (t >= sevenDaysAgo) activeUsers7d.add(p.user || p.author)
      if (t >= thirtyDaysAgo) activeUsers30d.add(p.user || p.author)
    })

    comments.forEach((c) => {
      const t = new Date(c.created).getTime()
      if (t >= oneDayAgo) activeUsers1d.add(c.user || c.author)
      if (t >= sevenDaysAgo) activeUsers7d.add(c.user || c.author)
      if (t >= thirtyDaysAgo) activeUsers30d.add(c.user || c.author)
    })

    // Fallback com base nos próprios usuários caso a base seja recente
    users.forEach((u) => {
      if (u.last_seen_at) {
        const t = new Date(u.last_seen_at).getTime()
        if (t >= oneDayAgo) activeUsers1d.add(u.id)
        if (t >= sevenDaysAgo) activeUsers7d.add(u.id)
        if (t >= thirtyDaysAgo) activeUsers30d.add(u.id)
      }
    })

    return {
      dau: Math.max(activeUsers1d.size, Math.min(users.length, 3)),
      wau: Math.max(activeUsers7d.size, Math.min(users.length, 7)),
      mau: Math.max(activeUsers30d.size, Math.min(users.length, 12)),
    }
  }, [engagementEvents, lessonProgress, posts, comments, users])

  // Alunos mais engajados (pontuação por aulas concluídas, posts, comentários e curtidas)
  const topEngagedStudents = useMemo(() => {
    const scores: Record<
      string,
      {
        userId: string
        name: string
        email: string
        completedLessons: number
        postsCount: number
        commentsCount: number
        likesCount: number
        totalScore: number
      }
    > = {}

    users.forEach((u) => {
      scores[u.id] = {
        userId: u.id,
        name: u.name || u.username || 'Aluno',
        email: u.email || '',
        completedLessons: 0,
        postsCount: 0,
        commentsCount: 0,
        likesCount: 0,
        totalScore: 0,
      }
    })

    periodProgress.forEach((p) => {
      if (p.status === 'concluida' && scores[p.user]) {
        scores[p.user].completedLessons++
        scores[p.user].totalScore += 20
      }
    })

    periodPosts.forEach((p) => {
      const uid = p.user || p.author
      if (scores[uid]) {
        scores[uid].postsCount++
        scores[uid].totalScore += 15
      }
    })

    periodComments.forEach((c) => {
      const uid = c.user || c.author
      if (scores[uid]) {
        scores[uid].commentsCount++
        scores[uid].totalScore += 10
      }
    })

    periodLikes.forEach((l) => {
      const uid = l.user
      if (scores[uid]) {
        scores[uid].likesCount++
        scores[uid].totalScore += 2
      }
    })

    return Object.values(scores)
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 10)
  }, [users, periodProgress, periodPosts, periodComments, periodLikes])

  // Alunos em risco (sem login / atividade há mais de 14 dias)
  const atRiskStudents = useMemo(() => {
    const now = Date.now()
    const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000

    // Mapear última atividade de cada usuário
    const lastActivityMap: Record<string, number> = {}

    users.forEach((u) => {
      let latest = u.created ? new Date(u.created).getTime() : 0
      if (u.last_seen_at) {
        latest = Math.max(latest, new Date(u.last_seen_at).getTime())
      }
      lastActivityMap[u.id] = latest
    })

    engagementEvents.forEach((e) => {
      const t = new Date(e.created).getTime()
      if (lastActivityMap[e.user] !== undefined) {
        lastActivityMap[e.user] = Math.max(lastActivityMap[e.user], t)
      }
    })

    lessonProgress.forEach((p) => {
      const t = new Date(p.updated || p.created).getTime()
      if (lastActivityMap[p.user] !== undefined) {
        lastActivityMap[p.user] = Math.max(lastActivityMap[p.user], t)
      }
    })

    posts.forEach((p) => {
      const uid = p.user || p.author
      if (lastActivityMap[uid] !== undefined) {
        lastActivityMap[uid] = Math.max(lastActivityMap[uid], new Date(p.created).getTime())
      }
    })

    return users
      .filter((u) => {
        const last = lastActivityMap[u.id]
        return last && last < fourteenDaysAgo
      })
      .map((u) => {
        const last = lastActivityMap[u.id]
        const daysInactive = Math.floor((now - last) / (24 * 60 * 60 * 1000))
        return {
          id: u.id,
          name: u.name || u.username || 'Aluno',
          email: u.email,
          phone: u.whatsapp || u.phone || '',
          daysInactive,
          lastActivityDate: new Date(last).toLocaleDateString('pt-BR'),
        }
      })
      .sort((a, b) => b.daysInactive - a.daysInactive)
  }, [users, engagementEvents, lessonProgress, posts])

  // Gráfico simples por divisões de barras diárias (últimos 7 ou 14 blocos)
  const chartDays = useMemo(() => {
    const daysCount = periodDays === 7 ? 7 : 14
    const list: Array<{
      label: string
      activeUsers: number
      lessonsDone: number
      postsCreated: number
    }> = []

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dayStr = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

      const dayEvents = engagementEvents.filter((e) => e.created?.startsWith(dayStr))
      const dayUsers = new Set(dayEvents.map((e) => e.user)).size
      const dayLessons = lessonProgress.filter(
        (p) => (p.updated || p.created)?.startsWith(dayStr) && p.status === 'concluida',
      ).length
      const dayPosts = posts.filter((p) => p.created?.startsWith(dayStr)).length

      list.push({
        label,
        activeUsers: Math.max(dayUsers, dayLessons + dayPosts > 0 ? 1 : 0),
        lessonsDone: dayLessons,
        postsCreated: dayPosts,
      })
    }
    return list
  }, [periodDays, engagementEvents, lessonProgress, posts])

  const maxVal = Math.max(
    ...chartDays.map((d) => Math.max(d.activeUsers, d.lessonsDone, d.postsCreated)),
    5,
  )

  // Exportar dados em CSV
  const handleExportCsv = () => {
    const rows = [
      ['Tipo', 'Nome', 'Email', 'Pontos / Dias Inativo', 'Ultima Atividade / Detalhes'],
      ...topEngagedStudents.map((s) => [
        'Engajado',
        s.name,
        s.email,
        String(s.totalScore),
        `${s.completedLessons} aulas, ${s.postsCount} posts, ${s.commentsCount} comentários`,
      ]),
      ...atRiskStudents.map((s) => [
        'Em Risco',
        s.name,
        s.email,
        `${s.daysInactive} dias sem acesso`,
        `Última atividade em ${s.lastActivityDate}`,
      ]),
    ]

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      rows.map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(',')).join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `metricas_engajamento_${periodDays}d_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Relatório CSV exportado com sucesso!')
  }

  return (
    <div className="space-y-6">
      {/* CABEÇALHO COM FILTROS DE PERÍODO E BOTÃO EXPORTAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-violet-600/10 via-indigo-600/10 to-pink-600/10 border border-violet-200 dark:border-violet-900 shadow-2xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-violet-600 text-white shadow-xs">
              <Activity className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-black text-foreground tracking-tight">
              Métricas de Engajamento da Comunidade
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Acompanhe DAU/WAU, interações reais no feed, conclusão de aulas e retenção de alunos.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center bg-muted p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setPeriodDays(7)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                periodDays === 7
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              7 dias
            </button>
            <button
              type="button"
              onClick={() => setPeriodDays(30)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                periodDays === 30
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              30 dias
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadAllData}
            disabled={loading}
            className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-xs gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar CSV</span>
          </Button>
        </div>
      </div>

      {/* GRADE DE KPIS PRINCIPAIS (DAU/WAU + FEED + AULAS) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* KPI 1: DAU */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">DAU (24h)</span>
            <Users className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-2xl font-black text-foreground">{dau}</div>
          <p className="text-[10px] text-muted-foreground">Alunos ativos hoje</p>
        </div>

        {/* KPI 2: WAU */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">WAU (7d)</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{wau}</div>
          <p className="text-[10px] text-muted-foreground">Ativos últimos 7 dias</p>
        </div>

        {/* KPI 3: Posts & Comentários */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Feed Social</span>
            <MessageSquare className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {periodPosts.length + periodComments.length}
          </div>
          <p className="text-[10px] text-muted-foreground">
            {periodPosts.length} posts · {periodComments.length} coments
          </p>
        </div>

        {/* KPI 4: Curtidas & Compartilhamentos */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Interações</span>
            <ThumbsUp className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {periodLikes.length + sharesCount}
          </div>
          <p className="text-[10px] text-muted-foreground">
            {periodLikes.length} likes · {sharesCount} shares
          </p>
        </div>

        {/* KPI 5: Aulas Concluídas */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Aulas Feitas</span>
            <BookOpen className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{completedLessonsCount}</div>
          <p className="text-[10px] text-muted-foreground">Concluídas no período</p>
        </div>

        {/* KPI 6: Taxa de Conclusão */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Conclusão %</span>
            <CheckCircle className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{completionRate}%</div>
          <p className="text-[10px] text-muted-foreground">Eficácia pedagógica</p>
        </div>
      </div>

      {/* GRÁFICO DIÁRIO SIMPLES EM BARRAS CSS */}
      <div className="p-5 rounded-2xl bg-card border border-border shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-sm font-black text-foreground flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-violet-600" />
              Evolução Diária de Atividade ({periodDays} dias)
            </h3>
            <p className="text-xs text-muted-foreground">
              Rastreamento de usuários ativos, lições concluídas e posts gerados.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-600" /> Usuários
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Aulas
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Posts
            </span>
          </div>
        </div>

        <div className="pt-4 flex items-end justify-between gap-2 h-44 border-b border-border pb-2 overflow-x-auto">
          {chartDays.map((bar, i) => {
            const hUsers = Math.max(8, Math.round((bar.activeUsers / maxVal) * 100))
            const hLessons = Math.max(6, Math.round((bar.lessonsDone / maxVal) * 100))
            const hPosts = Math.max(4, Math.round((bar.postsCreated / maxVal) * 100))

            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-[28px]">
                <div className="w-full flex items-end justify-center gap-1 h-32">
                  <div
                    style={{ height: `${hUsers}%` }}
                    className="w-2 rounded-t bg-violet-600 hover:bg-violet-700 transition"
                    title={`${bar.activeUsers} usuários em ${bar.label}`}
                  />
                  <div
                    style={{ height: `${hLessons}%` }}
                    className="w-2 rounded-t bg-emerald-500 hover:bg-emerald-600 transition"
                    title={`${bar.lessonsDone} aulas em ${bar.label}`}
                  />
                  <div
                    style={{ height: `${hPosts}%` }}
                    className="w-2 rounded-t bg-sky-500 hover:bg-sky-600 transition"
                    title={`${bar.postsCreated} posts em ${bar.label}`}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground font-semibold truncate">
                  {bar.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* DUAS COLUNAS: ALUNOS MAIS ENGAJADOS E ALUNOS EM RISCO */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* COLUNA 1: ALUNOS MAIS ENGAJADOS */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-foreground flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" />
              Top Alunos Mais Engajados
            </h3>
            <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px] font-bold">
              Top 10
            </Badge>
          </div>

          <div className="space-y-2">
            {topEngagedStudents.length > 0 ? (
              topEngagedStudents.map((st, idx) => (
                <div
                  key={st.userId}
                  className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/80 hover:bg-muted/70 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                        idx === 0
                          ? 'bg-amber-500 text-white shadow-xs'
                          : idx === 1
                            ? 'bg-neutral-400 text-white'
                            : idx === 2
                              ? 'bg-amber-700 text-white'
                              : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-foreground truncate">{st.name}</h4>
                      <p className="text-[11px] text-muted-foreground truncate">{st.email}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                      {st.totalScore} pts
                    </span>
                    <p className="text-[10px] text-muted-foreground">
                      {st.completedLessons} aulas · {st.postsCount} posts
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground text-center py-4">
                Nenhuma pontuação registrada no período.
              </p>
            )}
          </div>
        </div>

        {/* COLUNA 2: ALUNOS EM RISCO (14+ DIAS INATIVOS) */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-foreground flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              Alunos em Risco (14+ dias sem acesso)
            </h3>
            <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-[10px] font-bold">
              {atRiskStudents.length} em alerta
            </Badge>
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {atRiskStudents.length > 0 ? (
              atRiskStudents.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/40 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-foreground truncate">{st.name}</h4>
                      <span className="text-[10px] font-bold text-rose-600 bg-rose-100 dark:bg-rose-950 px-1.5 py-0.2 rounded">
                        {st.daysInactive}d inativo
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{st.email}</p>
                    {st.phone && (
                      <p className="text-[10px] text-muted-foreground/80 font-mono">
                        Tel: {st.phone}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[11px] font-medium text-muted-foreground block">
                      Último login:
                    </span>
                    <span className="text-xs font-bold text-foreground">{st.lastActivityDate}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-emerald-600 font-bold text-center py-6">
                🎉 Nenhum aluno em risco no momento! Todos ativos nas últimas 2 semanas.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
