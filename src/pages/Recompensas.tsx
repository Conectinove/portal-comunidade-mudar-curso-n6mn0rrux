import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  Gift,
  HelpCircle,
  History,
  Info,
  LoaderCircle,
  Lock,
  Search,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Confetti, EmptyState, Surface } from '@/components/community/CommunityUI'
import { AccessDenied } from '@/components/common/AccessDenied'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { cn } from '@/lib/utils'
import { listRedemptions, listRewards, redeemReward } from '@/services/community'
import type { RedemptionRecord, RewardRecord } from '@/types/community'

type StatusFilter = 'todos' | 'disponiveis' | 'faltando'

export default function Recompensas() {
  const { user, refreshUser, loading: authLoading } = useAuth()
  const [rewards, setRewards] = useState<RewardRecord[]>([])
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([])
  const [tab, setTab] = useState<'rewards' | 'mine'>('rewards')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')
  const [selectedCategory, setSelectedCategory] = useState<string>('todas')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [confetti, setConfetti] = useState(false)
  const [detailReward, setDetailReward] = useState<RewardRecord | null>(null)
  const [confirmRedeemReward, setConfirmRedeemReward] = useState<RewardRecord | null>(null)

  const perms = getUserPermissions(user)
  const userXp = user?.xp_total || 0

  // Carregar dados de recompensas e resgates
  const loadData = async () => {
    try {
      const [rewardsData, redemptionsData] = await Promise.all([
        listRewards().catch(() => []),
        listRedemptions().catch(() => []),
      ])
      setRewards(rewardsData)
      setRedemptions(redemptionsData)
    } catch {
      // Falha silenciosa de acordo com regra do projeto
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Heurística de categoria inferida a partir de ícone/nome para pílulas de rolagem
  const inferCategory = (reward: RewardRecord): string => {
    const text = `${reward.name} ${reward.description}`.toLowerCase()
    const icon = reward.icon || ''

    if (
      icon.includes('📘') ||
      icon.includes('📚') ||
      icon.includes('📖') ||
      text.includes('livro') ||
      text.includes('e-book') ||
      text.includes('ebook') ||
      text.includes('guia') ||
      text.includes('apostila')
    ) {
      return 'E-books & Guias'
    }

    if (
      icon.includes('🎓') ||
      icon.includes('👥') ||
      icon.includes('🧑‍🏫') ||
      text.includes('mentoria') ||
      text.includes('conversa') ||
      text.includes('call') ||
      text.includes('consultoria')
    ) {
      return 'Mentorias'
    }

    if (
      icon.includes('💎') ||
      icon.includes('🎖️') ||
      icon.includes('🏆') ||
      icon.includes('🏅') ||
      text.includes('crachá') ||
      text.includes('insígnia') ||
      text.includes('destaque')
    ) {
      return 'Insígnias & Crachás'
    }

    if (
      icon.includes('👕') ||
      icon.includes('☕') ||
      icon.includes('🎁') ||
      text.includes('caneca') ||
      text.includes('camisa') ||
      text.includes('kit') ||
      text.includes('físico')
    ) {
      return 'Kits & Brindes'
    }

    if (
      icon.includes('🎟️') ||
      icon.includes('🎫') ||
      text.includes('desconto') ||
      text.includes('cupom') ||
      text.includes('ingresso')
    ) {
      return 'Cupons & Descontos'
    }

    return 'Geral'
  }

  // Lista dinâmica de categorias
  const categories = useMemo(() => {
    const set = new Set<string>()
    rewards.forEach((r) => set.add(inferCategory(r)))
    return ['todas', ...Array.from(set)]
  }, [rewards])

  // Métricas vivas
  const stats = useMemo(() => {
    const availableForUser = rewards.filter((r) => userXp >= r.xp_cost).length
    const totalRewards = rewards.length
    const totalRedemptions = redemptions.length

    // Menor custo para próxima meta
    const affordableList = rewards.filter((r) => r.xp_cost > userXp)
    const nextReward =
      affordableList.length > 0
        ? affordableList.reduce((prev, curr) => (curr.xp_cost < prev.xp_cost ? curr : prev))
        : null

    const maxCost = rewards.reduce((max, r) => Math.max(max, r.xp_cost), 1000)
    // Percentual de progresso em direção ao teto de XP ou próxima recompensa
    const targetXp = nextReward ? nextReward.xp_cost : maxCost
    const progressPct =
      targetXp > 0 ? Math.min(100, Math.round((userXp / Math.max(targetXp, 1)) * 100)) : 100

    return {
      availableForUser,
      totalRewards,
      totalRedemptions,
      nextReward,
      progressPct,
    }
  }, [rewards, redemptions, userXp])

  // Filtragem de Recompensas
  const filteredRewards = useMemo(() => {
    return rewards.filter((r) => {
      // Filtro status
      const affordable = userXp >= r.xp_cost
      if (statusFilter === 'disponiveis' && !affordable) return false
      if (statusFilter === 'faltando' && affordable) return false

      // Filtro categoria
      if (selectedCategory !== 'todas' && inferCategory(r) !== selectedCategory) {
        return false
      }

      // Filtro busca
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        const matchesName = r.name.toLowerCase().includes(query)
        const matchesDesc = (r.description || '').toLowerCase().includes(query)
        if (!matchesName && !matchesDesc) return false
      }

      return true
    })
  }, [rewards, userXp, statusFilter, selectedCategory, searchQuery])

  // Filtragem de Resgates
  const filteredRedemptions = useMemo(() => {
    if (!searchQuery.trim()) return redemptions
    const query = searchQuery.toLowerCase().trim()
    return redemptions.filter((item) => {
      const name = item.expand?.reward?.name || ''
      const desc = item.expand?.reward?.description || ''
      return name.toLowerCase().includes(query) || desc.toLowerCase().includes(query)
    })
  }, [redemptions, searchQuery])

  // Ação de resgate
  const handleRedeem = async (reward: RewardRecord) => {
    setBusy(reward.id)
    try {
      await redeemReward(reward.id)
      await refreshUser()
      const updatedRedemptions = await listRedemptions().catch(() => [])
      setRedemptions(updatedRedemptions)
      setConfetti(true)
      setConfirmRedeemReward(null)
      toast.success(`Resgate realizado com sucesso! Você resgatou "${reward.name}".`, {
        icon: '🎁',
      })
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.includes('XP')
          ? 'XP insuficiente para resgatar este prêmio.'
          : 'Não foi possível realizar o resgate. Tente novamente mais tarde.',
      )
    } finally {
      setBusy(null)
    }
  }

  // Enquanto auth estiver carregando, exibe o spinner central
  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <LoaderCircle className="h-8 w-8 animate-spin text-violet-600" />
          <p className="text-xs font-bold">Carregando catálogo de recompensas…</p>
        </div>
      </div>
    )
  }

  // Se for visitante, bloquear com AccessDenied convidando a criar conta gratuita
  if (perms.role === 'visitante') {
    return (
      <AccessDenied
        title="Catálogo de Recompensas Exclusivo"
        description="O catálogo de prêmios e resgates é exclusivo para alunos cadastrados. Crie sua conta gratuita na MudarCurso para acumular XP nas aulas, concluir missões e resgatar recompensas especiais."
        requiredRole="estudante"
        allowedRoles={['estudante', 'estudante_premium', 'professor', 'vendedor', 'admin_master']}
        backUrl="/comunidade/feed"
        backLabel="Explorar a Comunidade"
      />
    )
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-4 pb-12">
        <Confetti active={confetti} onDone={() => setConfetti(false)} />

        {/* Header integrado do perfil do aluno com XP, nível e streak */}
        <StudentProfileHeader user={user} redirectPath="/comunidade/recompensas" />

        {/* =========================================================
            1. CABEÇALHO EM FAIXA ÚNICA COM MÉTRICAS VIVAS DO BANCO
            Padrão estabelecido: título + métricas na mesma linha +
            mini barra de progresso fina (3px) no gradiente roxo→rosa
            ========================================================= */}
        <Surface className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent p-3.5 shadow-xs dark:border-violet-900/60 sm:p-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Título e estatísticas vivas */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-xs">
                {tab === 'rewards' ? <Gift className="h-5 w-5" /> : <History className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-black tracking-tight text-foreground truncate">
                    {tab === 'rewards' ? 'Loja de Recompensas' : 'Meus Prêmios Resgatados'}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800 shrink-0">
                    <Sparkles className="h-2.5 w-2.5" /> Gamificação Oficial
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                  🎁 {stats.availableForUser} resgates disponíveis · ⚡ {userXp} XP disponível no
                  saldo
                </p>
              </div>
            </div>

            {/* Quick Stats Vivos na Mesma Linha */}
            <div className="flex items-center gap-1.5 self-start sm:self-center shrink-0 flex-wrap">
              <span className="inline-flex items-center gap-1 rounded-xl bg-violet-50/90 dark:bg-violet-950/60 border border-violet-200/60 dark:border-violet-800 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 shadow-2xs">
                <Gift className="h-3 w-3" />
                {stats.availableForUser}/{stats.totalRewards} Prontos para Resgate
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-fuchsia-50/90 dark:bg-fuchsia-950/60 border border-fuchsia-200/60 dark:border-fuchsia-800 px-2.5 py-1 text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-300 shadow-2xs">
                <Zap className="h-3 w-3 text-amber-500 fill-amber-500" />
                {userXp} XP no Saldo
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shadow-2xs">
                <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                {stats.totalRedemptions} Resgatados
              </span>
            </div>
          </div>

          {/* Mini barra de progresso fina (3px) no gradiente roxo→rosa (#b332dc → #9436ea → #d63384) */}
          <div className="space-y-1 pt-1">
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              <span>Poder de Resgate em XP</span>
              <span className="text-violet-600 dark:text-violet-400">
                {stats.nextReward
                  ? `Faltam ${Math.max(0, stats.nextReward.xp_cost - userXp)} XP para "${stats.nextReward.name}" (${stats.progressPct}%)`
                  : `${stats.availableForUser} de ${stats.totalRewards} itens acessíveis (${stats.progressPct}%)`}
              </span>
            </div>
            <Progress
              value={stats.progressPct}
              className="h-[3px] rounded-full bg-violet-100 dark:bg-violet-950/60 [&>div]:bg-gradient-to-r [&>div]:from-[#b332dc] [&>div]:via-[#9436ea] [&>div]:to-[#d63384]"
            />
          </div>

          {/* Linha de Abas Principais + Filtros Compactos em Pílulas */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-violet-100 dark:border-violet-900/50">
            {/* Alternador de Abas: Recompensas vs Meus Resgates */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setTab('rewards')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
                  tab === 'rewards'
                    ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                <Gift className="h-3 w-3" />
                Catálogo ({stats.totalRewards})
              </button>

              <button
                type="button"
                onClick={() => setTab('mine')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
                  tab === 'mine'
                    ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                <History className="h-3 w-3" />
                Meus Resgates ({stats.totalRedemptions})
              </button>
            </div>

            {/* Campo de Busca Compacto e Filtros de Status */}
            <div className="flex items-center gap-2 flex-1 justify-end flex-wrap">
              <div className="relative w-full sm:w-48 md:w-56">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar recompensa..."
                  className="h-8 w-full rounded-xl border border-violet-200/80 bg-background/90 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-violet-500 focus:outline-hidden dark:border-violet-800/80"
                />
              </div>

              {tab === 'rewards' && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('todos')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap shadow-2xs',
                      statusFilter === 'todos'
                        ? 'bg-violet-600 text-white shadow-xs'
                        : 'bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-900/60 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Todos ({stats.totalRewards})
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatusFilter('disponiveis')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap shadow-2xs flex items-center gap-1',
                      statusFilter === 'disponiveis'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300 hover:text-emerald-800',
                    )}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Disponíveis ({stats.availableForUser})
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatusFilter('faltando')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap shadow-2xs flex items-center gap-1',
                      statusFilter === 'faltando'
                        ? 'bg-muted text-foreground shadow-xs border border-violet-300 dark:border-violet-700'
                        : 'bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-900/60 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Lock className="h-3 w-3" />
                    Bloqueados ({Math.max(0, stats.totalRewards - stats.availableForUser)})
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Categorias em scroll horizontal (quando na aba Catálogo) */}
          {tab === 'rewards' && categories.length > 2 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 scrollbar-none border-t border-violet-100/60 dark:border-violet-900/30">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider shrink-0 mr-1">
                Categorias:
              </span>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    'px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-all whitespace-nowrap shrink-0',
                    selectedCategory === cat
                      ? 'bg-violet-700 text-white shadow-2xs'
                      : 'bg-card border border-violet-200 dark:border-violet-800 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {cat === 'todas' ? 'Todas as Categorias' : cat}
                </button>
              ))}
            </div>
          )}
        </Surface>

        {/* =========================================================
            2. CONTEÚDO PRINCIPAL (ESTADOS: LOADING, CATÁLOGO DENSO, RESGATADOS)
            ========================================================= */}
        {loading ? (
          <Surface className="grid min-h-52 place-items-center rounded-2xl border border-violet-100 dark:border-violet-900/50">
            <div className="flex flex-col items-center gap-2 text-xs font-bold text-muted-foreground">
              <LoaderCircle className="h-6 w-6 animate-spin text-violet-600" />
              <span>Carregando recompensas da comunidade...</span>
            </div>
          </Surface>
        ) : tab === 'rewards' ? (
          <div>
            {filteredRewards.length === 0 ? (
              <Surface className="p-8 rounded-2xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-3">
                <Gift className="h-9 w-9 mx-auto text-violet-400" />
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-foreground">
                    Nenhuma recompensa encontrada
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Não encontramos itens que correspondam aos filtros selecionados.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setStatusFilter('todos')
                      setSelectedCategory('todas')
                      setSearchQuery('')
                    }}
                    className="rounded-xl text-xs font-bold"
                  >
                    Limpar Filtros
                  </Button>
                </div>
              </Surface>
            ) : (
              /* GRID DENSO 2–3 COLUNAS com espaçamento reduzido (gap-3) */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredRewards.map((reward) => {
                  const category = inferCategory(reward)
                  const missing = Math.max(0, reward.xp_cost - userXp)
                  const canAfford = missing === 0
                  const isBusy = busy === reward.id
                  const hasStock =
                    reward.stock === undefined || reward.stock === null || reward.stock > 0

                  return (
                    <Surface
                      key={reward.id}
                      onClick={() => setDetailReward(reward)}
                      className={cn(
                        'group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 bg-card shadow-xs cursor-pointer',
                        canAfford
                          ? 'border-violet-200/80 hover:border-violet-400 dark:border-violet-900/60 dark:hover:border-violet-700'
                          : 'border-violet-200/50 dark:border-violet-900/40 opacity-85 hover:opacity-100 hover:border-violet-400',
                      )}
                    >
                      <div className="space-y-2">
                        {/* Faixa superior do Card: Ícone proporcional (h-8 w-8) + Categoria + Ações discretas no Hover */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-500/20 via-fuchsia-500/20 to-pink-500/20 border border-violet-200/60 dark:border-violet-800 flex items-center justify-center text-lg shrink-0 shadow-2xs">
                              {reward.icon || '🎁'}
                            </span>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="rounded-md bg-violet-100 dark:bg-violet-950/80 px-1.5 py-0.2 text-[9px] font-black text-violet-700 dark:text-violet-300 truncate max-w-[120px]">
                                  {category}
                                </span>
                                {canAfford ? (
                                  <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 px-1.5 py-0.2 text-[9px] font-black text-emerald-700 dark:text-emerald-300">
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    Disponível
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 rounded-md bg-muted px-1.5 py-0.2 text-[9px] font-bold text-muted-foreground">
                                    <Lock className="h-2.5 w-2.5" />
                                    Falta XP
                                  </span>
                                )}
                              </div>

                              {/* Título em 1 linha (truncate) */}
                              <h3
                                className="mt-0.5 text-xs sm:text-sm font-black tracking-tight text-foreground truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors"
                                title={reward.name}
                              >
                                {reward.name}
                              </h3>
                            </div>
                          </div>

                          {/* Ações discretas no hover (desktop) e sempre visíveis no mobile */}
                          <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                setDetailReward(reward)
                              }}
                              className="h-7 w-7 p-0 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 dark:hover:bg-violet-900/50"
                              title="Ver detalhes da recompensa"
                            >
                              <Info className="h-3.5 w-3.5" />
                            </Button>

                            {canAfford && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isBusy || !hasStock}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setConfirmRedeemReward(reward)
                                }}
                                className="h-7 w-7 p-0 rounded-lg text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-950/60"
                                title="Resgatar agora"
                              >
                                <Zap className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Metadados compactos em 1 linha: Custo em XP, estoque disponível, categoria */}
                        <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground border-y border-violet-100/70 py-1 dark:border-violet-900/40">
                          <span className="flex items-center gap-1 text-violet-700 dark:text-violet-300 font-extrabold truncate">
                            <Star className="h-3 w-3 text-amber-500 fill-amber-500 shrink-0" />
                            {reward.xp_cost} XP
                          </span>

                          <span className="truncate">
                            📦 Estoque:{' '}
                            <strong className="text-foreground">
                              {reward.stock === undefined || reward.stock === null
                                ? 'Ilimitado'
                                : `${reward.stock} un.`}
                            </strong>
                          </span>

                          <span className="truncate text-muted-foreground font-medium">
                            {canAfford ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                Saldo OK
                              </span>
                            ) : (
                              <span>-{missing} XP</span>
                            )}
                          </span>
                        </div>

                        {/* Descrição truncada em 1 linha com Tooltip para texto completo */}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="text-[11px] text-muted-foreground truncate cursor-help leading-relaxed">
                              {reward.description ||
                                'Recompensa exclusiva da Comunidade MudarCurso.'}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs text-xs p-2.5 space-y-1">
                            <p className="font-bold text-foreground">{reward.name}</p>
                            <p className="text-muted-foreground">{reward.description}</p>
                            <p className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold">
                              Custo: {reward.xp_cost} XP · Categoria: {category}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>

                      {/* Rodapé do Card: Barra de progresso do custo ou botão de resgate direto */}
                      <div className="mt-3 pt-2 border-t border-violet-100/70 dark:border-violet-900/40 space-y-2">
                        {canAfford ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy || !hasStock}
                            onClick={(e) => {
                              e.stopPropagation()
                              setConfirmRedeemReward(reward)
                            }}
                            className="w-full h-8 rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white text-xs font-black shadow-xs gap-1.5 transition-all"
                          >
                            {isBusy ? (
                              <>
                                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                                Processando...
                              </>
                            ) : !hasStock ? (
                              'Esgotado'
                            ) : (
                              <>
                                <Gift className="h-3.5 w-3.5" />
                                Resgatar por {reward.xp_cost} XP
                              </>
                            )}
                          </Button>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[9px] font-bold">
                              <span className="text-muted-foreground">Progresso para resgate</span>
                              <span className="text-violet-600 dark:text-violet-400 font-black">
                                {Math.round((userXp / reward.xp_cost) * 100)}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-violet-100 dark:bg-violet-950/60 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500 transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.round((userXp / reward.xp_cost) * 100))}%`,
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[9px] text-muted-foreground pt-0.5">
                              <span>Faltam {missing} XP</span>
                              <Link
                                to="/comunidade/sala-de-aula"
                                onClick={(e) => e.stopPropagation()}
                                className="text-violet-600 dark:text-violet-400 font-bold hover:underline"
                              >
                                Ganhar XP →
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    </Surface>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          /* ABA: MEUS RESGATES */
          <div>
            {filteredRedemptions.length === 0 ? (
              <Surface className="p-8 rounded-2xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-3">
                <Gift className="h-9 w-9 mx-auto text-violet-400" />
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-foreground">
                    {searchQuery ? 'Nenhum resgate encontrado na busca' : 'Nenhum resgate ainda'}
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Participe das aulas, complete simulados, ganhe XP e troque pelos seus prêmios
                    favoritos!
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setTab('rewards')
                    setSearchQuery('')
                  }}
                  className="rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white text-xs font-black shadow-xs gap-1.5 h-8 px-4"
                >
                  <Gift className="h-3.5 w-3.5" />
                  Explorar Catálogo
                </Button>
              </Surface>
            ) : (
              /* GRID DENSO 2–3 COLUNAS DE RESGATADOS */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredRedemptions.map((item) => {
                  const rewardName = item.expand?.reward?.name || 'Recompensa Resgatada'
                  const rewardIcon = item.expand?.reward?.icon || '🎁'
                  const rewardDesc =
                    item.expand?.reward?.description ||
                    'Item resgatado com sucesso pela loja da comunidade.'
                  const isConcluido = item.status === 'concluido'
                  const resgateDate = new Date(item.created).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })

                  return (
                    <Surface
                      key={item.id}
                      className="group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/10 dark:border-emerald-900/50 dark:bg-emerald-950/10 shadow-xs"
                    >
                      <div className="space-y-2">
                        {/* Faixa superior do Card */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-lg shrink-0 shadow-2xs">
                              {rewardIcon}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 px-1.5 py-0.2 text-[9px] font-black text-emerald-700 dark:text-emerald-300">
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                  Resgatado
                                </span>
                                {isConcluido && (
                                  <span className="rounded-md bg-violet-100 dark:bg-violet-950/80 px-1.5 py-0.2 text-[9px] font-bold text-violet-700 dark:text-violet-300">
                                    Entregue
                                  </span>
                                )}
                              </div>
                              <h3
                                className="mt-0.5 text-xs sm:text-sm font-black tracking-tight text-foreground truncate"
                                title={rewardName}
                              >
                                {rewardName}
                              </h3>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                            <Sparkles className="h-3 w-3" />
                            Garantido
                          </span>
                        </div>

                        {/* Metadados compactos */}
                        <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground border-y border-emerald-100/70 py-1 dark:border-emerald-900/40">
                          <span className="flex items-center gap-1 truncate">
                            <Clock className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            Data: {resgateDate}
                          </span>
                          <span className="text-violet-600 dark:text-violet-400 font-bold">
                            {item.expand?.reward?.xp_cost
                              ? `${item.expand.reward.xp_cost} XP investidos`
                              : 'Resgate com XP'}
                          </span>
                        </div>

                        {/* Descrição truncada em 1 linha com Tooltip */}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="text-[11px] text-muted-foreground truncate cursor-help leading-relaxed">
                              {rewardDesc}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs text-xs p-2.5 space-y-1">
                            <p className="font-bold text-foreground">{rewardName}</p>
                            <p className="text-muted-foreground">{rewardDesc}</p>
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                              Código do Pedido: {item.id}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>

                      {/* Rodapé do Card */}
                      <div className="mt-3 pt-2 border-t border-emerald-100/70 dark:border-emerald-900/40 flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground truncate">
                          ID: <span className="font-mono">{item.id.slice(0, 8)}</span>
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-300 font-black">
                          {isConcluido ? '✓ Concluído' : 'Processando entrega'}
                        </span>
                      </div>
                    </Surface>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* =========================================================
            3. DIALOG DE DETALHES DA RECOMPENSA (MODAL COMPACTO)
            ========================================================= */}
        {detailReward && (
          <Dialog open={Boolean(detailReward)} onOpenChange={() => setDetailReward(null)}>
            <DialogContent className="max-w-md rounded-3xl p-5 sm:p-6 space-y-4">
              <DialogHeader className="space-y-2 text-left">
                <div className="flex items-center gap-3">
                  <span className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-500/20 via-fuchsia-500/20 to-pink-500/20 border border-violet-200/80 dark:border-violet-800 flex items-center justify-center text-2xl shadow-sm">
                    {detailReward.icon || '🎁'}
                  </span>
                  <div>
                    <span className="rounded-md bg-violet-100 dark:bg-violet-950/80 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300 uppercase">
                      {inferCategory(detailReward)}
                    </span>
                    <DialogTitle className="text-base sm:text-lg font-black text-foreground mt-1">
                      {detailReward.name}
                    </DialogTitle>
                  </div>
                </div>
                <DialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  {detailReward.description || 'Recompensa oficial da comunidade MudarCurso.'}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-violet-950/20 space-y-2 text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-violet-200/50 dark:border-violet-900/50 font-bold">
                  <span className="text-foreground">Custo em Experiência:</span>
                  <span className="text-violet-700 dark:text-violet-300 font-black text-sm flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                    {detailReward.xp_cost} XP
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-bold">Seu saldo atual:</span>
                  <span className="font-extrabold text-foreground">{userXp} XP</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-bold">
                    Disponibilidade em estoque:
                  </span>
                  <span className="font-bold text-foreground">
                    {detailReward.stock === undefined || detailReward.stock === null
                      ? 'Ilimitado'
                      : `${detailReward.stock} unidades`}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs pt-1 border-t border-violet-200/40 dark:border-violet-900/40">
                  <span className="text-muted-foreground font-bold">Situação:</span>
                  <span
                    className={cn(
                      'font-black',
                      userXp >= detailReward.xp_cost
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400',
                    )}
                  >
                    {userXp >= detailReward.xp_cost
                      ? '✓ Saldo suficiente para resgate imediato'
                      : `Faltam ${detailReward.xp_cost - userXp} XP`}
                  </span>
                </div>
              </div>

              <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDetailReward(null)}
                  className="rounded-xl text-xs font-bold h-8 w-full sm:w-auto"
                >
                  Fechar
                </Button>

                {userXp >= detailReward.xp_cost ? (
                  <Button
                    type="button"
                    disabled={busy === detailReward.id}
                    onClick={() => {
                      const target = detailReward
                      setDetailReward(null)
                      setConfirmRedeemReward(target)
                    }}
                    className="w-full sm:w-auto h-8 bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white rounded-xl text-xs font-black gap-1.5 shadow-xs"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    Resgatar Recompensa
                  </Button>
                ) : (
                  <Link to="/comunidade/sala-de-aula" className="w-full sm:w-auto">
                    <Button
                      type="button"
                      className="w-full h-8 bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white rounded-xl text-xs font-black gap-1.5 shadow-xs"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      Ir para Aulas Ganhar XP
                    </Button>
                  </Link>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* =========================================================
            4. DIALOG DE CONFIRMAÇÃO DE RESGATE
            ========================================================= */}
        {confirmRedeemReward && (
          <Dialog
            open={Boolean(confirmRedeemReward)}
            onOpenChange={() => setConfirmRedeemReward(null)}
          >
            <DialogContent className="max-w-md rounded-3xl p-5 sm:p-6 space-y-4">
              <DialogHeader className="space-y-2 text-left">
                <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
                  <Gift className="h-5 w-5" />
                  <DialogTitle className="text-base font-black text-foreground">
                    Confirmar Resgate de Recompensa
                  </DialogTitle>
                </div>
                <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
                  Você está prestes a debitar{' '}
                  <strong className="text-violet-600 dark:text-violet-400">
                    {confirmRedeemReward.xp_cost} XP
                  </strong>{' '}
                  do seu saldo para resgatar{' '}
                  <strong className="text-foreground">{confirmRedeemReward.name}</strong>.
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-3.5 dark:border-violet-900/40 dark:bg-violet-950/20 space-y-2 text-xs">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Saldo Atual:</span>
                  <span className="font-bold text-foreground">{userXp} XP</span>
                </div>
                <div className="flex justify-between items-center text-rose-600 dark:text-rose-400 font-bold">
                  <span>Custo do Resgate:</span>
                  <span>- {confirmRedeemReward.xp_cost} XP</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-violet-200/40 dark:border-violet-900/40 font-black text-foreground">
                  <span>Saldo Restante após Resgate:</span>
                  <span className="text-violet-600 dark:text-violet-400">
                    {userXp - confirmRedeemReward.xp_cost} XP
                  </span>
                </div>
              </div>

              <DialogFooter className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy === confirmRedeemReward.id}
                  onClick={() => setConfirmRedeemReward(null)}
                  className="rounded-xl text-xs font-bold h-8 w-full sm:w-auto"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={busy === confirmRedeemReward.id}
                  onClick={() => void handleRedeem(confirmRedeemReward)}
                  className="w-full sm:w-auto h-8 bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white rounded-xl text-xs font-black gap-1.5 shadow-xs"
                >
                  {busy === confirmRedeemReward.id ? (
                    <>
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      Debitando XP...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirmar Resgate
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </TooltipProvider>
  )
}
