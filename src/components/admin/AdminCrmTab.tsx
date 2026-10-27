import React, { useState, useEffect, useMemo } from 'react'
import {
  Users,
  Search,
  RotateCcw,
  PhoneCall,
  Mail,
  DollarSign,
  PlusCircle,
  MoreHorizontal,
  ChevronRight,
  TrendingUp,
  Percent,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Sparkles,
  UserCheck,
  Calendar,
  Filter,
  History,
  FileEdit,
  GraduationCap,
  Flame,
  LayoutGrid,
  List,
  Send,
  Building,
  Target,
  Share2,
} from 'lucide-react'
import { Surface, EmptyState } from '@/components/community/CommunityUI'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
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
import {
  listCrmLeads,
  updateCrmLead,
  createCrmLead,
  type CrmLead,
  type CrmLeadHistoryItem,
} from '@/services/crmService'
import { getScoreTierBadgeStyle, type LeadScoreTier } from '@/services/leadScoringService'

// Número do WhatsApp oficial da Donna Simpática
import { DONNA_WHATSAPP_NUMBER } from '@/constants/donna'
export { DONNA_WHATSAPP_NUMBER }

export type CrmFunnelStage = 'novo' | 'em_contato' | 'proposta' | 'fechado_ganho' | 'perdido'

export interface CrmStageConfig {
  id: CrmFunnelStage
  label: string
  color: string
  borderColor: string
  badgeBg: string
  colBg: string
  iconColor: string
}

