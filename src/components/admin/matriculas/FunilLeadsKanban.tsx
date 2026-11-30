import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  Users,
  Search,
  RotateCcw,
  PhoneCall,
  Mail,
  DollarSign,
  FilterX,
  PlusCircle,
  MoreHorizontal,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  ArrowRight,
  UserCheck,
  Building,
  GraduationCap,
  TrendingUp,
  Percent,
  Clock,
  PieChart,
  CheckCircle2,
  Bell,
  X,
} from 'lucide-react'
import { Surface, EmptyState } from '@/components/community/CommunityUI'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { listCrmLeads, updateCrmLead, createCrmLead, type CrmLead } from '@/services/crmService'
import { FunnelHistoryModal } from '@/components/admin/matriculas/FunnelHistoryModal'
import { useFunnelSparklines } from '@/hooks/useFunnelSparklines'
import { FunnelSparkline } from '@/components/admin/matriculas/FunnelSparkline'

export type FunnelStageId =
  | 'novo'
  | 'contato_inicial'
  | 'proposta'
  | 'negociacao'
  | 'matriculado'
  | 'perdido'

export interface StageConfig {
  id: FunnelStageId
  label: string
  color: string
  borderColor: string
  badgeBg: string
  colBg: string
  iconColor: string
}

export const FUNNEL_STAGES: StageConfig[] = [
  {
    id: 'novo',
    label: 'Novo Lead',
    color: 'text-violet-600 dark:text-violet-400',
    borderColor: 'border-violet-200 dark:border-violet-800',
    badgeBg: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
    colBg: 'bg-violet-50/30 dark:bg-violet-950/10',
    iconColor: 'bg-violet-500',
  },
  {
    id: 'contato_inicial',
    label: 'Contato Inicial',
    color: 'text-blue-600 dark:text-blue-400',
    borderColor: 'border-blue-200 dark:border-blue-800',
    badgeBg: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    colBg: 'bg-blue-50/30 dark:bg-blue-950/10',
    iconColor: 'bg-blue-500',
  },
  {
    id: 'proposta',
    label: 'Proposta Enviada',
    color: 'text-indigo-600 dark:text-indigo-400',
    borderColor: 'border-indigo-200 dark:border-indigo-800',
    badgeBg: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
    colBg: 'bg-indigo-50/30 dark:bg-indigo-950/10',
    iconColor: 'bg-indigo-500',
  },
  {
    id: 'negociacao',
    label: 'Em Negociação',
    color: 'text-amber-600 dark:text-amber-400',
    borderColor: 'border-amber-200 dark:border-amber-800',
    badgeBg: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    colBg: 'bg-amber-50/30 dark:bg-amber-950/10',
    iconColor: 'bg-amber-500',
  },
  {
    id: 'matriculado',
    label: 'Matriculado',
    color: 'text-emerald-600 dark:text-emerald-400',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
    badgeBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    colBg: 'bg-emerald-50/30 dark:bg-emerald-950/10',
    iconColor: 'bg-emerald-500',
  },
  {
    id: 'perdido',
    label: 'Perdido',
    color: 'text-rose-600 dark:text-rose-400',
    borderColor: 'border-rose-200 dark:border-rose-800',
    badgeBg: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    colBg: 'bg-rose-50/30 dark:bg-rose-950/10',
    iconColor: 'bg-rose-500',
  },
]

export function normalizeStage(rawStatus?: string): FunnelStageId {
  const s = (rawStatus || '').toLowerCase().trim()
  if (s === 'contatado' || s === 'contato_inicial') return 'contato_inicial'
  if (s === 'proposta') return 'proposta'
  if (s === 'negociacao') return 'negociacao'
  if (s === 'ganho' || s === 'matriculado') return 'matriculado'
  if (s === 'perdido') return 'perdido'
  return 'novo'
}

export function toDbStatus(
  stage: FunnelStageId,
): 'novo' | 'contatado' | 'negociacao' | 'ganho' | 'perdido' {
  if (stage === 'contato_inicial') return 'contatado'
  if (stage === 'matriculado') return 'ganho'
  if (stage === 'proposta') return 'negociacao'
  if (stage === 'negociacao') return 'negociacao'
  if (stage === 'perdido') return 'perdido'
  return 'novo'
}

const ORIGENS_PADRAO = [
  'Meta Ads',
  'Google Ads',
  'Indicação',
  'Orgânico',
  'WhatsApp',
  'Polo Presencial',
  'Outro',
]

interface FunilLeadsKanbanProps {
  initialLeads?: CrmLead[]
  onOpenNovoLead?: () => void
  onConvertLead?: (lead: CrmLead) => void
  showTitle?: boolean
}

