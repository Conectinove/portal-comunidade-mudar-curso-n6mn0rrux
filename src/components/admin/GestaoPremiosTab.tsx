import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Gift,
  Plus,
  Pencil,
  Trash2,
  Power,
  Loader2,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Coins,
  Package,
  Layers,
  Sparkles,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  listRewards,
  createReward,
  updateReward,
  deleteReward,
  listAllRedemptions,
  updateRedemptionStatus,
} from '@/services/community'
import type { RewardRecord, RedemptionRecord } from '@/types/community'
import { cn } from '@/lib/utils'

interface RewardFormState {
  name: string
  description: string
  xp_cost: number
  stock: number
  icon: string
  active: boolean
}

const EMPTY_REWARD_FORM: RewardFormState = {
  name: '',
  description: '',
  xp_cost: 500,
  stock: 50,
  icon: '🎁',
  active: true,
}

export function GestaoPremiosTab() {
  const [subTab, setSubTab] = useState<'resgates' | 'catalogo'>('resgates')

  // Catálogo de Prêmios
  const [rewards, setRewards] = useState<RewardRecord[]>([])
  const [loadingRewards, setLoadingRewards] = useState(true)
  const [rewardSearch, setRewardSearch] = useState('')

  // Resgates de Alunos
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([])
  const [loadingRedemptions, setLoadingRedemptions] = useState(true)
  const [redemptionFilter, setRedemptionFilter] = useState<
    'todos' | 'pendente' | 'concluido' | 'cancelado'
  >('todos')
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)

  // Modal Criar/Editar Prêmio
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRewardId, setEditingRewardId] = useState<string | null>(null)
  const [form, setForm] = useState<RewardFormState>({ ...EMPTY_REWARD_FORM })
  const [savingReward, setSavingReward] = useState(false)

  // 1. Carregar Recompensas do Catálogo
  const loadRewardsData = useCallback(async () => {
    try {
      setLoadingRewards(true)
      const data = await listRewards()
      setRewards(data)
    } catch (err) {
      console.error('Erro ao carregar prêmios:', err)
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar o catálogo de recompensas.',
        variant: 'destructive',
      })
    } finally {
      setLoadingRewards(false)
    }
  }, [])

  // 2. Carregar Lista Geral de Resgates
  const loadRedemptionsData = useCallback(async () => {
    try {
      setLoadingRedemptions(true)
      const data = await listAllRedemptions()
      setRedemptions(data)
    } catch (err) {
      console.error('Erro ao carregar resgates:', err)
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar a lista de pedidos de resgate.',
        variant: 'destructive',
      })
    } finally {
      setLoadingRedemptions(false)
    }
  }, [])

  useEffect(() => {
    void loadRewardsData()
    void loadRedemptionsData()
  }, [loadRewardsData, loadRedemptionsData])

  // Filtragem de Prêmios
  const filteredRewards = useMemo(() => {
    const term = rewardSearch.toLowerCase().trim()
    if (!term) return rewards
    return rewards.filter(
      (r) =>
        (r.name || '').toLowerCase().includes(term) ||
        (r.description || '').toLowerCase().includes(term),
    )
  }, [rewards, rewardSearch])

  // Filtragem de Resgates
  const filteredRedemptions = useMemo(() => {
    if (redemptionFilter === 'todos') return redemptions
    return redemptions.filter((r) => r.status === redemptionFilter)
  }, [redemptions, redemptionFilter])

  // Abertura do Modal de Prêmio
  const openCreateModal = () => {
    setEditingRewardId(null)
    setForm({ ...EMPTY_REWARD_FORM })
    setModalOpen(true)
  }

  const openEditModal = (rw: RewardRecord) => {
    setEditingRewardId(rw.id)
    setForm({
      name: rw.name || '',
      description: rw.description || '',
      xp_cost: Number(rw.xp_cost || 100),
      stock: Number(rw.stock || 0),
      icon: rw.icon || '🎁',
      active: rw.active !== false,
    })
    setModalOpen(true)
  }

  // Salvar Prêmio no Catálogo
  const handleSaveReward = async () => {
    if (!form.name.trim()) {
      toast({
        title: 'Atenção',
        description: 'Informe o nome da recompensa.',
        variant: 'destructive',
      })
      return
    }
    if (form.xp_cost <= 0) {
      toast({
        title: 'Atenção',
        description: 'O custo em XP deve ser maior que zero.',
        variant: 'destructive',
      })
      return
    }

    try {
      setSavingReward(true)
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        xp_cost: Number(form.xp_cost),
        stock: Number(form.stock),
        icon: form.icon.trim() || '🎁',
        active: form.active,
      }

      if (editingRewardId) {
        await updateReward(editingRewardId, payload)
        toast({ title: 'Sucesso', description: 'Prêmio atualizado com sucesso!' })
      } else {
        await createReward(payload)
        toast({ title: 'Sucesso', description: 'Novo prêmio cadastrado no catálogo!' })
      }
      setModalOpen(false)
      await loadRewardsData()
    } catch (err) {
      console.error('Erro ao salvar recompensa:', err)
      toast({
        title: 'Erro',
        description: 'Erro ao salvar prêmio. Verifique os dados e tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSavingReward(false)
    }
  }

  // Alternar Ativo/Inativo do Prêmio
  const handleToggleRewardActive = async (rw: RewardRecord) => {
    try {
      await updateReward(rw.id, { active: !rw.active })
      toast({
        title: 'Status Atualizado',
        description: `Prêmio ${rw.active ? 'desativado' : 'ativado'} com sucesso!`,
      })
      await loadRewardsData()
    } catch {
      toast({
        title: 'Erro',
        description: 'Erro ao atualizar status do prêmio.',
        variant: 'destructive',
      })
    }
  }

  // Excluir Prêmio
  const handleDeleteReward = async (rw: RewardRecord) => {
    if (!window.confirm(`Excluir o prêmio "${rw.name}" do catálogo?`)) return
    try {
      await deleteReward(rw.id)
      toast({ title: 'Prêmio Removido', description: 'Prêmio removido do catálogo com sucesso.' })
      await loadRewardsData()
    } catch {
      toast({ title: 'Erro', description: 'Erro ao excluir o prêmio.', variant: 'destructive' })
    }
  }

  // Mudar Status de Resgate (Pendente -> Concluído ou Cancelado com devolução de XP)
  const handleChangeRedemptionStatus = async (
    redemption: RedemptionRecord,
    newStatus: 'pendente' | 'concluido' | 'cancelado',
  ) => {
    if (
      newStatus === 'cancelado' &&
      !window.confirm(
        `Deseja realmente cancelar este resgate? O valor de ${redemption.expand?.reward?.xp_cost || 'XP'} XP será devolvido integralmente ao saldo do aluno.`,
      )
    ) {
      return
    }

    setActionLoadingId(redemption.id)
    try {
      await updateRedemptionStatus(redemption.id, newStatus)
      toast({
        title: 'Status Atualizado',
        description:
          newStatus === 'concluido'
            ? 'Resgate marcado como entregue com sucesso!'
            : newStatus === 'cancelado'
              ? 'Resgate cancelado e XP devolvido ao aluno!'
              : 'Status do resgate atualizado para pendente.',
      })
      await loadRedemptionsData()
    } catch (err) {
      console.error('Erro ao atualizar status do resgate:', err)
      toast({ title: 'Erro', description: 'Erro ao atualizar resgate.', variant: 'destructive' })
    } finally {
      setActionLoadingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Catálogo & Resgate de Prêmios por XP"
        description="Gerencie os pedidos de resgate dos alunos (entregas e cancelamentos com devolução de XP) e o catálogo de recompensas disponíveis."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void loadRewardsData()
                void loadRedemptionsData()
              }}
              disabled={loadingRewards || loadingRedemptions}
              className="rounded-xl font-bold border-violet-200 dark:border-violet-800 gap-1.5 h-9"
            >
              <RefreshCw
                className={cn(
                  'h-3.5 w-3.5',
                  (loadingRewards || loadingRedemptions) && 'animate-spin',
                )}
              />
              Atualizar
            </Button>
            {subTab === 'catalogo' && (
              <Button
                onClick={openCreateModal}
                size="sm"
                className="rounded-xl font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-sm hover:opacity-90 gap-1.5 h-9"
              >
                <Plus className="h-4 w-4" />
                Novo Prêmio
              </Button>
            )}
          </div>
        }
      />

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Resgates Pendentes
            </span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <span className="text-2xl font-black text-foreground mt-1 block">
            {redemptions.filter((r) => r.status === 'pendente').length}
          </span>
        </Surface>

        <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Resgates Concluídos
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <span className="text-2xl font-black text-foreground mt-1 block">
            {redemptions.filter((r) => r.status === 'concluido').length}
          </span>
        </Surface>

        <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Prêmios no Catálogo
            </span>
            <Gift className="h-4 w-4 text-violet-500" />
          </div>
          <span className="text-2xl font-black text-foreground mt-1 block">
            {rewards.length} ({rewards.filter((r) => r.active !== false).length} ativos)
          </span>
        </Surface>

        <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              XP Movimentado
            </span>
            <Coins className="h-4 w-4 text-amber-500" />
          </div>
          <span className="text-2xl font-black text-foreground mt-1 block">
            {redemptions
              .filter((r) => r.status !== 'cancelado')
              .reduce((sum, r) => sum + Number(r.expand?.reward?.xp_cost || 0), 0)
              .toLocaleString('pt-BR')}{' '}
            XP
          </span>
        </Surface>
      </div>

      {/* Navegação entre Resgates e Catálogo */}
      <Tabs value={subTab} onValueChange={(v) => setSubTab(v as any)} className="w-full">
        <TabsList className="grid grid-cols-2 max-w-md bg-neutral-100 dark:bg-neutral-800 p-1 rounded-2xl mb-4">
          <TabsTrigger value="resgates" className="rounded-xl font-bold text-xs py-2 gap-1.5">
            <Package className="h-3.5 w-3.5" />
            Pedidos de Resgate ({redemptions.length})
          </TabsTrigger>
          <TabsTrigger value="catalogo" className="rounded-xl font-bold text-xs py-2 gap-1.5">
            <Gift className="h-3.5 w-3.5" />
            Catálogo de Recompensas ({rewards.length})
          </TabsTrigger>
        </TabsList>

        {/* ===================== ABA 1: PEDIDOS DE RESGATE ===================== */}
        <TabsContent value="resgates" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                variant={redemptionFilter === 'todos' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setRedemptionFilter('todos')}
                className="rounded-xl text-xs font-bold h-8"
              >
                Todos ({redemptions.length})
              </Button>
              <Button
                variant={redemptionFilter === 'pendente' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setRedemptionFilter('pendente')}
                className="rounded-xl text-xs font-bold h-8 text-amber-600 dark:text-amber-300"
              >
                Pendentes ({redemptions.filter((r) => r.status === 'pendente').length})
              </Button>
              <Button
                variant={redemptionFilter === 'concluido' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setRedemptionFilter('concluido')}
                className="rounded-xl text-xs font-bold h-8 text-emerald-600 dark:text-emerald-300"
              >
                Entregues ({redemptions.filter((r) => r.status === 'concluido').length})
              </Button>
              <Button
                variant={redemptionFilter === 'cancelado' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setRedemptionFilter('cancelado')}
                className="rounded-xl text-xs font-bold h-8 text-red-600 dark:text-red-300"
              >
                Cancelados ({redemptions.filter((r) => r.status === 'cancelado').length})
              </Button>
            </div>
          </div>

          {loadingRedemptions ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card/60 animate-pulse"
                />
              ))}
            </div>
          ) : filteredRedemptions.length === 0 ? (
            <Surface className="p-8 rounded-3xl border-dashed border-violet-200 dark:border-violet-900/40 text-center">
              <Package className="h-10 w-10 text-violet-300 mx-auto mb-2" />
              <p className="font-black text-sm text-foreground">Nenhum resgate encontrado.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Quando os alunos resgatarem prêmios no catálogo com seu saldo de XP, os pedidos
                aparecerão aqui.
              </p>
            </Surface>
          ) : (
            <div className="space-y-3">
              {filteredRedemptions.map((rd) => {
                const user = (rd as any)?.expand?.user
                const reward = (rd as any)?.expand?.reward
                const isLoading = actionLoadingId === rd.id

                return (
                  <Surface
                    key={rd.id}
                    className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="h-11 w-11 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/40 flex items-center justify-center text-xl shrink-0">
                        {reward?.icon || '🎁'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-sm font-black text-foreground">
                            {reward?.name || 'Prêmio'}
                          </strong>
                          <Badge
                            className={cn(
                              'text-[9px] font-black uppercase px-2 py-0',
                              rd.status === 'concluido'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200'
                                : rd.status === 'cancelado'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
                            )}
                          >
                            {rd.status === 'concluido'
                              ? 'Entregue'
                              : rd.status === 'cancelado'
                                ? 'Cancelado'
                                : 'Aguardando Equipe'}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="text-[9px] font-bold border-amber-200 text-amber-700 dark:border-amber-800 dark:text-amber-300"
                          >
                            -{reward?.xp_cost || '—'} XP
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Aluno:{' '}
                          <strong className="text-foreground">{user?.name || 'Aluno'}</strong> (
                          {user?.email || '—'})
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-1">
                          <span>
                            Pedido em: {new Date(rd.created).toLocaleDateString('pt-BR')} às{' '}
                            {new Date(rd.created).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span>&bull;</span>
                          <span className="font-mono text-[9px]">ID: {rd.id}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {rd.status === 'pendente' && (
                        <>
                          <Button
                            size="sm"
                            disabled={isLoading}
                            onClick={() => handleChangeRedemptionStatus(rd, 'concluido')}
                            className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white h-8 gap-1.5"
                          >
                            {isLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Marcar Entregue
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isLoading}
                            onClick={() => handleChangeRedemptionStatus(rd, 'cancelado')}
                            className="rounded-xl text-xs font-bold border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-8 gap-1.5"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancelar & Devolver XP
                          </Button>
                        </>
                      )}

                      {rd.status === 'concluido' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isLoading}
                          onClick={() => handleChangeRedemptionStatus(rd, 'pendente')}
                          className="rounded-xl text-xs font-semibold text-neutral-500 h-8"
                        >
                          Reabrir Pedido
                        </Button>
                      )}

                      {rd.status === 'cancelado' && (
                        <span className="text-xs text-neutral-400 font-semibold italic">
                          XP estornado ao aluno
                        </span>
                      )}
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ===================== ABA 2: CATÁLOGO DE PRÊMIOS ===================== */}
        <TabsContent value="catalogo" className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={rewardSearch}
              onChange={(e) => setRewardSearch(e.target.value)}
              placeholder="Buscar recompensa no catálogo por nome ou descrição..."
              className="pl-9 rounded-2xl h-10 bg-background"
            />
          </div>

          {loadingRewards ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card/60 animate-pulse"
                />
              ))}
            </div>
          ) : filteredRewards.length === 0 ? (
            <Surface className="p-8 rounded-3xl border-dashed border-violet-200 dark:border-violet-900/40 text-center">
              <Gift className="h-10 w-10 text-violet-300 mx-auto mb-2" />
              <p className="font-black text-sm text-foreground">Nenhum prêmio encontrado.</p>
              <Button
                onClick={openCreateModal}
                size="sm"
                className="mt-3 rounded-xl font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Cadastrar Primeiro Prêmio
              </Button>
            </Surface>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRewards.map((rw) => (
                <Surface
                  key={rw.id}
                  className={cn(
                    'p-5 rounded-2xl border flex flex-col justify-between gap-4 transition',
                    rw.active !== false
                      ? 'border-violet-100 dark:border-violet-900/40 bg-card'
                      : 'border-muted bg-muted/20 opacity-70',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/40 flex items-center justify-center text-2xl shrink-0">
                      {rw.icon || '🎁'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm font-black text-foreground truncate">
                          {rw.name}
                        </strong>
                        <Badge
                          className={cn(
                            'text-[9px] font-black uppercase px-2 py-0',
                            rw.active !== false
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {rw.active !== false ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {rw.description || '—'}
                      </p>
                      <div className="flex items-center gap-3 mt-2 text-xs font-bold">
                        <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                          <Coins className="h-3.5 w-3.5" /> {rw.xp_cost} XP
                        </span>
                        <span className="text-neutral-400">&bull;</span>
                        <span className="text-neutral-500">Estoque: {rw.stock ?? 999} un</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleRewardActive(rw)}
                      className="rounded-xl text-xs font-bold h-8"
                    >
                      <Power className="h-3 w-3 mr-1" />
                      {rw.active !== false ? 'Desativar' : 'Ativar'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(rw)}
                      className="rounded-xl text-xs font-bold border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 h-8"
                    >
                      <Pencil className="h-3 w-3 mr-1" />
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteReward(rw)}
                      className="rounded-xl text-xs font-bold border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-8"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </Surface>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* MODAL CRIAR/EDITAR PRÊMIO */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md rounded-[24px] border-violet-200 dark:border-violet-900/60">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              <Gift className="h-5 w-5 text-violet-600" />
              {editingRewardId ? 'Editar Recompensa' : 'Nova Recompensa'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure o item que ficará disponível na loja de XP para os alunos resgatarem.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div className="grid grid-cols-4 gap-3">
              <div className="space-y-1 col-span-3">
                <Label className="text-xs font-black">Nome da Recompensa *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ex: Teclado Dourado"
                  className="rounded-xl h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-black">Ícone/Emoji</Label>
                <Input
                  value={form.icon}
                  onChange={(e) => setForm((p) => ({ ...p, icon: e.target.value }))}
                  placeholder="⌨️"
                  className="rounded-xl h-9 text-center text-base"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-black">Descrição Completa</Label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Detalhes sobre a entrega, benefícios ou instruções do prêmio..."
                className="rounded-xl text-xs resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-black">Custo em XP *</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.xp_cost}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, xp_cost: Number(e.target.value) || 100 }))
                  }
                  className="rounded-xl h-9 text-xs font-bold"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-black">Estoque Inicial</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm((p) => ({ ...p, stock: Number(e.target.value) || 0 }))}
                  className="rounded-xl h-9 text-xs font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
              <div className="space-y-0.5">
                <Label className="text-xs font-black">Disponível para Resgate</Label>
                <p className="text-[10px] text-muted-foreground">
                  Se inativo, fica oculto da loja de recompensas dos alunos.
                </p>
              </div>
              <Switch
                checked={form.active}
                onCheckedChange={(c) => setForm((p) => ({ ...p, active: c }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              className="rounded-xl font-bold text-xs"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveReward}
              disabled={savingReward}
              className="rounded-xl font-black text-xs bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
            >
              {savingReward && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingRewardId ? 'Salvar Alterações' : 'Cadastrar Recompensa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
