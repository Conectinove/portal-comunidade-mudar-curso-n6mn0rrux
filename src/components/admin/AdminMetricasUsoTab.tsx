import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Users,
  Activity,
  MessageSquare,
  FileText,
  Calendar,
  Sparkles,
  TrendingUp,
  RefreshCw,
  Award,
  Clock,
  Layers,
  BarChart3,
  CheckCircle2,
  Keyboard,
  Shield,
  UserCheck,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'

export interface UsageKpis {
  totalUsers: number
  activeUsers7d: number
  totalPosts: number
  posts7d: number
  totalChatMessages: number
  totalTypingSessions: number
  totalEditorDocs: number
  totalEvents: number
}

export interface DayData {
  date: string // YYYY-MM-DD
  dayLabel: string // DD/MM
  actions: number
  posts: number
  chats: number
}

export interface ActiveUserRank {
  id: string
  name: string
  email: string
  role: string
  avatar?: string
  actionsCount: number
  postsCount: number
  chatsCount: number
  typingsCount: number
}

export interface RecentAction {
  id: string
  type: 'post' | 'chat' | 'typing' | 'document' | 'event' | 'user'
  title: string
  userName: string
  userEmail?: string
  created: string
  details?: string
}

export function AdminMetricasUsoTab() {
  const [loading, setLoading] = useState(true)
  const [kpis, setKpis] = useState<UsageKpis>({
    totalUsers: 0,
    activeUsers7d: 0,
    totalPosts: 0,
    posts7d: 0,
    totalChatMessages: 0,
    totalTypingSessions: 0,
    totalEditorDocs: 0,
    totalEvents: 0,
  })

  const [dailyData30d, setDailyData30d] = useState<DayData[]>([])
  const [topUsers, setTopUsers] = useState<ActiveUserRank[]>([])
  const [recentActions, setRecentActions] = useState<RecentAction[]>([])

  const loadMetrics = useCallback(async () => {
    setLoading(true)
    try {
      const now = new Date()
      const d7 = new Date()
      d7.setDate(now.getDate() - 7)
      const d30 = new Date()
      d30.setDate(now.getDate() - 30)

      const cutoff7d = d7.toISOString()
      const cutoff30d = d30.toISOString()

      // Consultar coleções reais do PocketBase
      const [usersRes, postsRes, chatRes, typingRes, docsRes, eventsRes] = await Promise.allSettled(
        [
          pb.collection('users').getFullList({
            fields: 'id,name,email,role,updated,created,avatar',
            requestKey: null,
          }),
          pb.collection('posts').getFullList({
            fields: 'id,title,user,created',
            sort: '-created',
            requestKey: null,
          }),
          pb.collection('live_room_messages').getFullList({
            fields: 'id,user,message,created',
            sort: '-created',
            requestKey: null,
          }),
          pb.collection('typing_history').getFullList({
            fields: 'id,user,wpm,accuracy,created',
            sort: '-created',
            requestKey: null,
          }),
          pb.collection('editor_documents').getFullList({
            fields: 'id,title,user,created',
            sort: '-created',
            requestKey: null,
          }),
          pb.collection('engagement_events').getFullList({
            fields: 'id,user,event_type,created',
            sort: '-created',
            requestKey: null,
          }),
        ],
      )

      const rawUsers = usersRes.status === 'fulfilled' ? usersRes.value : []
      const rawPosts = postsRes.status === 'fulfilled' ? postsRes.value : []
      const rawChat = chatRes.status === 'fulfilled' ? chatRes.value : []
      const rawTyping = typingRes.status === 'fulfilled' ? typingRes.value : []
      const rawDocs = docsRes.status === 'fulfilled' ? docsRes.value : []
      const rawEvents = eventsRes.status === 'fulfilled' ? eventsRes.value : []

      // Mapeamento de usuários para exibição de nomes
      const userMap = new Map<
        string,
        { name: string; email: string; role: string; avatar?: string }
      >()
      rawUsers.forEach((u: any) => {
        userMap.set(u.id, {
          name: u.name || u.email?.split('@')[0] || 'Usuário',
          email: u.email || '',
          role: u.role || 'aluno',
          avatar: u.avatar,
        })
      })

      // Usuários ativos nos últimos 7 dias: quem teve created/updated nos últimos 7d,
      // ou gerou post, chat ou digitação nos últimos 7d
      const activeUserIds7d = new Set<string>()
      rawUsers.forEach((u: any) => {
        const uDate = u.updated || u.created
        if (uDate && new Date(uDate).getTime() >= d7.getTime()) {
          activeUserIds7d.add(u.id)
        }
      })
      rawPosts.forEach((p: any) => {
        if (p.created && new Date(p.created).getTime() >= d7.getTime() && p.user) {
          activeUserIds7d.add(p.user)
        }
      })
      rawChat.forEach((c: any) => {
        if (c.created && new Date(c.created).getTime() >= d7.getTime() && c.user) {
          activeUserIds7d.add(c.user)
        }
      })
      rawTyping.forEach((t: any) => {
        if (t.created && new Date(t.created).getTime() >= d7.getTime() && t.user) {
          activeUserIds7d.add(t.user)
        }
      })

      const posts7dCount = rawPosts.filter(
        (p: any) => p.created && new Date(p.created).getTime() >= d7.getTime(),
      ).length

      // KPIs consolidados
      setKpis({
        totalUsers: rawUsers.length,
        activeUsers7d: activeUserIds7d.size,
        totalPosts: rawPosts.length,
        posts7d: posts7dCount,
        totalChatMessages: rawChat.length,
        totalTypingSessions: rawTyping.length,
        totalEditorDocs: rawDocs.length,
        totalEvents: rawEvents.length,
      })

      // Montagem da agregação diária dos últimos 30 dias
      const daysMap = new Map<string, { actions: number; posts: number; chats: number }>()
      for (let i = 29; i >= 0; i--) {
        const day = new Date()
        day.setDate(now.getDate() - i)
        const key = day.toISOString().slice(0, 10)
        daysMap.set(key, { actions: 0, posts: 0, chats: 0 })
      }

      const incrementDay = (isoDate: string, isPost = false, isChat = false) => {
        if (!isoDate) return
        const key = isoDate.slice(0, 10)
        const cur = daysMap.get(key)
        if (cur) {
          cur.actions += 1
          if (isPost) cur.posts += 1
          if (isChat) cur.chats += 1
        }
      }

      rawPosts.forEach((p: any) => incrementDay(p.created, true, false))
      rawChat.forEach((c: any) => incrementDay(c.created, false, true))
      rawTyping.forEach((t: any) => incrementDay(t.created, false, false))
      rawDocs.forEach((d: any) => incrementDay(d.created, false, false))
      rawEvents.forEach((e: any) => incrementDay(e.created, false, false))

      const daysArr: DayData[] = Array.from(daysMap.entries()).map(([dateStr, counts]) => {
        const parts = dateStr.split('-')
        const dayLabel = `${parts[2]}/${parts[1]}`
        return {
          date: dateStr,
          dayLabel,
          actions: counts.actions,
          posts: counts.posts,
          chats: counts.chats,
        }
      })
      setDailyData30d(daysArr)

      // Top 10 usuários mais ativos (posts + chats + sessões de digitação)
      const userCounts = new Map<
        string,
        { posts: number; chats: number; typings: number; total: number }
      >()

      const incUser = (userId: string, category: 'posts' | 'chats' | 'typings') => {
        if (!userId) return
        const cur = userCounts.get(userId) || { posts: 0, chats: 0, typings: 0, total: 0 }
        cur[category] += 1
        cur.total += 1
        userCounts.set(userId, cur)
      }

      rawPosts.forEach((p: any) => incUser(p.user, 'posts'))
      rawChat.forEach((c: any) => incUser(c.user, 'chats'))
      rawTyping.forEach((t: any) => incUser(t.user, 'typings'))

      const ranked: ActiveUserRank[] = Array.from(userCounts.entries())
        .map(([userId, counts]) => {
          const uInfo = userMap.get(userId) || {
            name: 'Usuário',
            email: 'Sem e-mail',
            role: 'aluno',
          }
          return {
            id: userId,
            name: uInfo.name,
            email: uInfo.email,
            role: uInfo.role,
            avatar: uInfo.avatar,
            actionsCount: counts.total,
            postsCount: counts.posts,
            chatsCount: counts.chats,
            typingsCount: counts.typings,
          }
        })
        .sort((a, b) => b.actionsCount - a.actionsCount)
        .slice(0, 10)

      setTopUsers(ranked)

      // Tabela das últimas 20 ações no portal
      const allActions: RecentAction[] = []

      rawPosts.slice(0, 15).forEach((p: any) => {
        const u = userMap.get(p.user)
        allActions.push({
          id: `post-${p.id}`,
          type: 'post',
          title: p.title ? `Post: "${p.title.slice(0, 45)}..."` : 'Novo post na comunidade',
          userName: u?.name || 'Membro da Comunidade',
          userEmail: u?.email,
          created: p.created,
          details: 'Publicação no feed social',
        })
      })

      rawChat.slice(0, 15).forEach((c: any) => {
        const u = userMap.get(c.user)
        allActions.push({
          id: `chat-${c.id}`,
          type: 'chat',
          title: c.message
            ? `Mensagem: "${c.message.slice(0, 40)}..."`
            : 'Mensagem no chat ao vivo',
          userName: u?.name || 'Aluno',
          userEmail: u?.email,
          created: c.created,
          details: 'Chat da sala ao vivo',
        })
      })

      rawTyping.slice(0, 15).forEach((t: any) => {
        const u = userMap.get(t.user)
        allActions.push({
          id: `typing-${t.id}`,
          type: 'typing',
          title: `Sessão de Digitação: ${t.wpm || 0} WPM (${t.accuracy || 100}% precisão)`,
          userName: u?.name || 'Praticante',
          userEmail: u?.email,
          created: t.created,
          details: 'Laboratório de Digitação',
        })
      })

      rawDocs.slice(0, 10).forEach((d: any) => {
        const u = userMap.get(d.user)
        allActions.push({
          id: `doc-${d.id}`,
          type: 'document',
          title: d.title ? `Documento: "${d.title.slice(0, 40)}"` : 'Documento no editor',
          userName: u?.name || 'Autor',
          userEmail: u?.email,
          created: d.created,
          details: 'Editor Avançado de Textos',
        })
      })

      allActions.sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime())
      setRecentActions(allActions.slice(0, 20))
    } catch (err) {
      console.error('Erro ao calcular métricas de uso:', err)
      toast.error('Erro ao carregar agregações de métricas de uso.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadMetrics()
  }, [loadMetrics])

  // Cálculo para o gráfico SVG de 30 dias
  const maxActionsIn30d = useMemo(() => {
    const maxVal = Math.max(...dailyData30d.map((d) => d.actions), 1)
    return maxVal
  }, [dailyData30d])

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Aba */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-violet-700 via-indigo-700 to-purple-800 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-black uppercase tracking-wider text-indigo-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Estatísticas Globais da Plataforma
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Métricas de Uso da Plataforma
          </h2>
          <p className="text-xs sm:text-sm text-indigo-100 max-w-2xl leading-relaxed">
            Consolidação em tempo real das coleções PocketBase: usuários ativos, engajamento social,
            digitação, mensagens de chat e documentos do editor.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadMetrics()}
            disabled={loading}
            className="bg-white/10 hover:bg-white/20 text-white border-white/25 text-xs font-bold rounded-xl h-10 gap-1.5 backdrop-blur-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar Dados
          </Button>
        </div>
      </div>

      {/* Cards de Métricas Agregadas */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Usuários Totais</span>
              <Users className="h-4 w-4 text-violet-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1 tabular-nums">
              {kpis.totalUsers}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
              <strong>{kpis.activeUsers7d}</strong> ativos nos últimos 7 dias
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Posts na Comunidade</span>
              <FileText className="h-4 w-4 text-indigo-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1 tabular-nums">
              {kpis.totalPosts}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
              <strong>{kpis.posts7d}</strong> post(s) nos últimos 7 dias
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Mensagens de Chat</span>
              <MessageSquare className="h-4 w-4 text-purple-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1 tabular-nums">
              {kpis.totalChatMessages}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground">
              Histórico das salas de aula ao vivo
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Sessões de Digitação</span>
              <Keyboard className="h-4 w-4 text-pink-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1">
              {kpis.totalTypingSessions}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground">
              Treinos concluídos no TypingLab
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Documentos Criados</span>
              <Layers className="h-4 w-4 text-amber-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1">
              {kpis.totalEditorDocs}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground">
              Arquivos salvos no Editor Avançado
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Eventos de Engajamento</span>
              <Activity className="h-4 w-4 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1">
              {kpis.totalEvents}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground">
              Interações, cliques e metas concluídas
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs col-span-2 sm:col-span-1 lg:col-span-2">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Taxa de Atividade Semanal</span>
              <BarChart3 className="h-4 w-4 text-violet-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1">
              {kpis.totalUsers > 0
                ? `${Math.round((kpis.activeUsers7d / kpis.totalUsers) * 100)}%`
                : '0%'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground">
              Percentual da base total com atividade registrada nos últimos 7 dias
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico SVG de Barras Próprio: Atividade dos Últimos 30 Dias */}
      <Card className="rounded-3xl border-violet-100 dark:border-violet-900/40 bg-card shadow-xs">
        <CardHeader className="p-5 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-black flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-violet-600" />
                Atividade Diária no Portal (Últimos 30 Dias)
              </CardTitle>
              <CardDescription className="text-xs">
                Volume consolidado de ações (posts, mensagens de chat, treinos e eventos) dia a dia
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-violet-600 border-violet-300 text-[11px]">
              SVG Nativo
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-5 pt-0">
          <div className="w-full overflow-x-auto pb-2">
            <div className="min-w-[680px] h-56 flex flex-col justify-end pt-4">
              <div className="flex-1 flex items-end gap-1.5 px-2 border-b border-border/60">
                {dailyData30d.map((day, idx) => {
                  const heightPercent =
                    maxActionsIn30d > 0
                      ? Math.max(6, Math.round((day.actions / maxActionsIn30d) * 100))
                      : 6
                  return (
                    <div
                      key={day.date}
                      className="flex-1 flex flex-col items-center justify-end h-full group relative"
                    >
                      {/* Tooltip hover */}
                      <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground text-[10px] font-bold px-2 py-1 rounded-md shadow-md pointer-events-none whitespace-nowrap z-20 border border-border">
                        {day.dayLabel}: {day.actions} ação(ões) ({day.posts} posts, {day.chats}{' '}
                        chats)
                      </div>

                      {/* Barra SVG/CSS */}
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full rounded-t-sm transition-all duration-200 group-hover:brightness-110 ${
                          day.actions > 0
                            ? 'bg-gradient-to-t from-violet-600 to-indigo-500'
                            : 'bg-muted/40'
                        }`}
                      />

                      {/* Legenda do Dia (a cada 3 dias para não poluir) */}
                      <span className="text-[9px] text-muted-foreground mt-1.5 select-none">
                        {idx % 3 === 0 ? day.dayLabel : ''}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-3 px-2">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-violet-600 inline-block" />
                  Ações registradas por dia
                </span>
                <span>
                  Pico no período: <strong>{maxActionsIn30d} ações</strong>
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid: Top 10 Usuários Mais Ativos & Tabela das Últimas Ações */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 10 Usuários Mais Ativos */}
        <Card className="rounded-3xl border-violet-100 dark:border-violet-900/40 bg-card shadow-xs">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              Top 10 Usuários Mais Ativos
            </CardTitle>
            <CardDescription className="text-xs">
              Membros com maior soma de interações (posts, chats e digitação)
            </CardDescription>
          </CardHeader>

          <CardContent className="p-5 pt-0">
            {topUsers.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                Nenhum usuário com atividades registradas até o momento.
              </div>
            ) : (
              <div className="space-y-2.5">
                {topUsers.map((u, rank) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-2xl bg-muted/20 border border-border/50 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${
                          rank === 0
                            ? 'bg-amber-500 text-white'
                            : rank === 1
                              ? 'bg-slate-300 dark:bg-slate-700 text-foreground'
                              : rank === 2
                                ? 'bg-amber-700 text-white'
                                : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        #{rank + 1}
                      </span>
                      <div>
                        <p className="font-bold text-foreground leading-snug">{u.name}</p>
                        <p className="text-[10px] text-muted-foreground">{u.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-right">
                      <div className="text-[11px]">
                        <span className="font-black text-violet-600 dark:text-violet-400">
                          {u.actionsCount}
                        </span>{' '}
                        <span className="text-[10px] text-muted-foreground">ações</span>
                      </div>
                      <Badge variant="outline" className="text-[9px] uppercase px-1.5 py-0">
                        {u.role}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabela das Últimas Ações Registradas */}
        <Card className="rounded-3xl border-violet-100 dark:border-violet-900/40 bg-card shadow-xs">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Clock className="h-5 w-5 text-indigo-500" />
              Últimas Ações no Portal
            </CardTitle>
            <CardDescription className="text-xs">
              Feed das 20 atividades mais recentes em todas as frentes da plataforma
            </CardDescription>
          </CardHeader>

          <CardContent className="p-5 pt-0">
            {recentActions.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                Nenhuma ação recente registrada no sistema.
              </div>
            ) : (
              <div className="max-h-[460px] overflow-y-auto space-y-2 pr-1">
                {recentActions.map((action) => (
                  <div
                    key={action.id}
                    className="p-3 rounded-2xl bg-muted/20 border border-border/50 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[9px] uppercase font-bold px-1.5 py-0 ${
                            action.type === 'post'
                              ? 'text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/40'
                              : action.type === 'chat'
                                ? 'text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-500/40'
                                : action.type === 'typing'
                                  ? 'text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-500/40'
                                  : 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/40'
                          }`}
                        >
                          {action.type}
                        </Badge>
                        <span className="font-bold text-foreground line-clamp-1">
                          {action.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Por <strong>{action.userName}</strong> · {action.details}
                      </p>
                    </div>

                    <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0">
                      {new Date(action.created).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default AdminMetricasUsoTab
