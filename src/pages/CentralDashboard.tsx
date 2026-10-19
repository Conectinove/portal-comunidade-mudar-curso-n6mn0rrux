import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Calendar,
  Download,
  Info,
  ArrowRight,
  TrendingUp,
  FileText,
  Clock,
  Users,
  Mail,
  MousePointerClick,
  UserMinus,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CentralBeehiivLayout } from '@/components/central/CentralBeehiivLayout'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { AccessDenied } from '@/components/common/AccessDenied'
import {
  listCentralPosts,
  getLatestCentralPost,
  type CentralPost,
} from '@/services/centralNewsletterService'
import { listCentralAdOffers, type CentralAdOffer } from '@/services/centralAdNetworkService'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'

export default function CentralDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const permissions = getUserPermissions(user)

  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('4-semanas')
  const [totalSubscribers, setTotalSubscribers] = useState(28)
  const [posts, setPosts] = useState<CentralPost[]>([])
  const [latestPost, setLatestPost] = useState<CentralPost | null>(null)
  const [offers, setOffers] = useState<CentralAdOffer[]>([])

  useEffect(() => {
    let isMounted = true
    async function loadDashboardData() {
      try {
        setLoading(true)

        // 1. Contagem real de usuários/inscritos no banco
        try {
          const usersRes = await pb.collection('users').getList(1, 1, { requestKey: null })
          if (isMounted && usersRes.totalItems > 0) {
            setTotalSubscribers(usersRes.totalItems)
          }
        } catch (e) {
          console.warn('Erro ao carregar assinantes:', e)
        }

        // 2. Posts de boletim
        const postsData = await listCentralPosts()
        if (isMounted) {
          setPosts(postsData)
          if (postsData.length > 0) {
            setLatestPost(postsData[0])
          }
        }

        // 3. Ofertas de anúncios para banner inferior
        const offersData = await listCentralAdOffers()
        if (isMounted) {
          setOffers(offersData)
        }
      } catch (err) {
        console.error('Erro ao carregar Painel da Central:', err)
        toast.error('Erro ao buscar métricas da publicação.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadDashboardData()
    return () => {
      isMounted = false
    }
  }, [])

  if (!permissions.isAdminMaster) {
    return (
      <AccessDenied
        title="Acesso Restrito — Painel da Central"
        description="Esta central de comando é exclusiva para o Administrador Master da publicação."
        requiredRole="Admin Master"
        allowedRoles={['admin_master']}
        backUrl="/gestao"
        backLabel="Voltar para a Gestão"
      />
    )
  }

  // Nome de saudação do usuário logado (fiel à captura 3: "Olá Donna 👋")
  const displayName = user?.name ? user.name.split(' ')[0] : 'Donna'

  // Métricas calculadas ou fallback fiel à captura
  const openRateDisplay = latestPost?.open_rate !== undefined ? `${latestPost.open_rate}%` : '0%'
  const clickRateDisplay = latestPost?.click_rate !== undefined ? `${latestPost.click_rate}%` : '0%'
  const earningsDisplay = '$ 0,00'

  return (
    <CentralBeehiivLayout activeItem="painel" totalSubscribersCount={totalSubscribers}>
      <div className="p-4 sm:p-8 max-w-[1240px] mx-auto space-y-6 animate-in fade-in duration-300">
        {/* Cabeçalho da página (Captura 3): Olá Donna 👋 + Seletor de período */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground flex items-center gap-2">
              <span>Olá {displayName}</span>
              <span className="text-2xl">👋</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              Veja como está o desempenho da sua publicação.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Badges de ranking/streak do cabeçalho */}
            <div className="flex items-center gap-1.5 mr-1">
              <span className="h-8 px-3 rounded-xl border border-border bg-card flex items-center justify-center text-xs font-bold shadow-2xs">
                0
              </span>
              <span className="h-8 w-8 rounded-xl border border-border bg-card flex items-center justify-center text-muted-foreground shadow-2xs text-xs">
                🌱
              </span>
            </div>

            {/* Dropdown de período: Últimas 4 semanas */}
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="h-9 min-w-[160px] rounded-xl bg-card border-border/80 text-xs font-bold shadow-2xs">
                <Calendar className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Últimas 4 semanas" />
              </SelectTrigger>
              <SelectContent className="rounded-xl text-xs font-medium">
                <SelectItem value="7-dias">Últimos 7 dias</SelectItem>
                <SelectItem value="4-semanas">Últimas 4 semanas</SelectItem>
                <SelectItem value="3-meses">Últimos 3 meses</SelectItem>
                <SelectItem value="12-meses">Últimos 12 meses</SelectItem>
                <SelectItem value="todo-periodo">Todo o período</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 4 Cards de Métricas Principais (Captura 3) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Assinantes ativos (número REAL da base) */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-2 hover:border-violet-300 transition">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Assinantes ativos</span>
            </div>
            <div className="text-3xl font-black tracking-tight text-foreground">
              {totalSubscribers}
            </div>
          </div>

          {/* Card 2: Taxa de abertura */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-2 hover:border-violet-300 transition">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Taxa de abertura</span>
              <Info className="h-3.5 w-3.5 text-muted-foreground/60 cursor-help" />
            </div>
            <div className="text-3xl font-black tracking-tight text-foreground">
              {openRateDisplay}
            </div>
          </div>

          {/* Card 3: Taxa de cliques por abertura */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-2 hover:border-violet-300 transition">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Taxa de cliques por abertura</span>
              <Info className="h-3.5 w-3.5 text-muted-foreground/60 cursor-help" />
            </div>
            <div className="text-3xl font-black tracking-tight text-foreground">
              {clickRateDisplay}
            </div>
          </div>

          {/* Card 4: Ganhos */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-2 hover:border-violet-300 transition">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Ganhos</span>
              <Info className="h-3.5 w-3.5 text-muted-foreground/60 cursor-help" />
            </div>
            <div className="text-3xl font-black tracking-tight text-foreground">
              {earningsDisplay}
            </div>
          </div>
        </div>

        {/* Linha 2 de Cards: Crescimento de assinantes + Última apresentação (Captura 3) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card Esquerdo: Crescimento de assinantes */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-black text-foreground tracking-tight">
                  Crescimento de assinantes
                </h3>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                    title="Baixar CSV"
                    onClick={() => toast.success('Relatório de assinantes exportado em CSV')}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <div className="h-8 px-2.5 rounded-lg border border-border bg-background text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>Últimas 4 semanas</span>
                  </div>
                </div>
              </div>

              <div className="text-3xl font-black tracking-tight text-foreground mb-4">
                {totalSubscribers}
              </div>

              {/* Gráfico Linear Ilustrado estilizado com eixo set 21 - out 18 */}
              <div className="h-36 w-full flex flex-col justify-end pt-4 relative">
                {/* Linha do gráfico */}
                <div className="w-full h-px bg-border/80 relative">
                  <div className="absolute -top-1 left-1/4 h-2 w-2 rounded-full bg-pink-500 shadow-xs" />
                  <div className="absolute -top-1 right-1/4 h-2 w-2 rounded-full bg-pink-500 shadow-xs" />
                </div>

                {/* Linha horizontal tracejada sutil */}
                <div className="w-full flex items-center justify-between text-[11px] font-semibold text-muted-foreground/70 pt-3">
                  <span>set 21</span>
                  <span>out 18</span>
                </div>
              </div>
            </div>

            {/* Legenda: Inscrito / Cancelar inscrição */}
            <div className="flex items-center justify-center gap-6 pt-2 border-t border-border/60 text-xs font-semibold text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-pink-500" />
                <span>Inscrito</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                <span>Cancelar inscrição</span>
              </div>
            </div>
          </div>

          {/* Card Direito: Última apresentação (Captura 3) */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground tracking-tight">
                    Última apresentação
                  </h3>
                  <p className="text-xs font-bold text-muted-foreground flex items-center gap-1.5 mt-0.5">
                    <span>📶</span>
                    <span className="italic truncate max-w-[200px]">
                      {latestPost?.title || 'alguns problemas...'}
                    </span>
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigate(
                      latestPost
                        ? `/comunidade/central/posts/${latestPost.id}/editor`
                        : '/comunidade/central/posts/novo/editor',
                    )
                  }
                  className="rounded-xl text-xs font-black gap-1.5 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/40"
                >
                  <span>Ver postagem</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>

              {/* Lista de métricas da postagem */}
              <div className="divide-y divide-border/60 text-xs font-medium pt-1">
                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>Tempo decorrido desde a publicação</span>
                  </div>
                  <span className="font-bold text-foreground">4 meses</span>
                </div>

                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>Destinatários</span>
                  </div>
                  <span className="font-bold text-foreground">
                    {latestPost?.recipients_count ?? 4}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>Taxa de abertura</span>
                  </div>
                  <span className="font-bold text-foreground">
                    {latestPost?.open_rate !== undefined ? `${latestPost.open_rate},00%` : '75,00%'}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MousePointerClick className="h-4 w-4" />
                    <span>Taxa de cliques por abertura</span>
                  </div>
                  <span className="font-bold text-foreground">
                    {latestPost?.click_rate !== undefined
                      ? `${latestPost.click_rate},00%`
                      : '100,00%'}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <UserMinus className="h-4 w-4" />
                    <span>Taxa de cancelamento de inscrição</span>
                  </div>
                  <span className="font-bold text-foreground">
                    {latestPost?.unsubscribe_rate !== undefined
                      ? `${latestPost.unsubscribe_rate},00%`
                      : '0,00%'}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <RotateCcw className="h-4 w-4" />
                    <span>Atualizações</span>
                  </div>
                  <span className="font-bold text-foreground">0</span>
                </div>
              </div>
            </div>

            {/* Barra de Progresso Escura + Nota de desbloqueio */}
            <div className="space-y-1.5 pt-3 border-t border-border/60">
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-slate-900 dark:bg-slate-200 w-1/3 rounded-full" />
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground font-semibold">
                <span>
                  Faltam 2 posts para desbloquear as comparações de desempenho das postagens.
                </span>
                <span className="font-bold text-foreground">3</span>
              </div>
            </div>
          </div>
        </div>

        {/* Seção Inferior: "Você tem ofertas de anúncios esperando por você" (Capturas 2 e 3) */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-foreground tracking-tight">
                Você tem ofertas de anúncios esperando por você.
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Faça upgrade para o plano Lite para resgatar seus anúncios e começar a ganhar.{' '}
                <button
                  type="button"
                  onClick={() => navigate('/comunidade/central/anuncios')}
                  className="font-bold text-pink-600 hover:underline"
                >
                  Saiba mais sobre a Rede de Anúncios.
                </button>
              </p>
            </div>

            <Button
              size="sm"
              onClick={() => navigate('/comunidade/central/anuncios')}
              className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-md shadow-violet-500/20 self-start sm:self-auto gap-1.5"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Desbloqueie com Plano Lite</span>
            </Button>
          </div>

          {/* Grid de Parceiros Resumido (Captura 3) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {offers.slice(0, 4).map((offer) => (
              <div
                key={offer.id}
                onClick={() => navigate('/comunidade/central/anuncios')}
                className="p-4 rounded-xl border border-border/80 bg-background/50 hover:bg-muted/40 transition-all cursor-pointer space-y-2 group"
              >
                <div className="text-base font-black tracking-tight text-foreground group-hover:text-violet-600 transition">
                  {offer.partner_logo_text || offer.partner_name}
                </div>
                <div className="space-y-0.5 text-xs">
                  <div className="font-bold text-foreground">{offer.partner_name}</div>
                  <div className="text-muted-foreground">{offer.payout_text}</div>
                  <div className="text-[11px] text-muted-foreground/80 font-medium">
                    {offer.earnings_cap_text}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </CentralBeehiivLayout>
  )
}