export const CRM_STAGES: CrmStageConfig[] = [
  {
    id: 'novo',
    label: 'Novo',
    color: 'text-violet-600 dark:text-violet-400',
    borderColor: 'border-violet-200 dark:border-violet-800',
    badgeBg: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
    colBg: 'bg-violet-50/30 dark:bg-violet-950/10',
    iconColor: 'bg-violet-500',
  },
  {
    id: 'em_contato',
    label: 'Em Contato',
    color: 'text-blue-600 dark:text-blue-400',
    borderColor: 'border-blue-200 dark:border-blue-800',
    badgeBg: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    colBg: 'bg-blue-50/30 dark:bg-blue-950/10',
    iconColor: 'bg-blue-500',
  },
  {
    id: 'proposta',
    label: 'Proposta Enviada',
    color: 'text-amber-600 dark:text-amber-400',
    borderColor: 'border-amber-200 dark:border-amber-800',
    badgeBg: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    colBg: 'bg-amber-50/30 dark:bg-amber-950/10',
    iconColor: 'bg-amber-500',
  },
  {
    id: 'fechado_ganho',
    label: 'Fechado Ganho',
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

export const CRM_ORIGENS = [
  'Orgânico',
  'Meta Ads',
  'Google Ads',
  'WhatsApp',
  'E-mail Marketing',
  'Indicação',
  'Outro',
]

/**
 * Normaliza status legado/campo de banco para os estágios do funil do CRM
 */
export function normalizeCrmStage(lead: CrmLead): CrmFunnelStage {
  if (lead.funnel_stage) {
    if (lead.funnel_stage === 'fechado_ganho') return 'fechado_ganho'
    if (lead.funnel_stage === 'em_contato') return 'em_contato'
    if (lead.funnel_stage === 'proposta') return 'proposta'
    if (lead.funnel_stage === 'perdido') return 'perdido'
    if (lead.funnel_stage === 'novo') return 'novo'
  }
  const s = (lead.status || '').toLowerCase().trim()
  if (s === 'ganho' || s === 'matriculado') return 'fechado_ganho'
  if (s === 'contatado' || s === 'contato_inicial') return 'em_contato'
  if (s === 'negociacao' || s === 'proposta') return 'proposta'
  if (s === 'perdido') return 'perdido'
  return 'novo'
}

/**
 * Retorna status compatível com a constraint do PocketBase
 */
export function mapStageToDbStatus(
  stage: CrmFunnelStage,
): 'novo' | 'contatado' | 'negociacao' | 'ganho' | 'perdido' {
  switch (stage) {
    case 'em_contato':
      return 'contatado'
    case 'proposta':
      return 'negociacao'
    case 'fechado_ganho':
      return 'ganho'
    case 'perdido':
      return 'perdido'
    case 'novo':
    default:
      return 'novo'
  }
}

/**
 * Calcula score dinâmico 0-100 caso o lead não possua persistido
 */
export function getLeadScore(lead: CrmLead): number {
  if (typeof lead.score === 'number' && !isNaN(lead.score)) {
    return Math.min(100, Math.max(0, lead.score))
  }
  // Cálculo baseado em sinais
  let s = 25
  const canal = (lead.origem_canal || '').toLowerCase()
  if (canal.includes('meta') || canal.includes('google')) s += 20
  if (canal.includes('indicação') || canal.includes('indicacao')) s += 30
  if (canal.includes('whatsapp')) s += 25
  if (canal.includes('e-mail') || canal.includes('email')) s += 15

  const stage = normalizeCrmStage(lead)
  if (stage === 'em_contato') s += 15
  if (stage === 'proposta') s += 30
  if (stage === 'fechado_ganho') s = 100
  if (stage === 'perdido') s = 10

  if (lead.telefone) s += 10
  if (lead.email) s += 5

  return Math.min(100, Math.max(0, s))
}

export function AdminCrmTab() {
  const [leads, setLeads] = useState<CrmLead[]>([])
  const [loading, setLoading] = useState(true)

  // Modos de exibição e filtros
  const [viewMode, setViewMode] = useState<'kanban' | 'tabela'>('kanban')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [filtroCanal, setFiltroCanal] = useState<string>('todos')
  const [filtroPeriodo, setFiltroPeriodo] = useState<'todos' | '7d' | '30d' | 'mes_atual'>('todos')
  const [buscaTexto, setBuscaTexto] = useState('')

  // Modais de detalhes, novo lead, converter
  const [selectedLead, setSelectedLead] = useState<CrmLead | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [newLeadModalOpen, setNewLeadModalOpen] = useState(false)
  const [convertModalOpen, setConvertModalOpen] = useState(false)
  const [converting, setConverting] = useState(false)

  // Novo lead form
  const [newLeadForm, setNewLeadForm] = useState({
    nome: '',
    email: '',
    telefone: '',
    curso_interesse: '',
    origem_canal: 'WhatsApp',
    valor_estimado: 497,
    notas: '',
  })
  const [savingLead, setSavingLead] = useState(false)

  // Nota rápida no modal de detalhes
  const [novaNota, setNovaNota] = useState('')
  const [savingNota, setSavingNota] = useState(false)

  // Carregar dados de crm_leads
  const loadData = async (force = false) => {
    setLoading(true)
    try {
      const data = await listCrmLeads(undefined, force)
      setLeads(data)
    } catch (err) {
      console.warn('Erro ao carregar leads do CRM:', err)
      toast.error('Não foi possível carregar os leads do CRM.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Inscrição em tempo real (PocketBase Realtime)
  useEffect(() => {
    let unsubCleanup: (() => Promise<void>) | null = null
    let active = true

    pb.collection('crm_leads')
      .subscribe('*', (e) => {
        if (!active) return
        if (e.action === 'create') {
          setLeads((prev) => [e.record as unknown as CrmLead, ...prev])
        } else if (e.action === 'update') {
          setLeads((prev) =>
            prev.map((l) => (l.id === e.record.id ? (e.record as unknown as CrmLead) : l)),
          )
          setSelectedLead((current) =>
            current && current.id === e.record.id ? (e.record as unknown as CrmLead) : current,
          )
        } else if (e.action === 'delete') {
          setLeads((prev) => prev.filter((l) => l.id !== e.record.id))
          setSelectedLead((current) => (current && current.id === e.record.id ? null : current))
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
        console.warn('[AdminCrmTab] Realtime crm_leads indisponível:', err)
      })

    return () => {
      active = false
      if (unsubCleanup) unsubCleanup().catch(() => {})
    }
  }, [])

  // Filtragem dos leads
  const filteredLeads = useMemo(() => {
    const query = buscaTexto.toLowerCase().trim()
    const now = new Date()

    return leads.filter((lead) => {
      // 1. Filtro por status do funil
      if (filtroStatus !== 'todos') {
        const stage = normalizeCrmStage(lead)
        if (stage !== filtroStatus) return false
      }

      // 2. Filtro por canal de origem
      if (filtroCanal !== 'todos') {
        const canal = (lead.origem_canal || 'Outro').toLowerCase()
        if (canal !== filtroCanal.toLowerCase()) return false
      }

      // 3. Filtro por período de criação
      if (filtroPeriodo !== 'todos' && lead.created) {
        const leadDate = new Date(lead.created)
        if (filtroPeriodo === '7d') {
          const limit = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          if (leadDate < limit) return false
        } else if (filtroPeriodo === '30d') {
          const limit = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          if (leadDate < limit) return false
        } else if (filtroPeriodo === 'mes_atual') {
          if (
            leadDate.getMonth() !== now.getMonth() ||
            leadDate.getFullYear() !== now.getFullYear()
          ) {
            return false
          }
        }
      }

      // 4. Busca por nome, e-mail ou telefone
      if (query) {
        const matchNome = (lead.nome || '').toLowerCase().includes(query)
        const matchEmail = (lead.email || '').toLowerCase().includes(query)
        const matchTelefone =
          (lead.telefone || '').replace(/\D/g, '').includes(query.replace(/\D/g, '')) ||
          (lead.telefone || '').toLowerCase().includes(query)
        const matchCurso = (lead.curso_interesse || '').toLowerCase().includes(query)
        if (!matchNome && !matchEmail && !matchTelefone && !matchCurso) return false
      }

      return true
    })
  }, [leads, filtroStatus, filtroCanal, filtroPeriodo, buscaTexto])

  // Métricas do topo
  const kpis = useMemo(() => {
    const totalLeads = leads.length
    const now = new Date()

    const fechadosGanhos = leads.filter((l) => normalizeCrmStage(l) === 'fechado_ganho')
    const totalGanhos = fechadosGanhos.length

    // Leads ganhos no mês atual
    const ganhosNoMes = fechadosGanhos.filter((l) => {
      const d = l.updated || l.created
      if (!d) return false
      const dt = new Date(d)
      return dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear()
    }).length

    // Conversão do funil (%)
    const taxaConversao = totalLeads > 0 ? (totalGanhos / totalLeads) * 100 : 0

    // Tempo médio de resposta / contato (horas): diferença entre created e last_contact_at (ou updated)
    let somaHoras = 0
    let contatados = 0
    for (const lead of leads) {
      if (lead.created && (lead.last_contact_at || lead.updated)) {
        const t0 = new Date(lead.created).getTime()
        const t1 = new Date(lead.last_contact_at || lead.updated!).getTime()
        const diffH = Math.max(0, (t1 - t0) / (1000 * 60 * 60))
        if (diffH > 0) {
          somaHoras += diffH
          contatados++
        }
      }
    }
    const tempoMedioHoras = contatados > 0 ? somaHoras / contatados : 3.5

    // Total em pipeline (soma dos valores em aberto)
    const emAberto = leads.filter((l) => {
      const st = normalizeCrmStage(l)
      return st === 'novo' || st === 'em_contato' || st === 'proposta'
    })
    const valorPipeline = emAberto.reduce((acc, c) => acc + (Number(c.valor_estimado) || 497), 0)

    return {
      totalLeads,
      taxaConversao,
      ganhosNoMes,
      totalGanhos,
      tempoMedioHoras,
      valorPipeline,
    }
  }, [leads])

  // Contagens por estágio
  const leadsPorEstagio = useMemo(() => {
    const mapa: Record<CrmFunnelStage, CrmLead[]> = {
      novo: [],
      em_contato: [],
      proposta: [],
      fechado_ganho: [],
      perdido: [],
    }
    for (const lead of filteredLeads) {
      const st = normalizeCrmStage(lead)
      mapa[st].push(lead)
    }
    return mapa
  }, [filteredLeads])

  // Ação: Mudar estágio de um lead
  const handleChangeStage = async (lead: CrmLead, novoEstagio: CrmFunnelStage) => {
    const estagioAnterior = normalizeCrmStage(lead)
    if (estagioAnterior === novoEstagio) return

    const dbStatus = mapStageToDbStatus(novoEstagio)
    const agora = new Date().toISOString()

    const novoHistorico: CrmLeadHistoryItem = {
      id: `h_${Date.now()}`,
      at: agora,
      tipo: novoEstagio === 'fechado_ganho' ? 'conversao' : 'mudanca_status',
      descricao: `Status alterado de "${CRM_STAGES.find((s) => s.id === estagioAnterior)?.label}" para "${CRM_STAGES.find((s) => s.id === novoEstagio)?.label}".`,
    }

    const historicoAtual: CrmLeadHistoryItem[] = Array.isArray(lead.history)
      ? [...lead.history, novoHistorico]
      : [novoHistorico]

    // Atualização otimista
    setLeads((prev) =>
      prev.map((l) =>
        l.id === lead.id
          ? {
              ...l,
              status: dbStatus,
              funnel_stage: novoEstagio,
              history: historicoAtual,
            }
          : l,
      ),
    )

    try {
      await updateCrmLead(lead.id, {
        status: dbStatus,
        funnel_stage: novoEstagio,
        history: historicoAtual,
      })
      toast.success(
        `Lead "${lead.nome}" movido para ${CRM_STAGES.find((s) => s.id === novoEstagio)?.label}!`,
      )
    } catch (err) {
      console.error('Erro ao atualizar estágio do lead:', err)
      toast.error('Erro ao atualizar status do lead.')
      void loadData(true)
    }
  }

  // Ação: Registrar contato feito
  const handleRegistrarContato = async (lead: CrmLead, metodo = 'WhatsApp') => {
    const agora = new Date().toISOString()
    const novoHistorico: CrmLeadHistoryItem = {
      id: `h_${Date.now()}`,
      at: agora,
      tipo: 'contato',
      descricao: `Contato realizado via ${metodo} com o lead.`,
    }
    const historicoAtual: CrmLeadHistoryItem[] = Array.isArray(lead.history)
      ? [...lead.history, novoHistorico]
      : [novoHistorico]

    const novasTentativas = (lead.tentativas_ligacao || 0) + 1
    const novoEstagio: CrmFunnelStage =
      normalizeCrmStage(lead) === 'novo' ? 'em_contato' : normalizeCrmStage(lead)

    setLeads((prev) =>
      prev.map((l) =>
        l.id === lead.id
          ? {
              ...l,
              last_contact_at: agora,
              tentativas_ligacao: novasTentativas,
              funnel_stage: novoEstagio,
              status: mapStageToDbStatus(novoEstagio),
              history: historicoAtual,
            }
          : l,
      ),
    )

    try {
      await updateCrmLead(lead.id, {
        last_contact_at: agora,
        tentativas_ligacao: novasTentativas,
        funnel_stage: novoEstagio,
        status: mapStageToDbStatus(novoEstagio),
        history: historicoAtual,
      })
      toast.success(`Contato registrado com sucesso para ${lead.nome}!`)
    } catch {
      toast.error('Erro ao registrar contato.')
      void loadData()
    }
  }

  // Ação: Abrir conversa no WhatsApp da Donna ou do lead
  const handleOpenWhatsAppDonna = (lead: CrmLead) => {
    const leadPhoneClean = (lead.telefone || '').replace(/\D/g, '')
    const targetPhone = leadPhoneClean ? `55${leadPhoneClean}` : DONNA_WHATSAPP_NUMBER

    const msg = encodeURIComponent(
      `Olá ${lead.nome}! Aqui é a Donna da Comunidade MudarCurso. Vi seu interesse no ${lead.curso_interesse || 'curso'} e estou à disposição para te apresentar as condições especiais e tirar dúvidas!`,
    )
    const waUrl = `https://wa.me/${targetPhone}?text=${msg}`
    window.open(waUrl, '_blank')
    void handleRegistrarContato(lead, 'WhatsApp Donna')
  }

  // Ação: Salvar nova nota no modal de detalhes
  const handleAddNota = async () => {
    if (!selectedLead || !novaNota.trim()) return
    setSavingNota(true)
    const agora = new Date().toISOString()

    const novoHistorico: CrmLeadHistoryItem = {
      id: `h_${Date.now()}`,
      at: agora,
      tipo: 'nota',
      descricao: `Nota: "${novaNota.trim()}"`,
    }
    const historicoAtual: CrmLeadHistoryItem[] = Array.isArray(selectedLead.history)
      ? [...selectedLead.history, novoHistorico]
      : [novoHistorico]

    const notasCompostas = selectedLead.notas
      ? `${selectedLead.notas}\n\n[${new Date().toLocaleDateString('pt-BR')}]: ${novaNota.trim()}`
      : novaNota.trim()

    try {
      const updated = await updateCrmLead(selectedLead.id, {
        notas: notasCompostas,
        history: historicoAtual,
      })
      setSelectedLead(updated)
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
      setNovaNota('')
      toast.success('Nota salva com sucesso!')
    } catch {
      toast.error('Erro ao salvar nota.')
    } finally {
      setSavingNota(false)
    }
  }

  // Ação: Criar novo lead manualmente
  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLeadForm.nome.trim()) {
      toast.error('Nome do lead é obrigatório.')
      return
    }

    setSavingLead(true)
    try {
      const agora = new Date().toISOString()
      const initHist: CrmLeadHistoryItem[] = [
        {
          id: `h_${Date.now()}`,
          at: agora,
          tipo: 'criado',
          descricao: `Lead cadastrado manualmente no CRM.`,
        },
      ]

      const created = await createCrmLead({
        nome: newLeadForm.nome.trim(),
        email: newLeadForm.email.trim(),
        telefone: newLeadForm.telefone.trim(),
        curso_interesse: newLeadForm.curso_interesse.trim() || 'Curso Geral MudarCurso',
        origem_canal: newLeadForm.origem_canal,
        status: 'novo',
        funnel_stage: 'novo',
        valor_estimado: Number(newLeadForm.valor_estimado) || 497,
        notas: newLeadForm.notas.trim(),
        history: initHist,
        score: 35,
      })

      setLeads((prev) => [created, ...prev])
      setNewLeadModalOpen(false)
      setNewLeadForm({
        nome: '',
        email: '',
        telefone: '',
        curso_interesse: '',
        origem_canal: 'WhatsApp',
        valor_estimado: 497,
        notas: '',
      })
      toast.success(`Lead ${created.nome} cadastrado com sucesso!`)
    } catch (err) {
      console.error('Erro ao criar lead:', err)
      toast.error('Não foi possível cadastrar o lead.')
    } finally {
      setSavingLead(false)
    }
  }

  // Ação: Converter lead em Matrícula / Venda
  const handleConvertLeadToEnrollment = async () => {
    if (!selectedLead) return
    setConverting(true)
    try {
      const agora = new Date().toISOString()
      const valor = Number(selectedLead.valor_estimado) || 497

      // Cria registro em crm_sales
      await pb.collection('crm_sales').create({
        aluno_nome: selectedLead.nome,
        aluno_email: selectedLead.email || '',
        aluno_telefone: selectedLead.telefone || '',
        curso_nome: selectedLead.curso_interesse || 'Curso Geral',
        valor,
        forma_pagamento: 'PIX',
        status: 'pago',
        lead_origem: selectedLead.origem_canal || 'CRM',
      })

      // Atualiza o lead como Fechado Ganho com histórico
      const novoHistorico: CrmLeadHistoryItem = {
        id: `h_${Date.now()}`,
        at: agora,
        tipo: 'conversao',
        descricao: `Convertido em Matrícula/Venda oficial no valor de R$ ${valor}.`,
      }
      const historicoAtual: CrmLeadHistoryItem[] = Array.isArray(selectedLead.history)
        ? [...selectedLead.history, novoHistorico]
        : [novoHistorico]

      const updated = await updateCrmLead(selectedLead.id, {
        status: 'ganho',
        funnel_stage: 'fechado_ganho',
        score: 100,
        score_tier: 'Muito Quente',
        history: historicoAtual,
      })

      setSelectedLead(updated)
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
      setConvertModalOpen(false)
      toast.success(`🎉 Parabéns! Lead ${selectedLead.nome} convertido em matrícula!`)
    } catch (err) {
      console.error('Erro ao converter lead:', err)
      toast.error('Erro ao converter lead em matrícula.')
    } finally {
      setConverting(false)
    }
  }

  const resetFilters = () => {
    setFiltroStatus('todos')
    setFiltroCanal('todos')
    setFiltroPeriodo('todos')
    setBuscaTexto('')
    toast.info('Filtros resetados.')
  }

  const hasActiveFilters =
    filtroStatus !== 'todos' ||
    filtroCanal !== 'todos' ||
    filtroPeriodo !== 'todos' ||
    buscaTexto.trim().length > 0

  return (
    <div className="space-y-6">
      {/* 1. CABEÇALHO DO CRM */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-pink-500 text-white shadow-md">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-foreground">CRM & Pipeline de Vendas</h2>
                <Badge className="bg-emerald-600 text-white font-extrabold text-[10px]">
                  Operacional Ativo
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Funil de captação de leads, atendimento WhatsApp Donna, registro de contatos e
                conversão.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Alternar Visualização Kanban / Lista */}
          <div className="flex items-center bg-muted/80 p-1 rounded-xl text-xs font-bold border border-border">
            <button
              onClick={() => setViewMode('kanban')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all',
                viewMode === 'kanban'
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              onClick={() => setViewMode('tabela')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all',
                viewMode === 'tabela'
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <List className="h-3.5 w-3.5" />
              Tabela
            </button>
          </div>

          <Button
            onClick={() => setNewLeadModalOpen(true)}
            className="gradient-button rounded-xl text-xs font-black gap-1.5 h-9 shadow-xs"
          >
            <PlusCircle className="h-4 w-4" />
            Novo Lead
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData()}
            disabled={loading}
            className="rounded-xl text-xs font-bold h-9"
            title="Atualizar dados"
          >
            <RotateCcw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {/* 2. MÉTRICAS NO TOPO (KPIS DO FUNIL) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Total de Leads */}
        <Surface className="p-4 rounded-2xl border bg-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total de Leads</span>
            <Users className="h-4 w-4 text-violet-600" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-foreground">{kpis.totalLeads}</div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Pipeline: R$ {kpis.valorPipeline.toLocaleString('pt-BR')}
            </p>
          </div>
        </Surface>

        {/* Conversão do Funil */}
        <Surface className="p-4 rounded-2xl border bg-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Conversão do Funil
            </span>
            <Percent className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {kpis.taxaConversao.toFixed(1)}%
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {kpis.totalGanhos} matrícula(s) fechada(s)
            </p>
          </div>
        </Surface>

        {/* Ganhos no Mês */}
        <Surface className="p-4 rounded-2xl border bg-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">Ganhos no Mês</span>
            <CheckCircle2 className="h-4 w-4 text-pink-600" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-pink-600 dark:text-pink-400">
              {kpis.ganhosNoMes}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Mês de referência atual</p>
          </div>
        </Surface>

        {/* Tempo Médio de Resposta */}
        <Surface className="p-4 rounded-2xl border bg-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Tempo de Resposta
            </span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
              {kpis.tempoMedioHoras < 1
                ? `${Math.round(kpis.tempoMedioHoras * 60)} min`
                : `${kpis.tempoMedioHoras.toFixed(1)} h`}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Média do primeiro contato</p>
          </div>
        </Surface>
      </div>

      {/* 3. BARRA DE FILTROS E BUSCA */}
      <Surface className="p-4 rounded-2xl border bg-card space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Busca por Nome, E-mail ou Telefone */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar por nome, e-mail ou telefone..."
              value={buscaTexto}
              onChange={(e) => setBuscaTexto(e.target.value)}
              className="pl-9 h-10 rounded-xl bg-muted/40 text-xs font-medium"
            />
          </div>

          {/* Filtros em Linha */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filtro de Status */}
            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger className="w-36 sm:w-40 h-10 rounded-xl text-xs font-bold">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Status</SelectItem>
                {CRM_STAGES.map((st) => (
                  <SelectItem key={st.id} value={st.id}>
                    {st.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Filtro de Canal de Origem */}
            <Select value={filtroCanal} onValueChange={setFiltroCanal}>
              <SelectTrigger className="w-36 sm:w-44 h-10 rounded-xl text-xs font-bold">
                <SelectValue placeholder="Canal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Canais</SelectItem>
                {CRM_ORIGENS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Filtro de Período */}
            <Select value={filtroPeriodo} onValueChange={(v: any) => setFiltroPeriodo(v)}>
              <SelectTrigger className="w-32 sm:w-36 h-10 rounded-xl text-xs font-bold">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todo o histórico</SelectItem>
                <SelectItem value="7d">Últimos 7 dias</SelectItem>
                <SelectItem value="30d">Últimos 30 dias</SelectItem>
                <SelectItem value="mes_atual">Mês Atual</SelectItem>
              </SelectContent>
            </Select>

            {/* Botão Resetar */}
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className={cn(
                'h-10 rounded-xl text-xs font-bold gap-1',
                hasActiveFilters
                  ? 'border-violet-300 text-violet-700 hover:bg-violet-50'
                  : 'opacity-50 cursor-not-allowed',
              )}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar
            </Button>
          </div>
        </div>

        {/* Resumo de itens filtrados */}
        <div className="flex items-center justify-between pt-2 border-t text-[11px] text-muted-foreground">
          <span>
            Exibindo <strong>{filteredLeads.length}</strong> de <strong>{leads.length}</strong>{' '}
            leads
          </span>
          <div className="flex items-center gap-1.5">
            {CRM_STAGES.map((st) => (
              <span
                key={st.id}
                className={cn('px-2 py-0.5 rounded-full font-bold text-[10px]', st.badgeBg)}
              >
                {st.label}: {leadsPorEstagio[st.id]?.length || 0}
              </span>
            ))}
          </div>
        </div>
      </Surface>

      {/* 4. ESTADO VAZIO OU CORPO PRINCIPAL */}
      {filteredLeads.length === 0 ? (
        <EmptyState
          icon={<Users className="h-8 w-8 text-violet-500" />}
          title="Nenhum lead encontrado"
          description={
            hasActiveFilters
              ? 'Tente ajustar ou limpar os filtros para ver outros contatos.'
              : 'Nenhum lead cadastrado ainda no pipeline comercial. Cadastre o primeiro lead!'
          }
          action={
            hasActiveFilters ? (
              <Button
                onClick={resetFilters}
                className="gradient-button rounded-xl text-xs font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Limpar Filtros
              </Button>
            ) : (
              <Button
                onClick={() => setNewLeadModalOpen(true)}
                className="gradient-button rounded-xl text-xs font-bold"
              >
                <PlusCircle className="h-3.5 w-3.5 mr-1" />
                Cadastrar Primeiro Lead
              </Button>
            )
          }
        />
      ) : viewMode === 'kanban' ? (
        /* VISÃO KANBAN DO FUNIL */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 overflow-x-auto pb-4">
          {CRM_STAGES.map((stage) => {
            const stageLeads = leadsPorEstagio[stage.id] || []
            const totalStageValor = stageLeads.reduce(
              (acc, c) => acc + (Number(c.valor_estimado) || 497),
              0,
            )

            return (
              <div
                key={stage.id}
                className={cn(
                  'rounded-3xl border p-3 flex flex-col min-w-[260px] transition-all',
                  stage.colBg,
                  stage.borderColor,
                )}
              >
                {/* Header da Coluna */}
                <div className="flex items-center justify-between border-b pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2.5 w-2.5 rounded-full shrink-0', stage.iconColor)} />
                    <div>
                      <h4 className={cn('text-xs font-black tracking-tight', stage.color)}>
                        {stage.label}
                      </h4>
                      <span className="text-[10px] text-muted-foreground font-semibold block">
                        R$ {totalStageValor.toLocaleString('pt-BR')}
                      </span>
                    </div>
                  </div>
                  <Badge
                    className={cn('font-black text-xs px-2 py-0.5 rounded-full', stage.badgeBg)}
                  >
                    {stageLeads.length}
                  </Badge>
                </div>

                {/* Cards da Coluna */}
                <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[640px] pr-0.5">
                  {stageLeads.length === 0 ? (
                    <div className="p-4 rounded-2xl border border-dashed border-violet-200/60 dark:border-violet-900/40 text-center text-[11px] text-muted-foreground italic bg-background/50">
                      Nenhum lead nesta etapa
                    </div>
                  ) : (
                    stageLeads.map((lead) => {
                      const score = getLeadScore(lead)
                      const tier: LeadScoreTier =
                        score >= 90
                          ? 'Muito Quente'
                          : score >= 70
                            ? 'Quente'
                            : score >= 40
                              ? 'Morno'
                              : 'Frio'
                      const tierStyle = getScoreTierBadgeStyle(tier)

                      return (
                        <div
                          key={lead.id}
                          className="p-3.5 rounded-2xl bg-card border border-border shadow-xs hover:border-violet-400 transition-all space-y-2.5 group"
                        >
                          {/* Topo do Card: Nome e Score */}
                          <div className="flex items-start justify-between gap-1.5">
                            <div>
                              <button
                                onClick={() => {
                                  setSelectedLead(lead)
                                  setDetailModalOpen(true)
                                }}
                                className="text-left text-xs font-black text-foreground hover:text-violet-600 transition-colors line-clamp-1"
                              >
                                {lead.nome}
                              </button>
                              <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5 font-medium line-clamp-1">
                                <GraduationCap className="h-3 w-3 text-violet-500 shrink-0" />
                                {lead.curso_interesse || 'Curso Geral'}
                              </p>
                            </div>

                            {/* Badge de Score 0-100 */}
                            <Badge
                              className={cn(
                                'text-[10px] font-black px-1.5 py-0.5 rounded-md border shrink-0',
                                tierStyle.badgeClass,
                              )}
                              title={`Score ${score}/100 (${tier})`}
                            >
                              <Flame className="h-3 w-3 mr-0.5 inline" />
                              {score}
                            </Badge>
                          </div>

                          {/* Canal e Valor Estimado */}
                          <div className="flex items-center justify-between text-[11px]">
                            <Badge
                              variant="outline"
                              className="text-[9px] font-bold py-0 px-1.5 rounded-md border-violet-200 dark:border-violet-800"
                            >
                              {lead.origem_canal || 'Orgânico'}
                            </Badge>
                            <span className="font-black text-emerald-600 dark:text-emerald-400">
                              R$ {lead.valor_estimado || 497}
                            </span>
                          </div>

                          {/* Notas curtas */}
                          {lead.notas && (
                            <p className="text-[10px] text-muted-foreground/90 italic bg-muted/30 p-1.5 rounded-xl border border-muted line-clamp-2">
                              "{lead.notas}"
                            </p>
                          )}

                          {/* Ações Rápidas do Card */}
                          <div className="flex items-center justify-between pt-1 border-t border-muted/60">
                            <div className="flex items-center gap-1">
                              {/* WhatsApp Donna */}
                              <button
                                type="button"
                                onClick={() => handleOpenWhatsAppDonna(lead)}
                                title="Conversar no WhatsApp da Donna (5569992680811)"
                                className="h-7 w-7 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white transition-all flex items-center justify-center"
                              >
                                <PhoneCall className="h-3.5 w-3.5" />
                              </button>

                              {/* Registrar Contato */}
                              <button
                                type="button"
                                onClick={() =>
                                  void handleRegistrarContato(lead, 'Telefone/Ligação')
                                }
                                title="Registrar contato realizado"
                                className="h-7 w-7 rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300 hover:bg-violet-600 hover:text-white transition-all flex items-center justify-center"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                              </button>

                              {/* Ver Detalhes */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedLead(lead)
                                  setDetailModalOpen(true)
                                }}
                                title="Abrir histórico e notas"
                                className="h-7 w-7 rounded-xl bg-muted text-muted-foreground hover:text-foreground transition-all flex items-center justify-center"
                              >
                                <History className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {/* Dropdown Mover Estágio ou Converter */}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-xl hover:bg-muted"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="w-48 text-xs font-semibold"
                              >
                                <DropdownMenuLabel className="text-[10px] font-black uppercase text-muted-foreground">
                                  Alterar Estágio
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {CRM_STAGES.map((target) => (
                                  <DropdownMenuItem
                                    key={target.id}
                                    disabled={target.id === stage.id}
                                    onClick={() => void handleChangeStage(lead, target.id)}
                                    className="cursor-pointer text-xs font-bold gap-2"
                                  >
                                    <span
                                      className={cn('h-2 w-2 rounded-full', target.iconColor)}
                                    />
                                    {target.label}
                                  </DropdownMenuItem>
                                ))}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedLead(lead)
                                    setConvertModalOpen(true)
                                  }}
                                  className="cursor-pointer text-xs font-black text-emerald-600 dark:text-emerald-400 gap-2"
                                >
                                  <UserCheck className="h-3.5 w-3.5" /> Converter em Matrícula
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* VISÃO TABELA COMPLETA COM DADOS REAIS */
        <Surface className="rounded-2xl border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-[10px] font-black uppercase tracking-wider text-muted-foreground border-b">
                <tr>
                  <th className="py-3 px-4">Lead & Contato</th>
                  <th className="py-3 px-4">Curso de Interesse</th>
                  <th className="py-3 px-4">Canal Origem</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Status Funil</th>
                  <th className="py-3 px-4">Valor Estimado</th>
                  <th className="py-3 px-4">Último Contato</th>
                  <th className="py-3 px-4 text-right">Ações Rápidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredLeads.map((lead) => {
                  const stage = normalizeCrmStage(lead)
                  const stageCfg = CRM_STAGES.find((s) => s.id === stage) || CRM_STAGES[0]
                  const score = getLeadScore(lead)
                  const tier: LeadScoreTier =
                    score >= 90
                      ? 'Muito Quente'
                      : score >= 70
                        ? 'Quente'
                        : score >= 40
                          ? 'Morno'
                          : 'Frio'
                  const tierStyle = getScoreTierBadgeStyle(tier)

                  return (
                    <tr key={lead.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          onClick={() => {
                            setSelectedLead(lead)
                            setDetailModalOpen(true)
                          }}
                          className="font-black text-foreground hover:text-violet-600 block text-left"
                        >
                          {lead.nome}
                        </button>
                        <div className="text-[10px] text-muted-foreground flex items-center gap-2 mt-0.5">
                          {lead.telefone && <span>{lead.telefone}</span>}
                          {lead.email && <span>{lead.email}</span>}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-foreground">
                          {lead.curso_interesse || 'Curso Geral'}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold border-violet-200 dark:border-violet-800"
                        >
                          {lead.origem_canal || 'Orgânico'}
                        </Badge>
                      </td>

                      <td className="py-3 px-4">
                        <Badge
                          className={cn(
                            'text-[10px] font-black px-2 py-0.5 rounded-md border',
                            tierStyle.badgeClass,
                          )}
                        >
                          {score} pts
                        </Badge>
                      </td>

                      <td className="py-3 px-4">
                        {/* Seletor Inline de Estágio */}
                        <Select
                          value={stage}
                          onValueChange={(val: CrmFunnelStage) => void handleChangeStage(lead, val)}
                        >
                          <SelectTrigger className="h-7 w-36 rounded-lg text-[11px] font-bold border-muted">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {CRM_STAGES.map((st) => (
                              <SelectItem key={st.id} value={st.id} className="text-xs font-bold">
                                {st.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>

                      <td className="py-3 px-4 font-black text-emerald-600 dark:text-emerald-400">
                        R$ {lead.valor_estimado || 497}
                      </td>

                      <td className="py-3 px-4 text-[11px] text-muted-foreground">
                        {lead.last_contact_at
                          ? new Date(lead.last_contact_at).toLocaleDateString('pt-BR')
                          : lead.created
                            ? new Date(lead.created).toLocaleDateString('pt-BR')
                            : '—'}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenWhatsAppDonna(lead)}
                            title="Abrir WhatsApp Donna"
                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleRegistrarContato(lead, 'Telefone')}
                            title="Registrar Contato"
                            className="h-8 w-8 p-0 text-violet-600 hover:bg-violet-50 rounded-lg"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedLead(lead)
                              setConvertModalOpen(true)
                            }}
                            title="Converter em Matrícula"
                            className="h-8 w-8 p-0 text-amber-600 hover:bg-amber-50 rounded-lg"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Surface>
      )}

      {/* 5. MODAL DE NOVO LEAD */}
      <Dialog open={newLeadModalOpen} onOpenChange={setNewLeadModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black">Cadastrar Novo Lead no CRM</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Insira as informações do interessado para acompanhamento no funil de vendas.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateLead} className="space-y-3.5 pt-2">
            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Nome Completo *
              </label>
              <Input
                required
                placeholder="Ex.: Mariana Silva"
                value={newLeadForm.nome}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, nome: e.target.value })}
                className="h-9 rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  WhatsApp/Telefone
                </label>
                <Input
                  placeholder="(69) 99999-9999"
                  value={newLeadForm.telefone}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, telefone: e.target.value })}
                  className="h-9 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">E-mail</label>
                <Input
                  type="email"
                  placeholder="mariana@exemplo.com"
                  value={newLeadForm.email}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                  className="h-9 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Canal de Origem
                </label>
                <Select
                  value={newLeadForm.origem_canal}
                  onValueChange={(val) => setNewLeadForm({ ...newLeadForm, origem_canal: val })}
                >
                  <SelectTrigger className="h-9 rounded-xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CRM_ORIGENS.map((c) => (
                      <SelectItem key={c} value={c} className="text-xs">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Valor Estimado (R$)
                </label>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={newLeadForm.valor_estimado}
                  onChange={(e) =>
                    setNewLeadForm({ ...newLeadForm, valor_estimado: Number(e.target.value) })
                  }
                  className="h-9 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Curso de Interesse
              </label>
              <Input
                placeholder="Ex.: Redação Nota 1000 / SERPRÓ"
                value={newLeadForm.curso_interesse}
                onChange={(e) =>
                  setNewLeadForm({ ...newLeadForm, curso_interesse: e.target.value })
                }
                className="h-9 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">Notas Iniciais</label>
              <Textarea
                rows={2}
                placeholder="Ex.: Pediu contato via WhatsApp sobre parcelamento no carnê..."
                value={newLeadForm.notas}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, notas: e.target.value })}
                className="rounded-xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setNewLeadModalOpen(false)}
                className="rounded-xl text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingLead}
                className="gradient-button rounded-xl text-xs font-bold"
              >
                {savingLead ? 'Salvando...' : 'Cadastrar Lead'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 6. MODAL DE DETALHES, NOTAS E HISTÓRICO DO LEAD */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="max-w-2xl rounded-2xl max-h-[85vh] overflow-y-auto">
          {selectedLead && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle className="text-lg font-black text-foreground">
                    {selectedLead.nome}
                  </DialogTitle>
                  <Badge
                    className={cn(
                      'text-xs font-bold',
                      CRM_STAGES.find((s) => s.id === normalizeCrmStage(selectedLead))?.badgeBg,
                    )}
                  >
                    {CRM_STAGES.find((s) => s.id === normalizeCrmStage(selectedLead))?.label}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-muted-foreground">
                  Ficha detalhada do lead, notas comerciais e histórico de atividades.
                </DialogDescription>
              </DialogHeader>

              {/* Informações Principais */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-muted/40 text-xs">
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold block uppercase">
                    Canal Origem
                  </span>
                  <strong className="text-foreground">
                    {selectedLead.origem_canal || 'Orgânico'}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold block uppercase">
                    Score
                  </span>
                  <strong className="text-violet-600 font-black">
                    {getLeadScore(selectedLead)} / 100
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold block uppercase">
                    Valor Estimado
                  </span>
                  <strong className="text-emerald-600 font-black">
                    R$ {selectedLead.valor_estimado || 497}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold block uppercase">
                    Tentativas
                  </span>
                  <strong className="text-foreground">
                    {selectedLead.tentativas_ligacao || 0} contato(s)
                  </strong>
                </div>
              </div>

              {/* Ações Rápidas de Contato */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={() => handleOpenWhatsAppDonna(selectedLead)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold gap-1.5"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  Abrir WhatsApp Donna (5569992680811)
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleRegistrarContato(selectedLead, 'Telefone')}
                  className="rounded-xl text-xs font-bold gap-1.5"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Registrar Contato
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setConvertModalOpen(true)
                  }}
                  className="border-amber-300 text-amber-700 hover:bg-amber-50 rounded-xl text-xs font-bold gap-1.5"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Converter em Matrícula
                </Button>
              </div>

              {/* Bloco de Adicionar Nota */}
              <div className="space-y-2 pt-2 border-t">
                <label className="text-xs font-bold text-foreground block">
                  Adicionar Nova Nota / Andamento
                </label>
                <div className="flex gap-2">
                  <Textarea
                    rows={2}
                    placeholder="Escreva anotações sobre a conversa com o lead..."
                    value={novaNota}
                    onChange={(e) => setNovaNota(e.target.value)}
                    className="text-xs rounded-xl flex-1"
                  />
                  <Button
                    onClick={handleAddNota}
                    disabled={savingNota || !novaNota.trim()}
                    className="gradient-button rounded-xl text-xs font-bold self-end"
                  >
                    {savingNota ? 'Salvando...' : 'Salvar Nota'}
                  </Button>
                </div>
              </div>

              {/* Notas Existentes */}
              {selectedLead.notas && (
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-black text-muted-foreground">
                    Notas Registradas
                  </span>
                  <div className="p-3 rounded-xl bg-muted/30 border text-xs text-foreground whitespace-pre-wrap">
                    {selectedLead.notas}
                  </div>
                </div>
              )}

              {/* Linha do Tempo / Histórico do Lead */}
              <div className="space-y-2 pt-2 border-t">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <History className="h-4 w-4 text-violet-600" />
                  Histórico de Atividades
                </span>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 text-xs">
                  {Array.isArray(selectedLead.history) && selectedLead.history.length > 0 ? (
                    selectedLead.history
                      .slice()
                      .reverse()
                      .map((h) => (
                        <div
                          key={h.id}
                          className="p-2.5 rounded-xl border bg-card/60 flex items-start justify-between gap-2"
                        >
                          <div>
                            <p className="font-semibold text-foreground">{h.descricao}</p>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(h.at).toLocaleString('pt-BR')}
                            </span>
                          </div>
                          <Badge variant="outline" className="text-[9px] uppercase font-bold">
                            {h.tipo}
                          </Badge>
                        </div>
                      ))
                  ) : (
                    <div className="p-3 text-center text-xs text-muted-foreground italic border border-dashed rounded-xl">
                      Nenhum histórico detalhado registrado até o momento.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* 7. MODAL DE CONVERSÃO EM MATRÍCULA */}
      <Dialog open={convertModalOpen} onOpenChange={setConvertModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-emerald-600" />
              Converter Lead em Matrícula
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Esta ação registra uma venda oficial em <code className="font-mono">crm_sales</code>,
              marca o lead como <strong>Fechado Ganho</strong> e atualiza o score para 100%.
            </DialogDescription>
          </DialogHeader>

          {selectedLead && (
            <div className="space-y-3 p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Aluno:</span>
                <strong className="text-foreground">{selectedLead.nome}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Curso:</span>
                <strong className="text-foreground">
                  {selectedLead.curso_interesse || 'Curso Geral'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor da Matrícula:</span>
                <strong className="text-emerald-600 font-black">
                  R$ {selectedLead.valor_estimado || 497}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Forma de Pagamento:</span>
                <strong className="text-foreground">PIX (Confirmado)</strong>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConvertModalOpen(false)}
              className="rounded-xl text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleConvertLeadToEnrollment}
              disabled={converting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
            >
              {converting ? 'Convertendo...' : 'Confirmar Matrícula'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminCrmTab
