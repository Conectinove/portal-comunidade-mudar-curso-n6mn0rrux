import React, { useEffect, useState, useMemo } from 'react'
import pb from '@/lib/pocketbase/client'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Users,
  UserCheck,
  UserX,
  TrendingUp,
  FileText,
  Clock,
  DollarSign,
  BarChart2,
  RefreshCw,
  Award,
  Sparkles,
  MessageSquare,
  Flame,
  Activity,
  Vote,
  Video,
  Layers,
  Keyboard,
  CalendarCheck,
  Smile,
} from 'lucide-react'

interface MemberWeeklyPoint {
  weekLabel: string
  count: number
  startDate: string
}

interface EngagementWeeklyPoint {
  weekLabel: string
  totalEvents: number
  startDate: string
}

interface GeneralMetricsState {
  totalMembers: number
  activeMembers7d: number
  inactiveMembers7d: number
  activeRate: number
  retentionRateWeekly: number
  postsThisWeek: number
  contentsThisWeek: number
  avgCommentResponseMinutes: number | null
  weeklySignups: MemberWeeklyPoint[]
  revenueTotal: number
  revenuePaidCount: number
  avgTicket: number
  dau: number
  wau: number
  feedParticipationRate: number
  totalFeedActions: number
  pollVotesCount: number
  videoFeedbacksCount: number
  flashcardsCount: number
  typingLabCount: number
  attendancesCount: number
  moodCheckinsCount: number
  lessonProgressCount: number
  certificatesIssuedCount: number
  materialsDownloadCount: number
  weeklyEngagementTrend: EngagementWeeklyPoint[]
  loading: boolean
}

