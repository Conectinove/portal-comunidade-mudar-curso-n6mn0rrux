import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  BrainCircuit,
  Heart,
  MessageSquare,
  Newspaper,
  Send,
  Trophy,
  UploadCloud,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useRealtime } from '@/hooks/use-realtime'
import pb from '@/lib/pocketbase/client'

interface RealtimeCounters {
  xpEvents: number
  xpTotal: number
  posts: number
  likes: number
  comments: number
  submissions: number
  aiRuns: number
  whatsapp: number
  lastEventAt: string | null
  lastEventLabel: string
}

const COUNTERS_RESET: RealtimeCounters = {
  xpEvents: 0,
  xpTotal: 0,
  posts: 0,
  likes: 0,
  comments: 0,
  submissions: 0,
  aiRuns: 0,
  whatsapp: 0,
  lastEventAt: null,
  lastEventLabel: '—',
}

/** Evento agregado do gráfico de XP (últimos ~20 min). */
interface XpBucket {
  label: string
  total: number
}

const XP_WINDOW_MINUTES = 20
const MAX_XP_BUCKETS = 20

/**
 * Métricas em tempo real (assinaturas PocketBase — sem reload):
 * XP, posts, curtidas, comentários, submissões, execuções de IA e WhatsApp.
 */
export function GestaoRealtimeMetricsTab() {
  const [counters, setCounters] = useState<RealtimeCounters>(COUNTERS_RESET)
  const [xpBuckets, setXpBuckets] = useState<XpBucket[]>([])
  const [connected, setConnected] = useState(false)

  // ---------- assinaturas em tempo real (cada uma incrementa seu contador) ----------
  useRealtime('xp_history', (e) => {
    if (e.action !== 'create') return
    const amount = Number((e.record as { amount?: number }).amount ?? 0)
    setConnected(true)
    setCounters((c) => ({
      ...c,
      xpEvents: c.xpEvents + 1,
      xpTotal: c.xpTotal + (Number.isFinite(amount) ? amount : 0),
      lastEventAt: new Date().toISOString(),
      lastEventLabel: `XP ${amount >= 0 ? '+' : ''}${amount}`,
    }))
    pushXpBucket(setXpBuckets, amount)
  })

  useRealtime('posts', (e) => {
    if (e.action !== 'create') return
    setConnected(true)
    setCounters((c) => ({
      ...c,
      posts: c.posts + 1,
      lastEventAt: new Date().toISOString(),
      lastEventLabel: 'Novo post no Feed',
    }))
  })

  useRealtime('post_likes', (e) => {
    if (e.action !== 'create') return
    setConnected(true)
    setCounters((c) => ({
      ...c,
      likes: c.likes + 1,
      lastEventAt: new Date().toISOString(),
      lastEventLabel: 'Nova curtida',
    }))
  })

  useRealtime('post_comments', (e) => {
    if (e.action !== 'create') return
    setConnected(true)
    setCounters((c) => ({
      ...c,
      comments: c.comments + 1,
      lastEventAt: new Date().toISOString(),
      lastEventLabel: 'Novo comentário',
    }))
  })

  useRealtime('lesson_submissions', (e) => {
    if (e.action !== 'create') return
    setConnected(true)
    setCounters((c) => ({
      ...c,
      submissions: c.submissions + 1,
      lastEventAt: new Date().toISOString(),
      lastEventLabel: 'Submissão de atividade',
    }))
  })

  useRealtime('ai_model_runs', (e) => {
    if (e.action !== 'create') return
    setConnected(true)
    setCounters((c) => ({
      ...c,
      aiRuns: c.aiRuns + 1,
      lastEventAt: new Date().toISOString(),
      lastEventLabel: 'Execução de modelo IA',
    }))
  })

  useRealtime('whatsapp_messages', (e) => {
    if (e.action !== 'create') return
    setConnected(true)
    setCounters((c) => ({
      ...c,
      whatsapp: c.whatsapp + 1,
      lastEventAt: new Date().toISOString(),
      lastEventLabel: 'Mensagem WhatsApp',
    }))
  })

  // ---------- relógio de "último evento há Xs" ----------
  const [nowTick, setNowTick] = useState(Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNowTick(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])

  const secondsSinceLastEvent = useMemo(() => {
    if (!counters.lastEventAt) return null
    return Math.max(0, Math.round((nowTick - new Date(counters.lastEventAt).getTime()) / 1000))
  }, [counters.lastEventAt, nowTick])

  // ---------- gráfico de XP (barras, últimos 20 min) ----------
  const maxBucketTotal = useMemo(() => Math.max(10, ...xpBuckets.map((b) => b.total)), [xpBuckets])

  const metricCards: Array<{
    key: keyof RealtimeCounters
    label: string
    icon: React.ReactNode
    accent: string
  }> = [
    {
      key: 'xpEvents',
      label: 'Eventos de XP',
      icon: <Trophy className="h-4 w-4" />,
      accent: 'text-amber-500',
    },
    {
      key: 'posts',
      label: 'Posts no Feed',
      icon: <Newspaper className="h-4 w-4" />,
      accent: 'text-violet-500',
    },
    {
      key: 'likes',
      label: 'Curtidas',
      icon: <Heart className="h-4 w-4" />,
      accent: 'text-rose-500',
    },
    {
      key: 'comments',
      label: 'Comentários',
      icon: <MessageSquare className="h-4 w-4" />,
      accent: 'text-sky-500',
    },
    {
      key: 'submissions',
      label: 'Submissões',
      icon: <UploadCloud className="h-4 w-4" />,
      accent: 'text-emerald-500',
    },
    {
      key: 'aiRuns',
      label: 'Execuções IA',
      icon: <BrainCircuit className="h-4 w-4" />,
      accent: 'text-fuchsia-500',
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      icon: <Send className="h-4 w-4" />,
      accent: 'text-green-500',
    },
  ]

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <Activity className="h-5 w-5 text-violet-500" />
              Atividade da plataforma ao vivo
            </CardTitle>
            <Badge
              variant="outline"
              className={cn(
                'gap-1.5 font-bold',
                connected
                  ? 'border-emerald-500/50 text-emerald-600'
                  : 'border-muted-foreground/40 text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  connected ? 'animate-pulse bg-emerald-500' : 'bg-muted-foreground/40',
                )}
              />
              {connected ? 'Conectado (tempo real)' : 'Aguardando eventos…'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* contadores ao vivo */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {metricCards.map((m) => (
              <div
                key={m.key}
                className="rounded-xl border border-border/70 bg-muted/30 p-3 text-center"
              >
                <div className={cn('flex items-center justify-center gap-1.5', m.accent)}>
                  {m.icon}
                  <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    {m.label}
                  </span>
                </div>
                <div className="mt-1 text-2xl font-black tabular-nums text-foreground">
                  {counters[m.key]}
                </div>
              </div>
            ))}
          </div>

          {/* último evento + XP total da sessão */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
            <Trophy className="h-4 w-4 text-amber-500" />
            <span className="text-xs font-bold text-foreground">
              XP acumulado na sessão:{' '}
              <span className="tabular-nums">
                {counters.xpTotal >= 0 ? '+' : ''}
                {counters.xpTotal}
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              Último evento: {counters.lastEventLabel}
              {secondsSinceLastEvent !== null && <> · há {secondsSinceLastEvent}s</>}
            </span>
          </div>

          {/* gráfico de XP agregado (barras por minuto) */}
          <div className="rounded-xl border border-border/70 bg-muted/30 p-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-violet-500" />
              <span className="text-xs font-bold text-foreground">
                XP agregado — últimos {XP_WINDOW_MINUTES} minutos
              </span>
            </div>
            <div className="mt-3 flex h-32 items-end gap-1.5">
              {xpBuckets.length === 0 ? (
                <Skeleton className="h-full w-full rounded-lg" />
              ) : (
                xpBuckets.map((b) => (
                  <div
                    key={b.label}
                    className="flex flex-1 flex-col items-center justify-end gap-1"
                    title={`${b.label} — ${b.total >= 0 ? '+' : ''}${b.total} XP`}
                  >
                    <span className="text-[9px] font-bold tabular-nums text-muted-foreground">
                      {b.total !== 0 ? b.total : ''}
                    </span>
                    <div
                      className="w-full max-w-[28px] rounded-t-md bg-gradient-to-t from-violet-600 to-fuchsia-400 transition-all"
                      style={{
                        height: `${Math.min(100, Math.max(4, (b.total / maxBucketTotal) * 100))}%`,
                      }}
                    />
                    <span className="text-[9px] text-muted-foreground">{b.label}</span>
                  </div>
                ))
              )}
            </div>
            {xpBuckets.length === 0 && (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Aguardando os primeiros eventos de XP para desenhar o gráfico…
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/** Adiciona/mescla o XP do evento no bucket do minuto corrente (máx. 20 barras). */
function pushXpBucket(
  setBuckets: React.Dispatch<React.SetStateAction<XpBucket[]>>,
  amount: number,
) {
  const now = new Date()
  const label = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  setBuckets((prev) => {
    const last = prev[prev.length - 1]
    if (last && last.label === label) {
      const updated = [...prev.slice(0, -1), { label, total: last.total + amount }]
      return updated
    }
    return [...prev, { label, total: amount }].slice(-MAX_XP_BUCKETS)
  })
}