export function FunilLeadsKanban({
  initialLeads,
  onOpenNovoLead,
  onConvertLead,
  showTitle = true,
}: FunilLeadsKanbanProps) {
  const [leads, setLeads] = useState<CrmLead[]>(initialLeads || [])
  const [loading, setLoading] = useState(!initialLeads || initialLeads.length === 0)

  // 1. Estados dos filtros em memória (sessão da página)
  const [filtroEstagio, setFiltroEstagio] = useState<string>('todos')
  const [filtroOrigem, setFiltroOrigem] = useState<string>('todas')
  const [filtroResponsavel, setFiltroResponsavel] = useState<string>('todos')
  const [buscaTexto, setBuscaTexto] = useState<string>('')
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [matriculasDrawerOpen, setMatriculasDrawerOpen] = useState(false)

  // Alerta de alterações no quadro feitas por OUTROS usuários (realtime crm_leads)
  const [boardChangeAlert, setBoardChangeAlert] = useState<{ at: string; count: number } | null>(
    null,
  )
  // IDs mutados nesta sessão/localmente — o echo do realtime não deve gerar alerta
  const localMutatedIds = useRef<Set<string>>(new Set())
  // Janela de silêncio logo após o carregamento via initialLeads (o pai recria leads)
  const lastInitialLeadsSyncAt = useRef<number>(0)
  const lastAlertToastAt = useRef<number>(0)

  // Sparklines de histórico (7 pontos) por métrica — some silenciosamente sem snapshots
  const { sparklineSeries } = useFunnelSparklines()
  const hasSparklineHistory =
    sparklineSeries.total_leads.length > 1 || sparklineSeries.taxa_conversao.length > 1

  // Carregar leads do banco com fallback
  const loadLeads = async () => {
    try {
      setLoading(true)
      const data = await listCrmLeads()
      setLeads(data)
    } catch (err) {
      console.warn('Erro ao carregar leads do CRM:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    lastInitialLeadsSyncAt.current = Date.now()
    if (!initialLeads || initialLeads.length === 0) {
      void loadLeads()
    } else {
      setLeads(initialLeads)
      setLoading(false)
    }
  }, [initialLeads])

  // Realtime subscription para crm_leads
  useEffect(() => {
    let unsubCleanup: (() => Promise<void>) | null = null
    let active = true

    pb.collection('crm_leads')
      .subscribe('*', (e) => {
        if (!active) return
        // Aviso discreto quando a alteração veio de outro usuário:
        // ignora o echo das mudanças feitas aqui e a sincronização inicial do pai.
        const isOwnEcho = localMutatedIds.current.has(e.record.id)
        const withinInitialSyncWindow = Date.now() - lastInitialLeadsSyncAt.current < 2000
        if (!isOwnEcho && !withinInitialSyncWindow) {
          const at = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
          setBoardChangeAlert((prev) => ({ at, count: (prev?.count || 0) + 1 }))
          if (Date.now() - lastAlertToastAt.current > 15000) {
            lastAlertToastAt.current = Date.now()
            toast.info('O quadro de leads foi alterado por outro usuário.', {
              description: 'Use "Recarregar" no alerta do funil para ver o estado mais recente.',
            })
          }
        }
        if (e.action === 'create') {
          setLeads((prev) => [e.record as unknown as CrmLead, ...prev])
        } else if (e.action === 'update') {
          setLeads((prev) =>
            prev.map((l) => (l.id === e.record.id ? (e.record as unknown as CrmLead) : l)),
          )
        } else if (e.action === 'delete') {
          setLeads((prev) => prev.filter((l) => l.id !== e.record.id))
        }
      })
      .then((cleanup) => {
        if (!active) {
          if (typeof cleanup === 'function') cleanup().catch(() => {})
        } else {
          unsubCleanup = typeof cleanup === 'function' ? cleanup : null
        }
      })
      .catch((err) => {
        console.warn('[FunilLeadsKanban] Realtime crm_leads indisponível:', err)
      })

    return () => {
      active = false
      if (unsubCleanup) {
        unsubCleanup().catch(() => {})
      }
    }
  }, [])

  // Lista dinâmica de origens existentes em crm_leads
  const origensDisponiveis = useMemo(() => {
    const set = new Set<string>(ORIGENS_PADRAO)
    for (const lead of leads) {
      if (lead.origem_canal && lead.origem_canal.trim()) {
        set.add(lead.origem_canal.trim())
      }
    }
    return Array.from(set).sort()
  }, [leads])

  // Lista dinâmica de responsáveis / atendentes existentes em crm_leads
  const responsaveisDisponiveis = useMemo(() => {
    const set = new Set<string>()
    for (const lead of leads) {
      if (lead.atendente_nome && lead.atendente_nome.trim()) {
        set.add(lead.atendente_nome.trim())
      } else if (lead.polo && lead.polo.trim()) {
        set.add(lead.polo.trim())
      }
    }
    if (set.size === 0) {
      set.add('Equipe Geral')
      set.add('Consultor Comercial')
      set.add('Atendimento Online')
    }
    return Array.from(set).sort()
  }, [leads])

  // Auto-dispensa o alerta após 60s sem novas alterações
  useEffect(() => {
    if (!boardChangeAlert) return
    const timer = setTimeout(() => setBoardChangeAlert(null), 60000)
    return () => clearTimeout(timer)
  }, [boardChangeAlert])

  // Verificação de se algum filtro está ativo
  const hasActiveFilters =
    filtroEstagio !== 'todos' ||
    filtroOrigem !== 'todas' ||
    filtroResponsavel !== 'todos' ||
    buscaTexto.trim().length > 0

  // 3. Botão "Limpar filtros" que reseta tudo
  const handleResetFilters = () => {
    setFiltroEstagio('todos')
    setFiltroOrigem('todas')
    setFiltroResponsavel('todos')
    setBuscaTexto('')
    toast.info('Filtros do funil resetados.')
  }

  // 2. Filtragem em memória (sessão da página — useState)
  const filteredLeads = useMemo(() => {
    const query = buscaTexto.toLowerCase().trim()

    return leads.filter((lead) => {
      // Filtro por estágio
      if (filtroEstagio !== 'todos') {
        const leadStage = normalizeStage(lead.status)
        if (leadStage !== filtroEstagio) return false
      }

      // Filtro por origem/canal
      if (filtroOrigem !== 'todas') {
        const leadOrigem = (lead.origem_canal || 'Outro').trim()
        if (leadOrigem.toLowerCase() !== filtroOrigem.toLowerCase()) return false
      }

      // Filtro por responsável
      if (filtroResponsavel !== 'todos') {
        const leadResp = (lead.atendente_nome || lead.polo || 'Equipe Geral').trim()
        if (leadResp.toLowerCase() !== filtroResponsavel.toLowerCase()) return false
      }

      // Busca por nome ou email (e curso de interesse)
      if (query.length > 0) {
        const matchNome = (lead.nome || '').toLowerCase().includes(query)
        const matchEmail = (lead.email || '').toLowerCase().includes(query)
        const matchTelefone = (lead.telefone || '').includes(query)
        const matchCurso = (lead.curso_interesse || '').toLowerCase().includes(query)
        if (!matchNome && !matchEmail && !matchTelefone && !matchCurso) return false
      }

      return true
    })
  }, [leads, filtroEstagio, filtroOrigem, filtroResponsavel, buscaTexto])

  // Recálculo dinâmico das contagens por estágio no Kanban
  const stageStats = useMemo(() => {
    const counts: Record<FunnelStageId, { count: number; totalValor: number; leads: CrmLead[] }> = {
      novo: { count: 0, totalValor: 0, leads: [] },
      contato_inicial: { count: 0, totalValor: 0, leads: [] },
      proposta: { count: 0, totalValor: 0, leads: [] },
      negociacao: { count: 0, totalValor: 0, leads: [] },
      matriculado: { count: 0, totalValor: 0, leads: [] },
      perdido: { count: 0, totalValor: 0, leads: [] },
    }

    for (const lead of filteredLeads) {
      const stage = normalizeStage(lead.status)
      counts[stage].count++
      counts[stage].totalValor += Number(lead.valor_estimado) || 497
      counts[stage].leads.push(lead)
    }

    return counts
  }, [filteredLeads])

  // Métricas Consolidadas do Funil (respeitando filtros ativos)
  const funilMetrics = useMemo(() => {
    const totalLeads = filteredLeads.length
    const matriculados = stageStats.matriculado.count
    const taxaConversao = totalLeads > 0 ? (matriculados / totalLeads) * 100 : 0

    // Valor total em negociação (soma dos R$ dos estágios proposta + negociação)
    const valorEmNegociacao = stageStats.proposta.totalValor + stageStats.negociacao.totalValor

    // Ticket médio das matrículas (valor total dos matriculados / quantidade de matriculados)
    const totalValorMatriculados = stageStats.matriculado.totalValor
    const ticketMedio = matriculados > 0 ? totalValorMatriculados / matriculados : 0

    // Tempo médio no funil (dias): do created até a última movimentação (updated) se houver, ou até agora
    let somaDiasNoFunil = 0
    const now = Date.now()
    for (const lead of filteredLeads) {
      const tCreated = lead.created ? new Date(lead.created).getTime() : now
      const tEnd = lead.updated ? new Date(lead.updated).getTime() : now
      const diffDias = Math.max(0, (tEnd - tCreated) / (1000 * 60 * 60 * 24))
      somaDiasNoFunil += diffDias
    }
    const tempoMedioDias = totalLeads > 0 ? somaDiasNoFunil / totalLeads : 0

    // Leads por origem (contagem e percentual para mini visualização de chips/barras)
    const porOrigemMap: Record<string, number> = {}
    for (const lead of filteredLeads) {
      const orig = (lead.origem_canal || 'Outro').trim() || 'Outro'
      porOrigemMap[orig] = (porOrigemMap[orig] || 0) + 1
    }
    const leadsPorOrigem = Object.entries(porOrigemMap)
      .map(([canal, count]) => ({
        canal,
        count,
        percent: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)

    return {
      totalLeads,
      matriculados,
      taxaConversao,
      valorEmNegociacao,
      ticketMedio,
      tempoMedioDias,
      leadsPorOrigem,
    }
  }, [filteredLeads, stageStats])

  // Totalizadores gerais
  const totalValorFiltrado = useMemo(() => {
    return filteredLeads.reduce((acc, curr) => acc + (Number(curr.valor_estimado) || 497), 0)
  }, [filteredLeads])

  // Mover lead entre estágios com atualização otimista
  const handleMoveStage = async (leadId: string, newStage: FunnelStageId) => {
    const lead = leads.find((l) => l.id === leadId)
    if (!lead) return

    const previousStatus = lead.status
    const dbStatus = toDbStatus(newStage)

    // Marca como mutação local: o echo realtime deste update não dispara alerta
    localMutatedIds.current.add(leadId)
    setTimeout(() => localMutatedIds.current.delete(leadId), 5000)

    // Atualização otimista
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              status: dbStatus,
              // Guarda o estágio normalizado para exibição
              notas: l.notas,
            }
          : l,
      ),
    )

    try {
      await updateCrmLead(leadId, { status: dbStatus })
      const stageName = FUNNEL_STAGES.find((s) => s.id === newStage)?.label || newStage
      toast.success(`Lead "${lead.nome}" movido para ${stageName}!`)

      if (newStage === 'matriculado' && onConvertLead) {
        onConvertLead(lead)
      }
    } catch (err) {
      console.error('Erro ao atualizar estágio do lead:', err)
      // Reverte
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: previousStatus } : l)))
      toast.error('Não foi possível mover o lead. Tente novamente.')
    }
  }

  return (
    <div className="space-y-6">
      {/* 0. ALERTA DE ALTERAÇÃO NO QUADRO POR OUTRO USUÁRIO */}
      {boardChangeAlert && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 dark:border-amber-900/60 dark:bg-amber-950/30"
        >
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
            <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            O quadro de leads foi alterado por outro usuário às {boardChangeAlert.at} (
            {boardChangeAlert.count} alteração(ões) recentes). O estado exibido já foi sincronizado
            em tempo real.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                void loadLeads()
                setBoardChangeAlert(null)
                toast.success('Quadro de leads recarregado com os dados mais recentes.')
              }}
              className="h-7 rounded-xl border-amber-300 text-[11px] font-black text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-900/40"
            >
              <RotateCcw className="h-3 w-3 mr-1" aria-hidden="true" />
              Recarregar
            </Button>
            <button
              type="button"
              onClick={() => setBoardChangeAlert(null)}
              aria-label="Dispensar alerta de alteração no quadro"
              className="h-7 w-7 rounded-xl flex items-center justify-center text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/40 transition-colors focus-visible:outline-2 focus-visible:outline-amber-600"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* 1. Header do Funil / Kanban */}
      {showTitle && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-indigo-600 text-white shadow-md">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-tight text-foreground">
                  Funil de Conversão Comercial (Pipeline de Leads)
                </h3>
                <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 font-extrabold text-[10px]">
                  CRM Realtime
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">
                Acompanhe o avanço dos contatos desde a entrada até a matrícula confirmada.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="text-right hidden md:block">
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">
                Valor em Pipeline
              </span>
              <strong className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                R$ {totalValorFiltrado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMatriculasDrawerOpen(true)}
              className="rounded-2xl border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 text-xs font-black h-9 gap-1.5 shadow-2xs"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Ver Matrículas ({funilMetrics.matriculados})
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setHistoryModalOpen(true)}
              className="rounded-2xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 text-xs font-black h-9 gap-1.5 shadow-2xs"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Histórico
            </Button>

            {onOpenNovoLead && (
              <Button
                onClick={onOpenNovoLead}
                className="gradient-button rounded-2xl text-xs font-black shadow-xs h-9 px-3.5"
              >
                <PlusCircle className="h-3.5 w-3.5 mr-1.5" /> Adicionar Lead
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 1.5 LINHA DE MÉTRICAS CONSOLIDADAS DO FUNIL DE LEADS           */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total de Leads */}
        <Surface className="p-3.5 rounded-3xl bg-white/90 dark:bg-card/90 border-violet-100 dark:border-violet-900/40 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-[11px] font-bold">Total de Leads</span>
            <Users className="h-4 w-4 text-violet-600" />
          </div>
          <div>
            <div className="text-xl font-black text-foreground">{funilMetrics.totalLeads}</div>
            <span className="text-[10px] text-muted-foreground font-semibold">no filtro ativo</span>
          </div>
          {hasSparklineHistory && (
            <FunnelSparkline data={sparklineSeries.total_leads} color="#8b5cf6" className="mt-1" />
          )}
        </Surface>

        {/* Taxa de Conversão & Matrículas - Enriquecido com Botão de Abertura da Visão Detalhada */}
        <Surface
          onClick={() => setMatriculasDrawerOpen(true)}
          className="p-3.5 rounded-3xl bg-white/90 dark:bg-card/90 border-violet-100 dark:border-violet-900/40 flex flex-col justify-between cursor-pointer hover:border-emerald-400 dark:hover:border-emerald-600 transition-all shadow-xs group relative overflow-hidden"
          title="Clique para ver lista detalhada de matrículas do período"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-[11px] font-bold group-hover:text-emerald-600 transition-colors">
              Taxa Conversão
            </span>
            <Percent className="h-4 w-4 text-emerald-600" />
          </div>
          <div>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
              <span>{funilMetrics.taxaConversao.toFixed(1)}%</span>
              <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-black px-1.5 py-0">
                Ver lista →
              </Badge>
            </div>
            <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <strong>{funilMetrics.matriculados}</strong> matriculado(s) no filtro
            </span>
          </div>
          {hasSparklineHistory && (
            <FunnelSparkline
              data={sparklineSeries.taxa_conversao}
              color="#10b981"
              className="mt-1"
            />
          )}
        </Surface>

        {/* Valor em Negociação */}
        <Surface className="p-3.5 rounded-3xl bg-white/90 dark:bg-card/90 border-violet-100 dark:border-violet-900/40 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-[11px] font-bold">Em Negociação</span>
            <DollarSign className="h-4 w-4 text-amber-500" />
          </div>
          <div>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400">
              R${' '}
              {funilMetrics.valorEmNegociacao.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
            </div>
            <span className="text-[10px] text-muted-foreground font-semibold">
              proposta + negociacao
            </span>
          </div>
          {hasSparklineHistory && (
            <FunnelSparkline
              data={sparklineSeries.valor_em_negociacao}
              color="#f59e0b"
              className="mt-1"
            />
          )}
        </Surface>

        {/* Ticket Médio */}
        <Surface className="p-3.5 rounded-3xl bg-white/90 dark:bg-card/90 border-violet-100 dark:border-violet-900/40 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-[11px] font-bold">Ticket Médio</span>
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </div>
          <div>
            <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">
              R$ {funilMetrics.ticketMedio.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
            </div>
            <span className="text-[10px] text-muted-foreground font-semibold">por matrícula</span>
          </div>
          {hasSparklineHistory && (
            <FunnelSparkline data={sparklineSeries.ticket_medio} color="#6366f1" className="mt-1" />
          )}
        </Surface>

        {/* Tempo Médio no Funil */}
        <Surface className="p-3.5 rounded-3xl bg-white/90 dark:bg-card/90 border-violet-100 dark:border-violet-900/40 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-[11px] font-bold">Tempo Médio</span>
            <Clock className="h-4 w-4 text-blue-500" />
          </div>
          <div>
            <div className="text-xl font-black text-blue-600 dark:text-blue-400">
              {funilMetrics.tempoMedioDias < 1
                ? `${Math.round(funilMetrics.tempoMedioDias * 24)}h`
                : `${funilMetrics.tempoMedioDias.toFixed(1)}d`}
            </div>
            <span className="text-[10px] text-muted-foreground font-semibold">no pipeline</span>
          </div>
          {hasSparklineHistory && (
            <FunnelSparkline
              data={sparklineSeries.tempo_medio_dias}
              color="#3b82f6"
              className="mt-1"
            />
          )}
        </Surface>

        {/* Leads por Origem (Mini Chips / Barras) */}
        <Surface className="p-3.5 rounded-3xl bg-white/90 dark:bg-card/90 border-violet-100 dark:border-violet-900/40 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-[11px] font-bold">Por Origem</span>
            <PieChart className="h-4 w-4 text-violet-600" />
          </div>
          <div className="space-y-1 overflow-y-auto max-h-[46px] pr-0.5">
            {funilMetrics.leadsPorOrigem.slice(0, 3).map((item) => (
              <div key={item.canal} className="flex items-center justify-between text-[10px]">
                <span
                  className="truncate max-w-[85px] font-semibold text-muted-foreground"
                  title={item.canal}
                >
                  {item.canal}
                </span>
                <span className="font-bold text-foreground">
                  {item.count} <small className="text-muted-foreground">({item.percent}%)</small>
                </span>
              </div>
            ))}
            {funilMetrics.leadsPorOrigem.length === 0 && (
              <span className="text-[10px] text-muted-foreground italic">Sem registros</span>
            )}
          </div>
        </Surface>
      </div>

      {/* ============================================================== */}
      {/* 2. BARRA DE FILTROS ACIMA DO FUNIL / KANBAN                   */}
      {/*    - Estágio (select)                                         */}
      {/*    - Origem/Canal (select)                                    */}
      {/*    - Responsável (select)                                     */}
      {/*    - Busca por nome/email (input)                             */}
      {/*    - Botão "Limpar filtros"                                   */}
      {/* ============================================================== */}
      <Surface className="p-4 space-y-3 bg-white/90 dark:bg-card/90 border-violet-100 dark:border-violet-900/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Campo de Busca por nome/email */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-violet-500" />
            <Input
              type="text"
              placeholder="Buscar por nome, e-mail, telefone ou curso..."
              value={buscaTexto}
              onChange={(e) => setBuscaTexto(e.target.value)}
              className="pl-9 h-10 rounded-2xl bg-muted/30 border-violet-100 dark:border-violet-900/50 text-xs font-medium placeholder:text-muted-foreground focus-visible:ring-violet-500"
            />
          </div>

          {/* Grupo de Selects dos Filtros */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Filtro por Estágio */}
            <div className="w-full sm:w-44">
              <Select value={filtroEstagio} onValueChange={setFiltroEstagio}>
                <SelectTrigger
                  aria-label="Filtrar por estágio"
                  className="h-10 rounded-2xl border-violet-100 dark:border-violet-900/50 bg-white dark:bg-card text-xs font-bold"
                >
                  <SelectValue placeholder="Estágio" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Estágios</SelectItem>
                  {FUNNEL_STAGES.map((st) => (
                    <SelectItem key={st.id} value={st.id}>
                      {st.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Filtro por Origem / Canal */}
            <div className="w-full sm:w-44">
              <Select value={filtroOrigem} onValueChange={setFiltroOrigem}>
                <SelectTrigger
                  aria-label="Filtrar por origem ou canal"
                  className="h-10 rounded-2xl border-violet-100 dark:border-violet-900/50 bg-white dark:bg-card text-xs font-bold"
                >
                  <SelectValue placeholder="Origem / Canal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todos os Canais</SelectItem>
                  {origensDisponiveis.map((orig) => (
                    <SelectItem key={orig} value={orig}>
                      {orig}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Filtro por Responsável */}
            <div className="w-full sm:w-44">
              <Select value={filtroResponsavel} onValueChange={setFiltroResponsavel}>
                <SelectTrigger
                  aria-label="Filtrar por responsável"
                  className="h-10 rounded-2xl border-violet-100 dark:border-violet-900/50 bg-white dark:bg-card text-xs font-bold"
                >
                  <SelectValue placeholder="Responsável" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Responsáveis</SelectItem>
                  {responsaveisDisponiveis.map((resp) => (
                    <SelectItem key={resp} value={resp}>
                      {resp}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Botão Limpar Filtros */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className={cn(
                'h-10 rounded-2xl border-violet-200 dark:border-violet-800 text-xs font-black transition-all gap-1.5',
                hasActiveFilters
                  ? 'text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 border-violet-300 shadow-xs'
                  : 'opacity-50 cursor-not-allowed text-muted-foreground',
              )}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar filtros
            </Button>
          </div>
        </div>

        {/* Barra de Status dos Filtros Ativos e Contagem Dinâmica */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-violet-100/60 dark:border-violet-900/30 text-[11px]">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span>
              Exibindo <strong className="text-foreground">{filteredLeads.length}</strong> de{' '}
              <strong>{leads.length}</strong> leads cadastrados
            </span>
            {hasActiveFilters && (
              <Badge
                variant="secondary"
                className="text-[10px] font-extrabold bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
              >
                Filtros aplicados
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {FUNNEL_STAGES.map((st) => (
              <span
                key={st.id}
                className={cn(
                  'inline-flex items-center gap-1 font-bold text-[10px] px-2 py-0.5 rounded-full',
                  stageStats[st.id].count > 0 ? st.badgeBg : 'text-muted-foreground/60 bg-muted/40',
                )}
              >
                <span className={cn('h-1.5 w-1.5 rounded-full', st.iconColor)} />
                {st.label}: {stageStats[st.id].count}
              </span>
            ))}
          </div>
        </div>
      </Surface>

      {/* ============================================================== */}
      {/* 3. ESTADO VAZIO: se a filtragem não deixar nenhum lead         */}
      {/* ============================================================== */}
      {filteredLeads.length === 0 ? (
        <EmptyState
          icon={<FilterX className="h-6 w-6 text-violet-600" />}
          title="Nenhum lead encontrado com os filtros aplicados"
          description="Nenhum interessado no CRM corresponde à combinação de estágio, origem/canal, responsável ou termo de busca."
          action={
            <div className="flex items-center gap-2 justify-center">
              <Button
                onClick={handleResetFilters}
                className="gradient-button rounded-2xl text-xs font-black shadow-xs gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpar filtros e ver todos ({leads.length})
              </Button>
              {onOpenNovoLead && (
                <Button
                  variant="outline"
                  onClick={onOpenNovoLead}
                  className="rounded-2xl text-xs font-bold border-violet-200 dark:border-violet-800"
                >
                  <PlusCircle className="h-3.5 w-3.5 mr-1" />
                  Cadastrar Novo Lead
                </Button>
              )}
            </div>
          }
        />
      ) : (
        /* ============================================================== */
        /* 4. KANBAN COM OS 6 ESTÁGIOS E CONTAGENS RECALCULADAS           */
        /* ============================================================== */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 overflow-x-auto pb-4">
          {FUNNEL_STAGES.map((stage, stageIdx) => {
            const currentStageData = stageStats[stage.id]
            const stageLeads = currentStageData.leads
            const isFilterActiveForThis = filtroEstagio === 'todos' || filtroEstagio === stage.id

            return (
              <div
                key={stage.id}
                className={cn(
                  'rounded-3xl border p-3.5 flex flex-col min-w-[250px] transition-all',
                  stage.colBg,
                  stage.borderColor,
                  !isFilterActiveForThis && 'opacity-40 grayscale-[40%]',
                )}
              >
                {/* Cabeçalho da Coluna do Kanban com Contagem Dinâmica */}
                <div className="flex items-center justify-between border-b pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2.5 w-2.5 rounded-full shrink-0', stage.iconColor)} />
                    <div>
                      <h4
                        className={cn(
                          'text-xs font-black tracking-tight leading-tight',
                          stage.color,
                        )}
                      >
                        {stage.label}
                      </h4>
                      <span className="text-[10px] text-muted-foreground font-semibold block">
                        R$ {currentStageData.totalValor.toLocaleString('pt-BR')}
                      </span>
                    </div>
                  </div>

                  {/* Badge da Contagem Recalculada */}
                  <Badge
                    className={cn(
                      'font-black text-xs px-2 py-0.5 rounded-full shadow-xs',
                      currentStageData.count > 0 ? stage.badgeBg : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {currentStageData.count}
                  </Badge>
                </div>

                {/* Lista de Cards de Leads na Coluna */}
                <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[680px] pr-0.5 scrollbar-thin">
                  {stageLeads.length === 0 ? (
                    <div className="p-4 rounded-2xl border border-dashed border-violet-200/60 dark:border-violet-900/40 text-center text-[11px] text-muted-foreground italic bg-white/40 dark:bg-card/40">
                      Nenhum lead nesta etapa
                    </div>
                  ) : (
                    stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className={cn(
                          'p-3.5 rounded-2xl bg-white dark:bg-card border shadow-xs transition-all space-y-2.5 group relative',
                          stage.id === 'matriculado'
                            ? 'border-emerald-300 bg-gradient-to-br from-emerald-50/40 to-transparent dark:border-emerald-800/80 dark:from-emerald-950/20 shadow-emerald-500/5 ring-1 ring-emerald-500/20'
                            : 'border-violet-100/80 dark:border-violet-900/40 hover:border-violet-300 dark:hover:border-violet-700',
                        )}
                      >
                        {/* Destaque visual especial no card para leads convertidos/matriculados */}
                        {stage.id === 'matriculado' && (
                          <div className="flex items-center justify-between pb-1 border-b border-emerald-200/60 dark:border-emerald-900/40">
                            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs gap-1">
                              <CheckCircle2 className="h-2.5 w-2.5" /> Matrícula Confirmada
                            </Badge>
                            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                              {(lead as any).data_conversao
                                ? new Date((lead as any).data_conversao).toLocaleDateString('pt-BR')
                                : lead.updated
                                  ? new Date(lead.updated).toLocaleDateString('pt-BR')
                                  : 'Concluído'}
                            </span>
                          </div>
                        )}

                        {/* Nome do Lead e Valor Estimado */}
                        <div className="flex items-start justify-between gap-1.5">
                          <div>
                            <strong className="text-xs font-black text-foreground block line-clamp-1 group-hover:text-violet-600 transition-colors">
                              {lead.nome}
                            </strong>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5 font-medium line-clamp-1">
                              <GraduationCap className="h-3 w-3 text-violet-500 shrink-0" />
                              {lead.curso_interesse || 'Curso Geral'}
                            </p>
                          </div>

                          <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 shrink-0 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded-md">
                            R$ {lead.valor_estimado || 497}
                          </span>
                        </div>

                        {/* Canal de Origem e Responsável */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {lead.origem_canal && (
                            <Badge
                              variant="outline"
                              className="text-[9px] font-bold py-0 px-1.5 rounded-md border-violet-200 dark:border-violet-800"
                            >
                              {lead.origem_canal}
                            </Badge>
                          )}
                          <span
                            className="text-muted-foreground font-semibold truncate max-w-[120px]"
                            title={lead.atendente_nome || lead.polo || 'Geral'}
                          >
                            {lead.atendente_nome || lead.polo || 'Geral'}
                          </span>
                        </div>

                        {/* Notas do Lead */}
                        {lead.notas && (
                          <p className="text-[10px] text-muted-foreground/90 italic bg-muted/30 p-1.5 rounded-xl border border-muted line-clamp-2">
                            "{lead.notas}"
                          </p>
                        )}

                        {/* Contatos (Telefone / WhatsApp / E-mail) */}
                        <div className="flex items-center justify-between pt-1 border-t border-muted/60 text-xs">
                          <div className="flex items-center gap-1.5">
                            {lead.telefone && (
                              <a
                                href={`https://wa.me/55${lead.telefone.replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                title={`Conversar com ${lead.nome} no WhatsApp`}
                                className="h-7 w-7 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white transition-all flex items-center justify-center"
                              >
                                <PhoneCall className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {lead.email && (
                              <a
                                href={`mailto:${lead.email}`}
                                title={`Enviar e-mail para ${lead.email}`}
                                className="h-7 w-7 rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300 hover:bg-violet-600 hover:text-white transition-all flex items-center justify-center"
                              >
                                <Mail className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>

                          {/* Menu para Mover Estágio */}
                          <div className="flex items-center gap-1">
                            {/* Acelerar avanço para o próximo estágio */}
                            {stageIdx < FUNNEL_STAGES.length - 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMoveStage(lead.id, FUNNEL_STAGES[stageIdx + 1].id)
                                }
                                title={`Avançar para ${FUNNEL_STAGES[stageIdx + 1].label}`}
                                className="h-7 px-2 rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300 hover:bg-violet-600 hover:text-white transition-all text-[10px] font-black flex items-center gap-0.5"
                              >
                                Avançar <ChevronRight className="h-3 w-3" />
                              </button>
                            )}

                            {/* Dropdown com todos os estágios */}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-xl hover:bg-muted"
                                  title="Mover estágio"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="w-48 text-xs font-semibold"
                              >
                                <DropdownMenuLabel className="text-[10px] font-black uppercase text-muted-foreground">
                                  Mover Lead de Estágio
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {FUNNEL_STAGES.map((target) => (
                                  <DropdownMenuItem
                                    key={target.id}
                                    disabled={target.id === stage.id}
                                    onClick={() => handleMoveStage(lead.id, target.id)}
                                    className={cn(
                                      'cursor-pointer text-xs font-bold gap-2',
                                      target.id === stage.id && 'opacity-50',
                                    )}
                                  >
                                    <span
                                      className={cn('h-2 w-2 rounded-full', target.iconColor)}
                                    />
                                    {target.label}
                                  </DropdownMenuItem>
                                ))}
                                {onConvertLead && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => onConvertLead(lead)}
                                      className="cursor-pointer text-xs font-black text-emerald-600 dark:text-emerald-400 gap-2"
                                    >
                                      <UserCheck className="h-3.5 w-3.5" /> Converter em Venda
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {/* Modal de Histórico de Métricas do Funil */}
      <FunnelHistoryModal open={historyModalOpen} onOpenChange={setHistoryModalOpen} />

      {/* Modal / Painel Rico de Matrículas do Período */}
      <Dialog open={matriculasDrawerOpen} onOpenChange={setMatriculasDrawerOpen}>
        <DialogContent className="max-w-4xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
                <UserCheck className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  Painel de Matrículas do Período
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Visualização detalhada dos leads convertidos em matrícula respeitando os filtros
                  ativos no funil.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Cards de Resumo da Visão de Matrículas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-2">
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40">
              <span className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300">
                Total de Alunos Matriculados
              </span>
              <div className="text-2xl font-black text-emerald-900 dark:text-emerald-100 mt-1">
                {stageStats.matriculado?.count || 0}
              </div>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                conversão de {funilMetrics.taxaConversao.toFixed(1)}% do funil
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900/40">
              <span className="text-[10px] font-black uppercase text-violet-800 dark:text-violet-300">
                Valor Total Convertido
              </span>
              <div className="text-2xl font-black text-violet-900 dark:text-violet-100 mt-1">
                R${' '}
                {(stageStats.matriculado?.totalValor || 0).toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                })}
              </div>
              <span className="text-[11px] text-violet-700 dark:text-violet-400 font-semibold">
                ticket médio de R${' '}
                {funilMetrics.ticketMedio.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700/60">
              <span className="text-[10px] font-black uppercase text-muted-foreground">
                Canais com Mais Matrículas
              </span>
              <div className="space-y-1 mt-1.5 max-h-[50px] overflow-y-auto">
                {(() => {
                  const matriculadosList = stageStats.matriculado?.leads || []
                  const canaisCount: Record<string, number> = {}
                  matriculadosList.forEach((l) => {
                    const c = l.origem_canal || 'Direto'
                    canaisCount[c] = (canaisCount[c] || 0) + 1
                  })
                  const sorted = Object.entries(canaisCount).sort((a, b) => b[1] - a[1])
                  if (sorted.length === 0) {
                    return (
                      <span className="text-[11px] text-muted-foreground italic">
                        Sem registros
                      </span>
                    )
                  }
                  return sorted.slice(0, 3).map(([canal, cnt]) => (
                    <div
                      key={canal}
                      className="flex justify-between items-center text-xs font-bold"
                    >
                      <span className="truncate max-w-[120px] text-foreground">{canal}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">{cnt} alunos</span>
                    </div>
                  ))
                })()}
              </div>
            </div>
          </div>

          {/* Tabela de Matrículas Detalhadas */}
          <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden mt-2">
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 dark:bg-neutral-800/80 text-[10px] uppercase font-black text-muted-foreground sticky top-0 border-b border-neutral-200 dark:border-neutral-800">
                  <tr>
                    <th className="p-3">Aluno</th>
                    <th className="p-3">Curso de Interesse</th>
                    <th className="p-3">Origem / Canal</th>
                    <th className="p-3 text-right">Valor</th>
                    <th className="p-3 text-right">Data Conversão</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/60">
                  {stageStats.matriculado?.leads?.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-8 text-center text-xs text-muted-foreground italic"
                      >
                        Nenhum lead com matrícula confirmada encontrado nos filtros ativos.
                      </td>
                    </tr>
                  ) : (
                    stageStats.matriculado?.leads?.map((lead) => (
                      <tr
                        key={lead.id}
                        className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors"
                      >
                        <td className="p-3">
                          <div className="font-extrabold text-foreground">{lead.nome}</div>
                          <div className="text-[10px] text-muted-foreground flex items-center gap-2 mt-0.5">
                            {lead.telefone && <span>{lead.telefone}</span>}
                            {lead.email && <span>{lead.email}</span>}
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 font-semibold text-neutral-800 dark:text-neutral-200">
                            <GraduationCap className="h-3 w-3 text-violet-600 shrink-0" />
                            {lead.curso_interesse || 'Curso Geral'}
                          </span>
                        </td>
                        <td className="p-3">
                          <Badge
                            variant="outline"
                            className="text-[10px] font-bold border-violet-200 dark:border-violet-800"
                          >
                            {lead.origem_canal || 'Direto'}
                          </Badge>
                        </td>
                        <td className="p-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                          R$ {lead.valor_estimado || 497}
                        </td>
                        <td className="p-3 text-right text-muted-foreground font-semibold">
                          {(lead as any).data_conversao
                            ? new Date((lead as any).data_conversao).toLocaleDateString('pt-BR')
                            : lead.updated
                              ? new Date(lead.updated).toLocaleDateString('pt-BR')
                              : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <span className="text-[11px] text-muted-foreground">
              Mostrando {stageStats.matriculado?.leads?.length || 0} matrícula(s) convertida(s).
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMatriculasDrawerOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Fechar Painel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