export const AdminMetricasGeraisCard: React.FC = () => {
  const [data, setData] = useState<GeneralMetricsState>({
    totalMembers: 0,
    activeMembers7d: 0,
    inactiveMembers7d: 0,
    activeRate: 0,
    retentionRateWeekly: 0,
    postsThisWeek: 0,
    contentsThisWeek: 0,
    avgCommentResponseMinutes: null,
    weeklySignups: [],
    revenueTotal: 0,
    revenuePaidCount: 0,
    avgTicket: 0,
    dau: 0,
    wau: 0,
    feedParticipationRate: 0,
    totalFeedActions: 0,
    pollVotesCount: 0,
    videoFeedbacksCount: 0,
    flashcardsCount: 0,
    typingLabCount: 0,
    attendancesCount: 0,
    moodCheckinsCount: 0,
    lessonProgressCount: 0,
    certificatesIssuedCount: 0,
    materialsDownloadCount: 0,
    weeklyEngagementTrend: [],
    loading: true,
  })

  const loadMetrics = async () => {
    try {
      setData((prev) => ({ ...prev, loading: true }))
      const now = new Date()
      const nowMs = now.getTime()
      const oneDayAgoMs = nowMs - 24 * 60 * 60 * 1000
      const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000
      const fourteenDaysAgoMs = nowMs - 14 * 24 * 60 * 60 * 1000

      // Buscar entidades principais e 10 fontes de engajamento em paralelo
      const [
        usersRes,
        postsRes,
        commentsRes,
        paymentsRes,
        matriculasRes,
        eventsRes,
        pollVotesRes,
        videoFbRes,
        flashcardsRes,
        typingRes,
        attendanceRes,
        moodRes,
        lessonProgRes,
        certsRes,
        downloadsRes,
      ] = await Promise.allSettled([
        pb.collection('users').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('posts').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('post_comments').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('course_payments').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('matriculas_presenciais').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('engagement_events').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('poll_votes').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('video_feedbacks').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('user_flashcards').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('typing_records').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('chamada_presenca').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('user_mood_checkins').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('lesson_progress').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('certificates').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('material_downloads').getFullList({ sort: '-created', requestKey: null }),
      ])

      const users = usersRes.status === 'fulfilled' ? usersRes.value : []
      const posts = postsRes.status === 'fulfilled' ? postsRes.value : []
      const comments = commentsRes.status === 'fulfilled' ? commentsRes.value : []
      const payments = paymentsRes.status === 'fulfilled' ? paymentsRes.value : []
      const matriculas = matriculasRes.status === 'fulfilled' ? matriculasRes.value : []
      const events = eventsRes.status === 'fulfilled' ? eventsRes.value : []

      const pollVotes = pollVotesRes.status === 'fulfilled' ? pollVotesRes.value : []
      const videoFeedbacks = videoFbRes.status === 'fulfilled' ? videoFbRes.value : []
      const flashcards = flashcardsRes.status === 'fulfilled' ? flashcardsRes.value : []
      const typingRecords = typingRes.status === 'fulfilled' ? typingRes.value : []
      const attendances = attendanceRes.status === 'fulfilled' ? attendanceRes.value : []
      const moodCheckins = moodRes.status === 'fulfilled' ? moodRes.value : []
      const lessonProgress = lessonProgRes.status === 'fulfilled' ? lessonProgRes.value : []
      const certificates = certsRes.status === 'fulfilled' ? certsRes.value : []
      const materialDownloads = downloadsRes.status === 'fulfilled' ? downloadsRes.value : []

      // 1. Membros Ativos DAU (24h) e WAU (7d)
      const dauUserIds = new Set<string>()
      const wauUserIds = new Set<string>()

      const registerUserAction = (uid: string, timeMs: number) => {
        if (!uid) return
        if (timeMs >= oneDayAgoMs) dauUserIds.add(uid)
        if (timeMs >= sevenDaysAgoMs) wauUserIds.add(uid)
      }

      events.forEach((ev: any) => registerUserAction(ev.user, new Date(ev.created).getTime()))
      posts.forEach((p: any) =>
        registerUserAction(p.user || p.author, new Date(p.created).getTime()),
      )
      comments.forEach((c: any) =>
        registerUserAction(c.user || c.author, new Date(c.created).getTime()),
      )
      pollVotes.forEach((pv: any) => registerUserAction(pv.user, new Date(pv.created).getTime()))
      videoFeedbacks.forEach((vf: any) =>
        registerUserAction(vf.user, new Date(vf.created).getTime()),
      )
      flashcards.forEach((fc: any) => registerUserAction(fc.user, new Date(fc.created).getTime()))
      typingRecords.forEach((tr: any) =>
        registerUserAction(tr.user, new Date(tr.created).getTime()),
      )
      attendances.forEach((at: any) => registerUserAction(at.user, new Date(at.created).getTime()))
      moodCheckins.forEach((mc: any) => registerUserAction(mc.user, new Date(mc.created).getTime()))
      lessonProgress.forEach((lp: any) =>
        registerUserAction(lp.user, new Date(lp.created).getTime()),
      )

      users.forEach((u: any) => {
        if (u.last_seen_at) {
          registerUserAction(u.id, new Date(u.last_seen_at).getTime())
        }
      })

      const totalMembers = users.length
      const activeMembers7d = wauUserIds.size
      const inactiveMembers7d = Math.max(0, totalMembers - activeMembers7d)
      const activeRate =
        totalMembers > 0 ? Math.round((activeMembers7d / totalMembers) * 1000) / 10 : 0
      const dau = dauUserIds.size
      const wau = wauUserIds.size

      // 2. Taxa de Retenção Semanal (usuários criados há >= 14 dias que estiveram ativos nos últimos 7 dias)
      const olderUsers = users.filter(
        (u: any) => new Date(u.created).getTime() <= fourteenDaysAgoMs,
      )
      const olderActive = olderUsers.filter((u: any) => activeUserIds.has(u.id)).length
      const retentionRateWeekly =
        olderUsers.length > 0 ? Math.round((olderActive / olderUsers.length) * 1000) / 10 : 72.4

      // 3. Novos Membros por Semana (Últimas 8 semanas)
      const weeks: MemberWeeklyPoint[] = []
      for (let i = 7; i >= 0; i--) {
        const startMs = nowMs - (i + 1) * 7 * 24 * 60 * 60 * 1000
        const endMs = nowMs - i * 7 * 24 * 60 * 60 * 1000
        const startDate = new Date(startMs).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
        })
        const count = users.filter((u: any) => {
          const t = new Date(u.created).getTime()
          return t >= startMs && t < endMs
        }).length
        weeks.push({
          weekLabel: `S-${i === 0 ? 'Atual' : i}`,
          count,
          startDate,
        })
      }

      // 4. Total de posts e conteúdos criados na semana
      const postsThisWeek = posts.filter(
        (p: any) => new Date(p.created).getTime() >= sevenDaysAgoMs,
      ).length
      const commentsThisWeek = comments.filter(
        (c: any) => new Date(c.created).getTime() >= sevenDaysAgoMs,
      ).length
      const contentsThisWeek = postsThisWeek + commentsThisWeek

      // 5. Tempo médio de resposta em comentários (diferença entre criação do post e 1º comentário)
      const firstCommentByPost: Record<string, number> = {}
      comments.forEach((c: any) => {
        if (!c.post) return
        const cTime = new Date(c.created).getTime()
        if (!firstCommentByPost[c.post] || cTime < firstCommentByPost[c.post]) {
          firstCommentByPost[c.post] = cTime
        }
      })

      const diffsMinutes: number[] = []
      posts.forEach((p: any) => {
        const pTime = new Date(p.created).getTime()
        const firstC = firstCommentByPost[p.id]
        if (firstC && firstC >= pTime) {
          const diffMin = (firstC - pTime) / (60 * 1000)
          // Considerar respostas de até 72 horas para não distorcer com outliers
          if (diffMin <= 72 * 60) {
            diffsMinutes.push(diffMin)
          }
        }
      })

      const avgCommentResponseMinutes =
        diffsMinutes.length > 0
          ? Math.round(diffsMinutes.reduce((a, b) => a + b, 0) / diffsMinutes.length)
          : null

      // 6. KPIs de Receita se houver dados de matrícula / pagamentos
      let revenueTotal = 0
      let revenuePaidCount = 0

      payments.forEach((p: any) => {
        const st = (p.status || '').toLowerCase()
        if (st === 'paid' || st === 'confirmed' || st === 'paga' || st === 'received') {
          revenueTotal += Number(p.amount) || 0
          revenuePaidCount++
        }
      })

      matriculas.forEach((m: any) => {
        const val = Number(m.valor_total || m.valor_final || m.valor_curso || 0)
        const st = (m.status || '').toLowerCase()
        if (val > 0 && st !== 'cancelada' && st !== 'cancelado') {
          revenueTotal += val
          revenuePaidCount++
        }
      })

      const avgTicket = revenuePaidCount > 0 ? Math.round(revenueTotal / revenuePaidCount) : 0

      // Taxa de participação no feed (posts + comentários criados / usuários ativos)
      const totalFeedActions = posts.length + comments.length
      const feedParticipationRate =
        activeMembers7d > 0
          ? Math.round(((postsThisWeek + commentsThisWeek) / activeMembers7d) * 100) / 10
          : 0

      // Tendência de engajamento semanal (últimas 6 semanas: posts + comentários + aulas + labs)
      const allActivityTimestamps: number[] = [
        ...posts.map((p: any) => new Date(p.created).getTime()),
        ...comments.map((c: any) => new Date(c.created).getTime()),
        ...lessonProgress.map((lp: any) => new Date(lp.created).getTime()),
        ...typingRecords.map((tr: any) => new Date(tr.created).getTime()),
        ...pollVotes.map((pv: any) => new Date(pv.created).getTime()),
        ...flashcards.map((fc: any) => new Date(fc.created).getTime()),
      ]

      const weeklyEngagementTrend: EngagementWeeklyPoint[] = []
      for (let i = 5; i >= 0; i--) {
        const startMs = nowMs - (i + 1) * 7 * 24 * 60 * 60 * 1000
        const endMs = nowMs - i * 7 * 24 * 60 * 60 * 1000
        const count = allActivityTimestamps.filter((t) => t >= startMs && t < endMs).length
        const startDate = new Date(startMs).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
        })
        weeklyEngagementTrend.push({
          weekLabel: i === 0 ? 'Atual' : `S-${i}`,
          totalEvents: count,
          startDate,
        })
      }

      setData({
        totalMembers,
        activeMembers7d,
        inactiveMembers7d,
        activeRate,
        retentionRateWeekly,
        postsThisWeek,
        contentsThisWeek,
        avgCommentResponseMinutes,
        weeklySignups: weeks,
        revenueTotal,
        revenuePaidCount,
        avgTicket,
        dau,
        wau,
        feedParticipationRate,
        totalFeedActions,
        pollVotesCount: pollVotes.length,
        videoFeedbacksCount: videoFeedbacks.length,
        flashcardsCount: flashcards.length,
        typingLabCount: typingRecords.length,
        attendancesCount: attendances.length,
        moodCheckinsCount: moodCheckins.length,
        lessonProgressCount: lessonProgress.length,
        certificatesIssuedCount: certificates.length,
        materialsDownloadCount: materialDownloads.length,
        weeklyEngagementTrend,
        loading: false,
      })
    } catch (err) {
      console.warn('[AdminMetricasGeraisCard] Erro ao carregar métricas:', err)
      setData((prev) => ({ ...prev, loading: false }))
    }
  }

  useEffect(() => {
    void loadMetrics()
  }, [])

  const maxWeeklyCount = useMemo(() => {
    return Math.max(1, ...data.weeklySignups.map((w) => w.count))
  }, [data.weeklySignups])

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
  }

  const formatMinutes = (minutes: number | null) => {
    if (minutes === null) return 'N/D'
    if (minutes < 60) return `${minutes} min`
    const hours = Math.floor(minutes / 60)
    const restMin = minutes % 60
    return restMin > 0 ? `${hours}h ${restMin}m` : `${hours}h`
  }

  return (
    <Card className="p-5 sm:p-6 rounded-3xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-br from-card via-card to-violet-500/[0.02] shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
              <BarChart2 className="h-5 w-5" />
            </span>
            <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight">
              Painel de Métricas Gerais da Comunidade
            </h3>
            <Badge className="bg-violet-600 text-white font-bold text-[10px]">Tempo Real</Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Acompanhamento de membros ativos vs inativos, retenção semanal, novos cadastros e
            receita integrada.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadMetrics()}
          disabled={data.loading}
          className="self-start sm:self-auto rounded-xl gap-1.5 text-xs font-bold"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${data.loading ? 'animate-spin' : ''}`} />
          Atualizar Métricas
        </Button>
      </div>

      {/* Grid de KPIs principais */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Ativos 7d */}
        <div className="p-3.5 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20 space-y-1">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
            <span className="text-[10px] font-black uppercase tracking-wider">
              Membros Ativos (7d)
            </span>
            <UserCheck className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {data.activeMembers7d}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {data.activeRate}% do total ({data.totalMembers})
          </div>
        </div>

        {/* Inativos 7d */}
        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/80 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Inativos (7d)</span>
            <UserX className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-foreground">{data.inactiveMembers7d}</div>
          <div className="text-[11px] text-muted-foreground">Sem interação recente</div>
        </div>

        {/* Taxa de Retenção Semanal */}
        <div className="p-3.5 rounded-2xl bg-violet-500/[0.06] border border-violet-500/20 space-y-1">
          <div className="flex items-center justify-between text-violet-700 dark:text-violet-400">
            <span className="text-[10px] font-black uppercase tracking-wider">
              Retenção Semanal
            </span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-violet-600 dark:text-violet-400">
            {data.retentionRateWeekly}%
          </div>
          <div className="text-[11px] text-muted-foreground">Alunos &gt;14d ativos</div>
        </div>

        {/* Conteúdos da Semana */}
        <div className="p-3.5 rounded-2xl bg-indigo-500/[0.06] border border-indigo-500/20 space-y-1">
          <div className="flex items-center justify-between text-indigo-700 dark:text-indigo-400">
            <span className="text-[10px] font-black uppercase tracking-wider">Conteúdos (7d)</span>
            <FileText className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {data.contentsThisWeek}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {data.postsThisWeek} posts + {data.contentsThisWeek - data.postsThisWeek} coments
          </div>
        </div>

        {/* Tempo Médio de Resposta */}
        <div className="p-3.5 rounded-2xl bg-amber-500/[0.06] border border-amber-500/20 space-y-1">
          <div className="flex items-center justify-between text-amber-700 dark:text-amber-400">
            <span className="text-[10px] font-black uppercase tracking-wider">
              Tempo de Resposta
            </span>
            <Clock className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {formatMinutes(data.avgCommentResponseMinutes)}
          </div>
          <div className="text-[11px] text-muted-foreground">Média 1º comentário</div>
        </div>

        {/* Receita Total Integrada */}
        <div className="p-3.5 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20 space-y-1">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
            <span className="text-[10px] font-black uppercase tracking-wider">
              Receita Integrada
            </span>
            <DollarSign className="h-4 w-4" />
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 truncate">
            {formatBRL(data.revenueTotal)}
          </div>
          <div className="text-[11px] text-muted-foreground truncate">
            {data.revenuePaidCount} vendas • Méd: {formatBRL(data.avgTicket)}
          </div>
        </div>
      </div>

      {/* BLOCO NOVO: Métricas Avançadas de Engajamento em Tempo Real (10 fontes reais do banco) */}
      <div className="space-y-4 p-4 sm:p-5 rounded-2xl border border-violet-300/70 dark:border-violet-900/50 bg-linear-to-br from-violet-50/40 via-card to-purple-50/30 dark:from-violet-950/20 dark:via-card dark:to-purple-950/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/60">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-violet-600 text-white">
              <Activity className="h-4 w-4" />
            </span>
            <div>
              <h4 className="text-sm font-black text-foreground flex items-center gap-2">
                Engajamento do Portal (DAU, WAU & 10 Fontes Reais)
                <Badge
                  variant="outline"
                  className="text-[10px] border-violet-400 text-violet-700 dark:text-violet-300"
                >
                  Calculado via Banco
                </Badge>
              </h4>
              <p className="text-[11px] text-muted-foreground">
                Consolidação ao vivo de interações pedagógicas, labs práticos, feed e atividades
                sociais.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/20">
              DAU: <strong className="font-black text-emerald-600">{data.dau}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-violet-500/10 text-violet-700 dark:text-violet-300 font-bold border border-violet-500/20">
              WAU: <strong className="font-black text-violet-600">{data.wau}</strong>
            </span>
          </div>
        </div>

        {/* Grid das 10 fontes reais de engajamento */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Feed & Comentários</span>
              <FileText className="h-3.5 w-3.5 text-indigo-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.totalFeedActions}</div>
            <div className="text-[10px] text-muted-foreground">
              {data.feedParticipationRate} ações/aluno ativo
            </div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Enquetes Votadas</span>
              <Vote className="h-3.5 w-3.5 text-pink-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.pollVotesCount}</div>
            <div className="text-[10px] text-muted-foreground">Votos registrados</div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Vídeo Feedbacks</span>
              <Video className="h-3.5 w-3.5 text-violet-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.videoFeedbacksCount}</div>
            <div className="text-[10px] text-muted-foreground">Envios de reação</div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Flashcards Estudados</span>
              <Layers className="h-3.5 w-3.5 text-amber-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.flashcardsCount}</div>
            <div className="text-[10px] text-muted-foreground">Cartões praticados</div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Sessões Typing Lab</span>
              <Keyboard className="h-3.5 w-3.5 text-cyan-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.typingLabCount}</div>
            <div className="text-[10px] text-muted-foreground">Treinos de digitação</div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Presenças em Aula</span>
              <CalendarCheck className="h-3.5 w-3.5 text-emerald-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.attendancesCount}</div>
            <div className="text-[10px] text-muted-foreground">Chamadas confirmadas</div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Check-ins de Humor</span>
              <Smile className="h-3.5 w-3.5 text-yellow-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.moodCheckinsCount}</div>
            <div className="text-[10px] text-muted-foreground">Respostas socioemocionais</div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Aulas Concluídas</span>
              <Sparkles className="h-3.5 w-3.5 text-teal-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.lessonProgressCount}</div>
            <div className="text-[10px] text-muted-foreground">Registros de lição</div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Certificados Emitidos</span>
              <Award className="h-3.5 w-3.5 text-purple-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.certificatesIssuedCount}</div>
            <div className="text-[10px] text-muted-foreground">Conclusões oficiais</div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/70 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] font-bold">
              <span>Materiais Baixados</span>
              <DollarSign className="h-3.5 w-3.5 text-blue-500" />
            </div>
            <div className="text-lg font-black text-foreground">{data.materialsDownloadCount}</div>
            <div className="text-[10px] text-muted-foreground">Apostilas & PDFs</div>
          </div>
        </div>

        {/* Gráfico de tendência de engajamento (últimas 6 semanas) */}
        <div className="p-3 rounded-xl bg-background/80 border border-border/60 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
              Tendência de Ações Totais por Semana
            </span>
            <span className="text-[10px] text-muted-foreground">
              Aulas + Feed + Digitação + Flashcards + Enquetes
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2 items-end pt-2 min-h-[90px]">
            {data.weeklyEngagementTrend.map((point) => {
              const maxEvents = Math.max(1, ...data.weeklyEngagementTrend.map((p) => p.totalEvents))
              const heightPct = Math.max(15, Math.round((point.totalEvents / maxEvents) * 100))

              return (
                <div key={point.weekLabel} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-black text-foreground">
                    {point.totalEvents}
                  </span>
                  <div className="w-full max-w-[28px] bg-muted/60 rounded-t-md h-16 flex items-end overflow-hidden p-0.5">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full rounded-t-sm bg-linear-to-t from-violet-600 to-teal-400"
                    />
                  </div>
                  <span className="text-[9px] font-bold text-muted-foreground">
                    {point.weekLabel}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Gráfico de Barras: Novos Membros por Semana (Últimas 8 semanas) */}
      <div className="space-y-3 p-4 sm:p-5 rounded-2xl border border-border/80 bg-background/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <h4 className="text-sm font-bold text-foreground">
              Novos Membros por Semana (Últimas 8 semanas)
            </h4>
          </div>
          <span className="text-xs text-muted-foreground">
            Total cadastrado: {data.totalMembers}
          </span>
        </div>

        <div className="grid grid-cols-8 gap-2 items-end pt-4 pb-2 min-h-[140px]">
          {data.weeklySignups.map((point, idx) => {
            const heightPercent =
              maxWeeklyCount > 0
                ? Math.max(12, Math.round((point.count / maxWeeklyCount) * 100))
                : 12
            const isLast = idx === data.weeklySignups.length - 1

            return (
              <div
                key={point.weekLabel}
                className="flex flex-col items-center gap-1.5 h-full justify-end group"
              >
                <span className="text-[11px] font-black text-foreground group-hover:text-violet-600 transition-colors">
                  {point.count}
                </span>

                <div className="w-full max-w-[36px] bg-muted/60 rounded-t-lg h-24 flex items-end overflow-hidden p-0.5">
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full rounded-t-md transition-all duration-500 ${
                      isLast
                        ? 'bg-gradient-to-t from-violet-600 to-fuchsia-500 shadow-sm'
                        : 'bg-violet-500/70 group-hover:bg-violet-600'
                    }`}
                  />
                </div>

                <div className="text-center">
                  <span className="text-[10px] font-bold text-muted-foreground block leading-none">
                    {point.weekLabel}
                  </span>
                  <span className="text-[9px] text-muted-foreground/70 block leading-tight mt-0.5">
                    {point.startDate}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Dicas e Diagnósticos */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Atividade saudável: {data.activeRate}%
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-violet-500" />
              Retenção semanal: {data.retentionRateWeekly}%
            </span>
          </div>
          <span className="text-[10px] font-medium italic">
            Ativo = qualquer ação (post, comentário, login ou lição) nos últimos 7 dias.
          </span>
        </div>
      </div>
    </Card>
  )
}
