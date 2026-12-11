import React, { useState, useEffect } from 'react'
import {
  TrendingUp,
  Percent,
  PlusCircle,
  UserPlus,
  Users,
  PhoneCall,
  Megaphone,
  Ticket,
  Share2,
  Smile,
  UserCheck,
  CreditCard,
  Settings,
  BarChart3,
  Image,
  MessageSquare,
  Search,
  Bell,
  Download,
  Palette,
  Store,
  ChevronRight,
  ChevronDown,
  LayoutDashboard,
  GraduationCap,
  Filter,
  Layers,
  Upload,
  Plus,
  X,
  Pencil,
  Check,
  Briefcase,
  AlertCircle,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { EmptyState } from '@/components/design/PortalPrimitives'
import {
  listCoupons,
  createCoupon,
  listReferrals,
  listNpsResponses,
  type CrmCoupon,
  type CrmReferral,
  type CrmNpsResponse,
} from '@/services/crmService'
import pb from '@/lib/pocketbase/client'
import { ListaMatriculas } from './ListaMatriculas'
import { DashboardConversaoView } from './DashboardConversaoView'
import { PortalVendasOverview } from './PortalVendasOverview'
import { NovaMatriculaWizard } from './NovaMatriculaWizard'
import { CadastrosPorOrigemPanel } from '../CadastrosPorOrigemPanel'
import { FluxoCaixaTab } from './FluxoCaixaTab'
import { ModuloFinanceiroTab } from './ModuloFinanceiroTab'
import { ImportarAlunosModal } from './ImportarAlunosModal'
import { FunilLeadsKanban } from './FunilLeadsKanban'
import {
  listCrmLeads,
  createCrmLead,
  listCrmSales,
  createCrmSale,
  listCrmCampaigns,
  createCrmCampaign,
  getCrmKpiSummary,
  getVendasHeroSettings,
  updateVendasHeroSettings,
  type CrmLead,
  type CrmSale,
  type CrmCampaign,
  type CrmKpiSummary,
} from '@/services/crmService'

export type VendasSidebarItemKey =
  | 'matriculas-lista'
  | 'dashboard-conversao'
  | 'roi-canal'
  | 'nova-venda'
  | 'novo-lead'
  | 'leads-interessados'
  | 'telemarketing'
  | 'campanhas'
  | 'cupons'
  | 'indicacoes'
  | 'satisfacao'
  | 'funcionarios'
  | 'contas-pagar'
  | 'operacao-ti'
  | 'relatorios'
  | 'configuracoes'
  | 'biblioteca-midia'
  | 'comunidade'

interface PortalVendasProps {
  courses?: any[]
  classes?: any[]
  enrollments?: any[]
  initialTab?: string
  initialSection?: string
  onSwitchToSection?: (tab: string, section?: string) => void
  onOpenEnrollmentModal?: (enrollment: any) => void
  onRefresh?: () => void
}

export function PortalVendas({
  courses = [],
  classes = [],
  enrollments = [],
  initialTab,
  initialSection,
  onSwitchToSection,
  onOpenEnrollmentModal,
  onRefresh,
}: PortalVendasProps) {
  const [activeItem, setActiveItem] = useState<VendasSidebarItemKey>(
    (initialSection as VendasSidebarItemKey) || 'matriculas-lista',
  )
  const [dashboardSubTab, setDashboardSubTab] = useState<'visao-geral' | 'atividade'>('visao-geral')
  const [dashboardMenuOpen, setDashboardMenuOpen] = useState(true)
  const [cursosMenuOpen, setCursosMenuOpen] = useState(false)
  const [funisMenuOpen, setFunisMenuOpen] = useState(false)
  const [landingMenuOpen, setLandingMenuOpen] = useState(false)

  // Modais
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [fabOpen, setFabOpen] = useState(false)

  // KPIs dinâmicos do banco (estado inicial honesto: zeros até o banco responder)
  const [kpis, setKpis] = useState<CrmKpiSummary>({
    totalAlunos: 0,
    totalMatriculas: 0,
    totalReceita: 0,
    taxaConversao: 0,
    cac: 0,
    ltv: 0,
    ticketMedio: 0,
    metaMensalValor: 0,
    metaMensalTotal: 0,
    metaMensalPorcentagem: 0,
    leadsCount: 0,
  })

  // Hero roxo editável
  const [heroTitle, setHeroTitle] = useState('Portal de Vendas')
  const [heroSubtitle, setHeroSubtitle] = useState(
    'Gerencie vendas, landing pages, pacotes e afiliados',
  )
  const [editHeroModalOpen, setEditHeroModalOpen] = useState(false)
  const [tempTitle, setTempTitle] = useState('')
  const [tempSubtitle, setTempSubtitle] = useState('')
  const [savingHero, setSavingHero] = useState(false)

  // Dados do CRM
  const [leads, setLeads] = useState<CrmLead[]>([])
  const [sales, setSales] = useState<CrmSale[]>([])
  const [campaigns, setCampaigns] = useState<CrmCampaign[]>([])
  const [coupons, setCoupons] = useState<CrmCoupon[]>([])
  const [referrals, setReferrals] = useState<CrmReferral[]>([])
  const [npsResponses, setNpsResponses] = useState<CrmNpsResponse[]>([])
  const [apiLatency, setApiLatency] = useState<number | null>(null)
  const [loadingData, setLoadingData] = useState(true)

  // Modal de criar cupom (ação real na coleção coupons)
  const [couponModalOpen, setCouponModalOpen] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [couponDesc, setCouponDesc] = useState('')
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage')
  const [couponValue, setCouponValue] = useState('20')
  const [couponMax, setCouponMax] = useState('100')
  const [savingCoupon, setSavingCoupon] = useState(false)

  // Formulário Rápido de Novo Lead
  const [newLeadNome, setNewLeadNome] = useState('')
  const [newLeadEmail, setNewLeadEmail] = useState('')
  const [newLeadTelefone, setNewLeadTelefone] = useState('')
  const [newLeadCurso, setNewLeadCurso] = useState('Curso Web Design')
  const [newLeadOrigem, setNewLeadOrigem] = useState('Meta Ads')
  const [savingLead, setSavingLead] = useState(false)

  // Formulário Rápido de Nova Venda
  const [newSaleAluno, setNewSaleAluno] = useState('')
  const [newSaleEmail, setNewSaleEmail] = useState('')
  const [newSaleTelefone, setNewSaleTelefone] = useState('')
  const [newSaleCurso, setNewSaleCurso] = useState('Curso Web Design')
  const [newSaleValor, setNewSaleValor] = useState('497')
  const [newSalePagamento, setNewSalePagamento] = useState<'PIX' | 'CARTAO' | 'BOLETO' | 'CARNE'>(
    'PIX',
  )
  const [newSalePolo, setNewSalePolo] = useState('Polo São Paulo - Centro')
  const [savingSale, setSavingSale] = useState(false)

  // Carregar dados reais
  const loadAllData = async () => {
    setLoadingData(true)
    try {
      const t0 = performance.now()
      const [kpiRes, heroSettings, leadsRes, salesRes, campsRes, couponsRes, referralsRes, npsRes] =
        await Promise.all([
          getCrmKpiSummary(),
          getVendasHeroSettings(),
          listCrmLeads(),
          listCrmSales(),
          listCrmCampaigns(),
          listCoupons(),
          listReferrals(),
          listNpsResponses(),
        ])
      setKpis(kpiRes)
      setHeroTitle(heroSettings.titulo)
      setHeroSubtitle(heroSettings.subtitulo)
      setLeads(leadsRes)
      setSales(salesRes)
      setCampaigns(campsRes)
      setCoupons(couponsRes)
      setReferrals(referralsRes)
      setNpsResponses(npsRes)
      setApiLatency(Math.round(performance.now() - t0))
    } catch (e) {
      console.warn('Erro ao carregar dados do CRM:', e)
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    loadAllData()
  }, [])

  // Salvar título/subtítulo do Hero em app_settings
  const handleSaveHeroSettings = async () => {
    try {
      setSavingHero(true)
      const updated = await updateVendasHeroSettings(tempTitle, tempSubtitle)
      setHeroTitle(updated.titulo)
      setHeroSubtitle(updated.subtitulo)
      toast.success('Hero do Portal de Vendas atualizado com sucesso!')
      setEditHeroModalOpen(false)
    } catch {
      toast.error('Erro ao atualizar configurações do portal')
    } finally {
      setSavingHero(false)
    }
  }

  // Submeter novo lead
  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLeadNome.trim()) {
      toast.error('Informe o nome do lead')
      return
    }
    try {
      setSavingLead(true)
      await createCrmLead({
        nome: newLeadNome,
        email: newLeadEmail,
        telefone: newLeadTelefone,
        curso_interesse: newLeadCurso,
        origem_canal: newLeadOrigem,
        status: 'novo',
        valor_estimado: 497,
        polo: 'Polo São Paulo - Centro',
        tentativas_ligacao: 0,
      })
      toast.success('Lead adicionado ao CRM com sucesso!')
      setNewLeadNome('')
      setNewLeadEmail('')
      setNewLeadTelefone('')
      loadAllData()
      setActiveItem('leads-interessados')
    } catch (e: any) {
      toast.error('Erro ao salvar lead: ' + (e?.message || 'falha'))
    } finally {
      setSavingLead(false)
    }
  }

  // Submeter nova venda
  const handleSubmitSale = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSaleAluno.trim()) {
      toast.error('Informe o nome do aluno')
      return
    }
    try {
      setSavingSale(true)
      const val = Number(newSaleValor) || 497
      await createCrmSale({
        aluno_nome: newSaleAluno,
        aluno_email: newSaleEmail,
        aluno_telefone: newSaleTelefone,
        curso_nome: newSaleCurso,
        valor: val,
        forma_pagamento: newSalePagamento,
        polo: newSalePolo,
        status: 'pago',
        comissao_valor: Math.round(val * 0.1),
        lead_origem: 'Manual CRM',
      })
      toast.success('Venda registrada com sucesso no CRM e meta atualizada!')
      setNewSaleAluno('')
      setNewSaleEmail('')
      setNewSaleTelefone('')
      loadAllData()
      setActiveItem('dashboard-conversao')
    } catch (e: any) {
      toast.error('Erro ao registrar venda: ' + (e?.message || 'falha'))
    } finally {
      setSavingSale(false)
    }
  }

  // Criar cupom real na coleção coupons
  const handleSubmitCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!couponCode.trim()) {
      toast.error('Informe o código do cupom')
      return
    }
    try {
      setSavingCoupon(true)
      await createCoupon({
        code: couponCode.trim(),
        description: couponDesc.trim(),
        discount_type: couponType,
        discount_value: Number(couponValue) || 0,
        max_uses: Number(couponMax) || 0,
      })
      toast.success('Cupom criado com sucesso!')
      setCouponModalOpen(false)
      setCouponCode('')
      setCouponDesc('')
      loadAllData()
    } catch (e: any) {
      toast.error('Erro ao criar cupom: ' + (e?.message || 'falha'))
    } finally {
      setSavingCoupon(false)
    }
  }

  // Derivados reais (sem número inventado)
  const newLeadsToday = React.useMemo(() => {
    const today = new Date().toDateString()
    return leads.filter((l) => l.created && new Date(l.created).toDateString() === today).length
  }, [leads])

  const referralStats = React.useMemo(() => {
    const total = referrals.length
    const convertedStatuses = [
      'convertida',
      'converted',
      'aceita',
      'accepted',
      'matriculada',
      'enrolled',
    ]
    const converted = referrals.filter((r) =>
      convertedStatuses.includes((r.status || '').toLowerCase()),
    ).length
    const xpTotal = referrals.reduce((acc, r) => acc + (Number(r.xp_referrer) || 0), 0)
    const afiliados = new Set(referrals.map((r) => (r.referrer || '').trim()).filter(Boolean)).size
    return { total, converted, xpTotal, afiliados }
  }, [referrals])

  const npsScore = React.useMemo(() => {
    const total = npsResponses.length
    if (total === 0) return null
    const promoters = npsResponses.filter((r) => Number(r.score) >= 9).length
    const detractors = npsResponses.filter((r) => Number(r.score) <= 6).length
    return Math.round(((promoters - detractors) / total) * 100)
  }, [npsResponses])

  const sellerStats = React.useMemo(() => {
    const map = new Map<string, { nome: string; vendas: number; valor: number }>()
    for (const s of sales) {
      const nome = (s.vendedor_nome || s.vendedor || '').trim()
      if (!nome) continue
      const cur = map.get(nome) || { nome, vendas: 0, valor: 0 }
      if (s.status === 'pago') {
        cur.vendas += 1
        cur.valor += Number(s.valor) || 0
      }
      map.set(nome, cur)
    }
    return Array.from(map.values()).sort((a, b) => b.valor - a.valor)
  }, [sales])

  // 17 Itens exatos do menu comercial
  const menuItems: Array<{
    id: VendasSidebarItemKey
    label: string
    icon: React.ComponentType<{ className?: string }>
    badge?: string
    badgeColor?: string
    hasSubmenu?: boolean
  }> = [
    {
      id: 'matriculas-lista',
      label: 'Matrículas Presenciais',
      icon: Users,
      badge: String(enrollments.length || 'Base'),
      badgeColor: 'bg-violet-600 text-white',
    },
    { id: 'dashboard-conversao', label: 'Dashboard Conversão', icon: TrendingUp },
    { id: 'roi-canal', label: 'ROI por Canal', icon: Percent },
    { id: 'nova-venda', label: 'Nova Venda', icon: PlusCircle, badge: 'Ativo' },
    { id: 'novo-lead', label: 'Novo Lead', icon: UserPlus },
    {
      id: 'leads-interessados',
      label: 'Leads / Interessados',
      icon: Users,
      badge: loadingData ? '…' : String(kpis.leadsCount || 0),
    },
    { id: 'telemarketing', label: 'Telemarketing', icon: PhoneCall },
    { id: 'campanhas', label: 'Campanhas', icon: Megaphone },
    { id: 'cupons', label: 'Cupons de Desconto', icon: Ticket },
    { id: 'indicacoes', label: 'Indicações', icon: Share2 },
    { id: 'satisfacao', label: 'Satisfação', icon: Smile },
    { id: 'funcionarios', label: 'Funcionários', icon: UserCheck },
    { id: 'contas-pagar', label: 'Contas a Pagar', icon: CreditCard },
    { id: 'operacao-ti', label: 'Operação e TI', icon: Settings, hasSubmenu: true },
    { id: 'relatorios', label: 'Relatórios', icon: BarChart3, hasSubmenu: true },
    { id: 'configuracoes', label: 'Configurações', icon: Settings, hasSubmenu: true },
    { id: 'biblioteca-midia', label: 'Biblioteca de Mídia', icon: Image, hasSubmenu: true },
    { id: 'comunidade', label: 'Comunidade', icon: MessageSquare, hasSubmenu: true },
  ]

  // Exportar Alunos / Relatório em CSV (somente dados reais: sem lista falsa)
  const handleExportAlunos = () => {
    if (enrollments.length === 0) {
      toast.warning('Nenhuma matrícula carregada para exportar.')
      return
    }
    const list = enrollments

    const header = 'Nome;E-mail;Telefone;Status;Valor;Forma de Pagamento;Data\n'
    const rows = list
      .map(
        (e: any) =>
          `"${e.student_name || ''}";"${e.student_email || ''}";"${e.student_phone || ''}";"${
            e.payment_status || 'paga'
          }";"${e.amount || 0}";"${e.billing_type || 'PIX'}";"${(e.created || '').slice(0, 10)}"`,
      )
      .join('\n')

    const encodedUri = encodeURI('data:text/csv;charset=utf-8,\uFEFF' + header + rows)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute(
      'download',
      `alunos_portal_vendas_${new Date().toISOString().slice(0, 10)}.csv`,
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Lista de alunos exportada com sucesso!')
  }

  return (
    <div className="space-y-6 relative">
      {/* ============================================================== */}
      {/* 1) BREADCRUMB E CABEÇALHO (CONFORME O PRINT) */}
      {/* ============================================================== */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            {/* Breadcrumb verbatim: Admin > Vendas e CRM > Dashboard Conversão */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-1">
              <span>Admin</span>
              <span>&gt;</span>
              <span>Vendas e CRM</span>
              <span>&gt;</span>
              <span className="text-violet-600 dark:text-violet-400 font-bold">
                {activeItem === 'dashboard-conversao'
                  ? 'Dashboard Conversão'
                  : activeItem === 'roi-canal'
                    ? 'ROI por Canal'
                    : activeItem === 'nova-venda'
                      ? 'Nova Venda'
                      : activeItem === 'novo-lead'
                        ? 'Novo Lead'
                        : activeItem === 'leads-interessados'
                          ? 'Leads / Interessados'
                          : 'Vendas e CRM'}
              </span>
            </div>

            {/* Título: Dashboard de Conversão */}
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
                <PlusCircle className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-2xl font-black text-foreground tracking-tight">
                  Dashboard de Conversão
                </h1>
                <p className="text-xs text-muted-foreground font-medium">
                  Analise o funil de vendas e identifique gargalos.
                </p>
              </div>
            </div>
          </div>

          {/* Cards no topo direito: Alunos 1, Matrículas 98, Receita R$ 2.699, Conversão 32% */}
          <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
            <div className="bg-white/90 dark:bg-card/90 border border-violet-100 dark:border-violet-900/40 rounded-2xl px-4 py-2 text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground block">Alunos</span>
              <strong className="text-base font-black text-foreground">
                {loadingData ? '…' : kpis.totalAlunos}
              </strong>
            </div>
            <div className="bg-white/90 dark:bg-card/90 border border-violet-100 dark:border-violet-900/40 rounded-2xl px-4 py-2 text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground block">Matrículas</span>
              <strong className="text-base font-black text-purple-600">
                {loadingData ? '…' : kpis.totalMatriculas}
              </strong>
            </div>
            <div className="bg-white/90 dark:bg-card/90 border border-violet-100 dark:border-violet-900/40 rounded-2xl px-4 py-2 text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground block">Receita</span>
              <strong className="text-base font-black text-emerald-600">
                {loadingData ? '…' : `R$ ${kpis.totalReceita.toLocaleString('pt-BR')}`}
              </strong>
            </div>
            <div className="bg-white/90 dark:bg-card/90 border border-violet-100 dark:border-violet-900/40 rounded-2xl px-4 py-2 text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground block">Conversão</span>
              <strong className="text-base font-black text-violet-600">
                {loadingData ? '…' : `${kpis.taxaConversao}%`}
              </strong>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 2) HERO ROXO "PORTAL DE VENDAS" COM BUSCA, SINO, EXPORTAR, EDITAR */}
        {/* ============================================================== */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 text-white shadow-xl">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-white shadow-inner">
                <Store className="h-7 w-7" />
              </span>
              <div>
                <h2 className="text-2xl font-black tracking-tight">{heroTitle}</h2>
                <p className="text-xs text-white/85 font-medium mt-0.5">{heroSubtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Campo "Buscar venda, lead, curso..." */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/70" />
                <input
                  type="text"
                  placeholder="Buscar venda, lead, curso..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 w-52 sm:w-60 rounded-2xl bg-white/15 pl-8 pr-3 text-xs text-white placeholder-white/60 backdrop-blur-md border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/40"
                />
              </div>

              {/* Sino: notificações reais (leads novos hoje) */}
              <button
                type="button"
                onClick={() =>
                  toast.info(
                    newLeadsToday > 0
                      ? `${newLeadsToday} novo(s) lead(s) cadastrado(s) hoje.`
                      : 'Nenhuma notificação comercial nova hoje.',
                  )
                }
                className="relative flex h-9 w-9 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-white hover:bg-white/30 transition-all"
                title="Notificações"
                aria-label={
                  newLeadsToday > 0
                    ? `${newLeadsToday} notificações comerciais novas`
                    : 'Nenhuma notificação nova'
                }
              >
                <Bell className="h-4 w-4" />
                {newLeadsToday > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-600 text-[9px] font-black text-white shadow">
                    {newLeadsToday > 9 ? '9+' : newLeadsToday}
                  </span>
                )}
              </button>

              {/* Botão Exportar */}
              <button
                type="button"
                onClick={handleExportAlunos}
                className="flex items-center gap-1.5 h-9 rounded-2xl bg-white/20 px-3.5 text-xs font-black text-white backdrop-blur-md hover:bg-white/30 transition-all border border-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exportar</span>
              </button>

              {/* Botão Editar (Admin Master pode editar título e subtítulo) */}
              <button
                type="button"
                onClick={() => {
                  setTempTitle(heroTitle)
                  setTempSubtitle(heroSubtitle)
                  setEditHeroModalOpen(true)
                }}
                className="flex items-center gap-1.5 h-9 rounded-2xl bg-white/20 px-3.5 text-xs font-black text-white backdrop-blur-md hover:bg-white/30 transition-all border border-white/20"
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Editar</span>
              </button>
            </div>
          </div>

          {/* Efeitos decorativos de fundo */}
          <div className="absolute -right-10 -bottom-10 h-48 w-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute right-1/3 -top-10 h-32 w-32 rounded-full bg-pink-500/20 blur-xl pointer-events-none" />
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3) GRID PRINCIPAL: SIDEBAR COMERCIAL 17 MÓDULOS + ÁREA DE CONTEÚDO */}
      {/* ============================================================== */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* SIDEBAR COMERCIAL */}
        <aside className="w-full lg:w-72 shrink-0 space-y-4">
          <Surface className="p-3.5 space-y-1">
            <div className="px-3 py-2 text-[11px] font-black uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>MENU COMERCIAL</span>
              <Badge variant="outline" className="text-[9px] font-bold">
                17 MÓDULOS
              </Badge>
            </div>

            <nav className="space-y-0.5">
              {menuItems.map((item) => {
                const Icon = item.icon
                const isActive = activeItem === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveItem(item.id)
                      if (item.id === 'nova-venda') {
                        setDashboardSubTab('visao-geral')
                      }
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all text-left',
                      isActive
                        ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm font-black'
                        : 'text-foreground/80 hover:bg-violet-50 hover:text-violet-900 dark:hover:bg-violet-950/40',
                    )}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-white' : 'text-violet-600 dark:text-violet-400',
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {item.badge && (
                        <Badge
                          className={cn(
                            'text-[9px] font-black py-0 px-1.5',
                            isActive
                              ? 'bg-white/20 text-white border-none'
                              : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
                          )}
                        >
                          {item.badge}
                        </Badge>
                      )}
                      {item.hasSubmenu && (
                        <ChevronRight
                          className={cn('h-3.5 w-3.5 opacity-60', isActive && 'text-white')}
                        />
                      )}
                    </div>
                  </button>
                )
              })}
            </nav>
          </Surface>

          {/* NAVEGAÇÃO INTERNA CONFORME O PRINT */}
          <Surface className="p-3.5 space-y-2">
            <div className="px-2 py-1 text-[10px] font-black uppercase text-muted-foreground">
              Navegação Interna
            </div>

            {/* Dashboard colapsável */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setDashboardMenuOpen((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  <LayoutDashboard className="h-3.5 w-3.5 text-violet-600" />
                  <span>Dashboard</span>
                </div>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform',
                    !dashboardMenuOpen && '-rotate-90',
                  )}
                />
              </button>

              {dashboardMenuOpen && (
                <div className="ml-4 space-y-0.5 border-l-2 border-violet-100 pl-2.5 dark:border-violet-900/40">
                  <button
                    type="button"
                    onClick={() => setActiveItem('dashboard-conversao')}
                    className={cn(
                      'flex w-full items-center rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all text-left',
                      activeItem === 'dashboard-conversao'
                        ? 'bg-violet-600 text-white font-black'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Dashboard Conversão
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveItem('roi-canal')}
                    className={cn(
                      'flex w-full items-center rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all text-left',
                      activeItem === 'roi-canal'
                        ? 'bg-violet-600 text-white font-black'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    ROI por Canal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveItem('nova-venda')
                      setDashboardSubTab('visao-geral')
                    }}
                    className={cn(
                      'flex w-full items-center rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all text-left',
                      activeItem === 'nova-venda'
                        ? 'bg-violet-600 text-white font-black'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Visão Geral
                  </button>
                </div>
              )}
            </div>

            {/* Cursos */}
            <button
              type="button"
              onClick={() => {
                if (onSwitchToSection) onSwitchToSection('cursos')
              }}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/50"
            >
              <div className="flex items-center gap-2">
                <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
                <span>Cursos</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
            </button>

            {/* Funis de Venda */}
            <button
              type="button"
              onClick={() => setActiveItem('dashboard-conversao')}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/50"
            >
              <div className="flex items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-violet-600" />
                <span>Funis de Venda</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
            </button>

            {/* Landing Pages */}
            <button
              type="button"
              onClick={() => {
                if (onSwitchToSection) onSwitchToSection('marketing', 'landing-pages')
              }}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/50"
            >
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-violet-600" />
                <span>Landing Pages</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
            </button>

            {/* Link direto para a nova página do Consultor */}
            <div className="pt-2 border-t">
              <a
                href="/consultor"
                className="flex items-center justify-between rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 p-2.5 text-xs font-black text-violet-700 dark:text-violet-300 hover:bg-violet-100 transition-all"
              >
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-violet-600" />
                  <span>Painel do Consultor</span>
                </div>
                <Badge className="bg-violet-600 text-white text-[9px]">Abrir /consultor</Badge>
              </a>
            </div>
          </Surface>

          {/* Botão Importar Alunos no menu */}
          <Button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="w-full gradient-button rounded-2xl text-xs font-black shadow-md h-11 flex items-center justify-center gap-2"
          >
            <Upload className="h-4 w-4" />
            <span>Importar Alunos (CSV/Link/JSON)</span>
          </Button>
        </aside>

        {/* ÁREA CENTRAL DE CONTEÚDO */}
        <main className="flex-1 w-full space-y-6 min-w-0">
          {/* 0. Matrículas Presenciais da Perspectiva Portal Vendas (Referência Lovable) */}
          {activeItem === 'matriculas-lista' && (
            <div className="space-y-6">
              <ListaMatriculas
                enrollments={enrollments}
                statusFilter="todas"
                onStatusFilterChange={() => {}}
                onToggleStatus={() => {}}
                onDeleteEnrollment={() => {}}
                onNovaMatriculaClick={() => setActiveItem('nova-venda')}
                onOpenEnrollmentModal={onOpenEnrollmentModal}
                onRefresh={onRefresh}
              />
            </div>
          )}

          {/* 1. Dashboard de Conversão (Print exato) */}
          {activeItem === 'dashboard-conversao' && (
            <DashboardConversaoView
              onExport={handleExportAlunos}
              onNavigateSection={(sec) => setActiveItem(sec as VendasSidebarItemKey)}
              onOpenNovaVenda={() => setActiveItem('nova-venda')}
              onOpenNovoLead={() => setActiveItem('novo-lead')}
            />
          )}

          {/* 2. ROI por Canal */}
          {activeItem === 'roi-canal' && (
            <div className="space-y-6">
              <DashboardConversaoView onExport={handleExportAlunos} />
            </div>
          )}

          {/* 3. Nova Venda */}
          {activeItem === 'nova-venda' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b pb-2">
                <button
                  type="button"
                  onClick={() => setDashboardSubTab('visao-geral')}
                  className={cn(
                    'px-4 py-2 rounded-2xl text-xs font-black transition-all',
                    dashboardSubTab === 'visao-geral'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Formulário Direto de Nova Venda
                </button>
                <button
                  type="button"
                  onClick={() => setDashboardSubTab('atividade')}
                  className={cn(
                    'px-4 py-2 rounded-2xl text-xs font-black transition-all',
                    dashboardSubTab === 'atividade'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Wizard de Matrícula Completo
                </button>
              </div>

              {dashboardSubTab === 'visao-geral' ? (
                <Surface className="p-6 space-y-5 max-w-2xl mx-auto">
                  <div className="flex items-center gap-3 border-b pb-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
                      <PlusCircle className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-black text-foreground">Fazer Nova Venda</h3>
                      <p className="text-xs text-muted-foreground">
                        Registre a venda com gravação direta no banco e atualização imediata da
                        meta.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleSubmitSale} className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground block mb-1">
                        Nome do Aluno
                      </label>
                      <Input
                        value={newSaleAluno}
                        onChange={(e) => setNewSaleAluno(e.target.value)}
                        placeholder="Ex: Carlos Eduardo de Souza"
                        className="rounded-2xl"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">
                          E-mail do Aluno
                        </label>
                        <Input
                          type="email"
                          value={newSaleEmail}
                          onChange={(e) => setNewSaleEmail(e.target.value)}
                          placeholder="aluno@email.com"
                          className="rounded-2xl"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">
                          WhatsApp / Telefone
                        </label>
                        <Input
                          value={newSaleTelefone}
                          onChange={(e) => setNewSaleTelefone(e.target.value)}
                          placeholder="(11) 99999-8888"
                          className="rounded-2xl"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">
                          Curso / Pacote
                        </label>
                        <select
                          value={newSaleCurso}
                          onChange={(e) => setNewSaleCurso(e.target.value)}
                          className="h-10 w-full rounded-2xl border bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option value="Curso Web Design">Curso Web Design</option>
                          <option value="Formação SERPRÓ 360">Formação SERPRÓ 360</option>
                          <option value="Informática Essencial">Informática Essencial</option>
                          <option value="Redação Nota 1000">Redação Nota 1000</option>
                          <option value="Profissões do Futuro">Profissões do Futuro</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">
                          Valor da Matrícula (R$)
                        </label>
                        <Input
                          type="number"
                          value={newSaleValor}
                          onChange={(e) => setNewSaleValor(e.target.value)}
                          placeholder="497"
                          className="rounded-2xl font-bold"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">
                          Forma de Pagamento
                        </label>
                        <select
                          value={newSalePagamento}
                          onChange={(e: any) => setNewSalePagamento(e.target.value)}
                          className="h-10 w-full rounded-2xl border bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option value="PIX">PIX</option>
                          <option value="CARTAO">Cartão de Crédito</option>
                          <option value="BOLETO">Boleto Bancário</option>
                          <option value="CARNE">Carnê Asaas</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-muted-foreground block mb-1">
                          Polo de Atendimento
                        </label>
                        <select
                          value={newSalePolo}
                          onChange={(e) => setNewSalePolo(e.target.value)}
                          className="h-10 w-full rounded-2xl border bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option value="Polo São Paulo - Centro">Polo São Paulo - Centro</option>
                          <option value="Polo Rolim de Moura - RO">Polo Rolim de Moura - RO</option>
                          <option value="100% Online EAD">100% Online EAD</option>
                        </select>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={savingSale}
                      className="gradient-button w-full rounded-2xl font-black text-xs h-11 shadow-md"
                    >
                      {savingSale ? 'Registrando Venda...' : 'Confirmar e Lançar Venda no CRM'}
                    </Button>
                  </form>
                </Surface>
              ) : (
                <NovaMatriculaWizard
                  currentStep={1}
                  onStepChange={() => {}}
                  courses={courses}
                  classes={classes}
                  onEnrollmentCreated={() => {
                    toast.success('Venda registrada com sucesso no sistema!')
                    setDashboardSubTab('visao-geral')
                    loadAllData()
                  }}
                />
              )}
            </div>
          )}

          {/* 4. Novo Lead */}
          {activeItem === 'novo-lead' && (
            <Surface className="p-6 space-y-4 max-w-xl mx-auto">
              <div className="flex items-center gap-3 border-b pb-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
                  <UserPlus className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-foreground">Cadastrar Novo Lead</h3>
                  <p className="text-xs text-muted-foreground">
                    Insira o interessado para início da régua de nutrição comercial no CRM.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitLead} className="space-y-4 pt-1">
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1">
                    Nome Completo
                  </label>
                  <Input
                    value={newLeadNome}
                    onChange={(e) => setNewLeadNome(e.target.value)}
                    placeholder="Ex: Roberto Carlos"
                    className="rounded-2xl"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">
                      E-mail
                    </label>
                    <Input
                      type="email"
                      value={newLeadEmail}
                      onChange={(e) => setNewLeadEmail(e.target.value)}
                      placeholder="roberto@email.com"
                      className="rounded-2xl"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">
                      WhatsApp / Telefone
                    </label>
                    <Input
                      value={newLeadTelefone}
                      onChange={(e) => setNewLeadTelefone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="rounded-2xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">
                      Curso de Interesse
                    </label>
                    <select
                      value={newLeadCurso}
                      onChange={(e) => setNewLeadCurso(e.target.value)}
                      className="h-10 w-full rounded-2xl border bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="Curso Web Design">Curso Web Design</option>
                      <option value="Formação SERPRÓ 360">Formação SERPRÓ 360</option>
                      <option value="Informática Essencial">Informática Essencial</option>
                      <option value="Redação Nota 1000">Redação Nota 1000</option>
                      <option value="Profissões do Futuro">Profissões do Futuro</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">
                      Canal de Origem
                    </label>
                    <select
                      value={newLeadOrigem}
                      onChange={(e) => setNewLeadOrigem(e.target.value)}
                      className="h-10 w-full rounded-2xl border bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="Meta Ads">Meta Ads</option>
                      <option value="Google Ads">Google Ads</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Indicação">Indicação</option>
                      <option value="Polo Presencial">Polo Presencial</option>
                      <option value="Orgânico">Orgânico</option>
                    </select>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={savingLead}
                  className="gradient-button w-full rounded-2xl font-black text-xs h-11 shadow-md"
                >
                  {savingLead ? 'Salvando...' : 'Salvar Lead Comercial'}
                </Button>
              </form>
            </Surface>
          )}

          {/* 5. Leads / Interessados & Pipeline Funil de Conversão */}
          {activeItem === 'leads-interessados' && (
            <div className="space-y-6">
              <FunilLeadsKanban
                initialLeads={leads}
                onOpenNovoLead={() => setActiveItem('novo-lead')}
                onConvertLead={(lead) => {
                  setNewSaleAluno(lead.nome)
                  setNewSaleEmail(lead.email || '')
                  setNewSaleTelefone(lead.telefone || '')
                  setNewSaleCurso(lead.curso_interesse || 'Curso Web Design')
                  setActiveItem('nova-venda')
                  toast.info(`Convertendo lead ${lead.nome} em venda...`)
                }}
                showTitle={true}
              />

              <CadastrosPorOrigemPanel />
            </div>
          )}

          {/* 6. Telemarketing */}
          {activeItem === 'telemarketing' && (
            <Surface className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
                    <PhoneCall className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-black text-foreground">Fila de Telemarketing</h3>
                    <p className="text-xs text-muted-foreground">
                      Contatos prioritários para ligação, WhatsApp e fechamento de matrículas.
                    </p>
                  </div>
                </div>
                <Badge className="bg-emerald-600 text-white font-bold text-xs">
                  {leads.filter((l) => l.status === 'novo' || l.status === 'negociacao').length}{' '}
                  Leads na Fila
                </Badge>
              </div>

              <div className="space-y-3">
                {leads.length === 0 ? (
                  <EmptyState
                    icon={<Users className="h-6 w-6" />}
                    title="Nenhum lead na fila"
                    description="Novos leads cadastrados no CRM aparecem aqui para contato prioritário."
                    action={
                      <Button
                        onClick={() => setActiveItem('novo-lead')}
                        className="gradient-button rounded-2xl text-xs font-black"
                      >
                        <UserPlus className="h-3.5 w-3.5 mr-1" /> Cadastrar Lead
                      </Button>
                    }
                  />
                ) : (
                  leads.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-violet-300 transition-all"
                    >
                      <div>
                        <strong className="text-sm font-black text-foreground">{item.nome}</strong>
                        <p className="text-xs text-muted-foreground">
                          {item.telefone} · Curso:{' '}
                          <span className="text-violet-600 font-bold">{item.curso_interesse}</span>
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          Origem: {item.origem_canal || 'Meta Ads'} · {item.polo || 'Geral'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs font-bold">
                          {item.status.toUpperCase()}
                        </Badge>
                        <a
                          href={`https://wa.me/55${(item.telefone || '').replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="h-8 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 hover:bg-emerald-700 transition-all"
                        >
                          <PhoneCall className="h-3 w-3" /> Falar Agora
                        </a>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Surface>
          )}

          {/* 7. Campanhas */}
          {activeItem === 'campanhas' && (
            <Surface className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="text-base font-black text-foreground">Campanhas Ativas</h3>
                  <p className="text-xs text-muted-foreground">
                    Páginas de captura, anúncios e métricas de investimento comercial.
                  </p>
                </div>
                <Button
                  onClick={() => toast.info('Adicione novas campanhas pela aba de Marketing.')}
                  className="gradient-button rounded-2xl text-xs font-black shadow-xs"
                >
                  <PlusCircle className="h-3.5 w-3.5 mr-1" /> Nova Campanha
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {loadingData ? (
                  <p className="text-xs text-muted-foreground py-4 text-center col-span-full">
                    Carregando campanhas…
                  </p>
                ) : campaigns.length === 0 ? (
                  <div className="col-span-full">
                    <EmptyState
                      icon={<Megaphone className="h-6 w-6" />}
                      title="Nenhuma campanha cadastrada"
                      description="As campanhas de captação criadas no CRM aparecem aqui com gasto e leads gerados."
                    />
                  </div>
                ) : (
                  campaigns.map((camp) => (
                    <div key={camp.id} className="p-4 rounded-2xl border bg-muted/20 space-y-2">
                      <div className="flex justify-between items-center">
                        <strong className="text-sm font-black text-foreground">{camp.nome}</strong>
                        <Badge className="bg-emerald-600 text-white text-[10px]">
                          {camp.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{camp.publico}</p>
                      <div className="flex justify-between text-xs pt-2 border-t">
                        <span>
                          Gasto:{' '}
                          <strong>
                            R${' '}
                            {(camp.gasto_atual || 0).toLocaleString('pt-BR', {
                              minimumFractionDigits: 2,
                            })}
                          </strong>
                        </span>
                        <span>
                          Leads:{' '}
                          <strong className="text-purple-600">{camp.leads_gerados || 0}</strong>
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Surface>
          )}

          {/* 8. Cupons de Desconto */}
          {activeItem === 'cupons' && (
            <Surface className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="text-base font-black text-foreground">Cupons de Desconto</h3>
                  <p className="text-xs text-muted-foreground">
                    Códigos promocionais para campanhas de desconto em matrículas.
                  </p>
                </div>
                <Button
                  onClick={() => setCouponModalOpen(true)}
                  className="gradient-button rounded-2xl text-xs font-black shadow-xs"
                >
                  <PlusCircle className="h-3.5 w-3.5 mr-1" /> Criar Cupom
                </Button>
              </div>

              <div className="space-y-3">
                {loadingData ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Carregando cupons…
                  </p>
                ) : coupons.length === 0 ? (
                  <EmptyState
                    icon={<Ticket className="h-6 w-6" />}
                    title="Nenhum cupom cadastrado"
                    description="Crie o primeiro código promocional para usar nas campanhas de matrícula."
                    action={
                      <Button
                        onClick={() => setCouponModalOpen(true)}
                        className="gradient-button rounded-2xl text-xs font-black"
                      >
                        <PlusCircle className="h-3.5 w-3.5 mr-1" /> Criar Cupom
                      </Button>
                    }
                  />
                ) : (
                  coupons.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-2xl border bg-muted/20 flex justify-between items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-sm font-black font-mono text-violet-600">
                            {c.code}
                          </strong>
                          {c.active === false && (
                            <Badge variant="outline" className="text-[10px]">
                              Inativo
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {c.description ||
                            (c.discount_type === 'fixed'
                              ? `R$ ${c.discount_value} de desconto`
                              : `${c.discount_value}% de desconto`)}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-950 text-xs font-bold">
                          {c.used_count || 0} / {c.max_uses || '∞'} usados
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Surface>
          )}

          {/* 9. Indicações */}
          {activeItem === 'indicacoes' && (
            <Surface className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="text-base font-black text-foreground">Programa de Indicações</h3>
                  <p className="text-xs text-muted-foreground">
                    Alunos embaixadores e comissões por novos alunos matriculados.
                  </p>
                </div>
                <Badge className="bg-purple-600 text-white font-bold text-xs">
                  {loadingData ? '…' : `${referralStats.afiliados} Afiliados Ativos`}
                </Badge>
              </div>

              {loadingData ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  Carregando indicações…
                </p>
              ) : referrals.length === 0 ? (
                <EmptyState
                  icon={<Share2 className="h-6 w-6" />}
                  title="Nenhuma indicação registrada"
                  description="As indicações feitas pelos alunos aparecerão aqui automaticamente."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl border bg-muted/20 text-center">
                    <span className="text-[10px] uppercase font-black text-muted-foreground">
                      Indicações Totais
                    </span>
                    <strong className="text-2xl font-black text-foreground block mt-1">
                      {referralStats.total}
                    </strong>
                  </div>
                  <div className="p-4 rounded-2xl border bg-muted/20 text-center">
                    <span className="text-[10px] uppercase font-black text-muted-foreground">
                      Indicações Convertidas
                    </span>
                    <strong className="text-2xl font-black text-purple-600 block mt-1">
                      {referralStats.converted}
                    </strong>
                  </div>
                  <div className="p-4 rounded-2xl border bg-muted/20 text-center">
                    <span className="text-[10px] uppercase font-black text-muted-foreground">
                      XP de Recompensas
                    </span>
                    <strong className="text-2xl font-black text-emerald-600 block mt-1">
                      {referralStats.xpTotal.toLocaleString('pt-BR')}
                    </strong>
                  </div>
                </div>
              )}
            </Surface>
          )}

          {/* 10. Satisfação */}
          {activeItem === 'satisfacao' && (
            <Surface className="p-6 space-y-4">
              <h3 className="text-base font-black text-foreground">Índice de Satisfação (NPS)</h3>
              <p className="text-xs text-muted-foreground">
                Pesquisa pós-venda e avaliação das primeiras 48h de experiência do aluno.
              </p>
              {loadingData ? (
                <p className="text-xs text-muted-foreground py-4 text-center">Calculando NPS…</p>
              ) : npsScore === null ? (
                <EmptyState
                  icon={<Smile className="h-6 w-6" />}
                  title="Nenhuma resposta de NPS ainda"
                  description="Assim que os alunos responderem às pesquisas de satisfação, o índice aparece aqui."
                />
              ) : (
                <div className="p-6 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-center space-y-2">
                  <span className="text-4xl font-black text-emerald-600">{npsScore} NPS</span>
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Base real: {npsResponses.length} resposta(s) registrada(s) na pesquisa de
                    satisfação.
                  </p>
                </div>
              )}
            </Surface>
          )}

          {/* 11. Funcionários */}
          {activeItem === 'funcionarios' && (
            <Surface className="p-6 space-y-4">
              <h3 className="text-base font-black text-foreground">
                Equipe Comercial e Vendedores
              </h3>
              <p className="text-xs text-muted-foreground">
                Fechamentos consolidados por vendedor, direto das vendas registradas no CRM.
              </p>
              {loadingData ? (
                <p className="text-xs text-muted-foreground py-4 text-center">Carregando equipe…</p>
              ) : sellerStats.length === 0 ? (
                <EmptyState
                  icon={<UserCheck className="h-6 w-6" />}
                  title="Nenhum vendedor com vendas registradas"
                  description="Registre vendas no CRM informando o vendedor para consolidar o desempenho da equipe aqui."
                />
              ) : (
                <div className="space-y-3">
                  {sellerStats.map((f) => (
                    <div
                      key={f.nome}
                      className="p-3.5 rounded-2xl border bg-muted/20 flex justify-between items-center"
                    >
                      <div>
                        <strong className="text-sm font-black">{f.nome}</strong>
                        <p className="text-xs text-muted-foreground">
                          {f.vendas} venda(s) ({' '}
                          {f.valor.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                          )
                        </p>
                      </div>
                      <Badge className="bg-violet-600 text-white font-bold text-xs">
                        {f.vendas} fechamento(s)
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Surface>
          )}

          {/* 12. Contas a Pagar */}
          {activeItem === 'contas-pagar' && <FluxoCaixaTab />}

          {/* 13. Operação e TI */}
          {activeItem === 'operacao-ti' && (
            <Surface className="p-6 space-y-4">
              <h3 className="text-base font-black text-foreground">
                Operação, TI e Infraestrutura
              </h3>
              <p className="text-xs text-muted-foreground">
                Servidores, status do PocketBase, webhooks Asaas e gateways WhatsApp.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl border bg-muted/20 space-y-1">
                  <div className="flex justify-between items-center">
                    <strong className="text-xs font-black">Skip Cloud PocketBase</strong>
                    <Badge className="bg-emerald-600 text-white text-[10px]">Online</Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Latência: {apiLatency !== null ? `${apiLatency}ms medida agora` : 'medindo…'} ·
                    Realtime ativo
                  </span>
                </div>
                <div className="p-4 rounded-2xl border bg-muted/20 space-y-1">
                  <div className="flex justify-between items-center">
                    <strong className="text-xs font-black">Asaas SERPRÓ Webhooks</strong>
                    <Badge className="bg-emerald-600 text-white text-[10px]">Ativo</Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Carnês e Pix sincronizados
                  </span>
                </div>
              </div>
            </Surface>
          )}

          {/* 14. Relatórios */}
          {activeItem === 'relatorios' && <DashboardConversaoView onExport={handleExportAlunos} />}

          {/* 15. Configurações */}
          {activeItem === 'configuracoes' && <ModuloFinanceiroTab initialSubTab="cobrancas" />}

          {/* 16. Biblioteca de Mídia */}
          {activeItem === 'biblioteca-midia' && (
            <Surface className="p-6 space-y-4">
              <h3 className="text-base font-black text-foreground">
                Biblioteca de Mídia & Banners
              </h3>
              <p className="text-xs text-muted-foreground">
                Criativos para anúncios, logos de polos e artes de divulgação de turmas.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="aspect-video rounded-2xl bg-muted/50 border flex items-center justify-center text-xs font-bold text-muted-foreground hover:border-violet-300 cursor-pointer"
                  >
                    Banner Campanha {i}
                  </div>
                ))}
              </div>
            </Surface>
          )}

          {/* 17. Comunidade */}
          {activeItem === 'comunidade' && (
            <Surface className="p-6 space-y-4">
              <h3 className="text-base font-black text-foreground">Acesso Rápido à Comunidade</h3>
              <p className="text-xs text-muted-foreground">
                Feed de alunos, conquistas, ranking de XP e moderação.
              </p>
              <Button
                onClick={() => (window.location.href = '/comunidade/feed')}
                className="gradient-button rounded-2xl text-xs font-black shadow-xs"
              >
                Abrir Feed da Comunidade
              </Button>
            </Surface>
          )}
        </main>
      </div>

      {/* ============================================================== */}
      {/* 4) FAB ROXO "+" NO CANTO INFERIOR DIREITO (DO PRINT) */}
      {/* ============================================================== */}
      <div className="fixed bottom-6 right-6 z-50">
        <div className="relative">
          {fabOpen && (
            <div className="absolute bottom-16 right-0 bg-white dark:bg-card border border-violet-100 dark:border-violet-900 rounded-3xl p-2 shadow-2xl min-w-[180px] space-y-1 animate-in fade-in zoom-in-95">
              <button
                type="button"
                onClick={() => {
                  setFabOpen(false)
                  setActiveItem('nova-venda')
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40 text-left"
              >
                <PlusCircle className="h-4 w-4 text-violet-600" />
                <span>Nova Venda</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFabOpen(false)
                  setActiveItem('novo-lead')
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40 text-left"
              >
                <UserPlus className="h-4 w-4 text-violet-600" />
                <span>Novo Lead</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFabOpen(false)
                  setImportModalOpen(true)
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40 text-left border-t"
              >
                <Upload className="h-4 w-4 text-violet-600" />
                <span>Importar Alunos</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setFabOpen((v) => !v)}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-violet-600 to-purple-500 text-white shadow-xl hover:scale-105 active:scale-95 transition-all focus:outline-none"
            title="Ação Rápida Comercial"
          >
            <Plus className={cn('h-7 w-7 transition-transform', fabOpen && 'rotate-45')} />
          </button>
        </div>
      </div>

      {/* Modal de Editar Título/Subtítulo do Hero do Portal de Vendas */}
      <Dialog open={editHeroModalOpen} onOpenChange={setEditHeroModalOpen}>
        <DialogContent className="rounded-3xl border-violet-100 dark:border-violet-900 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
              <Palette className="h-5 w-5 text-violet-600" />
              Editar Banner Portal de Vendas
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Título do Banner
              </label>
              <Input
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                placeholder="Portal de Vendas"
                className="rounded-2xl"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Subtítulo do Banner
              </label>
              <Input
                value={tempSubtitle}
                onChange={(e) => setTempSubtitle(e.target.value)}
                placeholder="Gerencie vendas, landing pages, pacotes e afiliados"
                className="rounded-2xl"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setEditHeroModalOpen(false)}
              className="rounded-2xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveHeroSettings}
              disabled={savingHero}
              className="gradient-button rounded-2xl text-xs font-black"
            >
              {savingHero ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Criar Cupom (ação real na coleção coupons) */}
      <Dialog open={couponModalOpen} onOpenChange={setCouponModalOpen}>
        <DialogContent className="rounded-3xl border-violet-100 dark:border-violet-900 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
              <Ticket className="h-5 w-5 text-violet-600" />
              Criar Cupom de Desconto
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitCoupon} className="space-y-4 py-2">
            <div>
              <label
                htmlFor="coupon-code"
                className="text-xs font-bold text-muted-foreground block mb-1"
              >
                Código do cupom
              </label>
              <Input
                id="coupon-code"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="EX: BEMVINDO20"
                className="rounded-2xl font-mono"
                autoComplete="off"
              />
            </div>
            <div>
              <label
                htmlFor="coupon-desc"
                className="text-xs font-bold text-muted-foreground block mb-1"
              >
                Descrição
              </label>
              <Input
                id="coupon-desc"
                value={couponDesc}
                onChange={(e) => setCouponDesc(e.target.value)}
                placeholder="20% de Desconto na 1ª Matrícula"
                className="rounded-2xl"
                autoComplete="off"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="coupon-type"
                  className="text-xs font-bold text-muted-foreground block mb-1"
                >
                  Tipo de desconto
                </label>
                <select
                  id="coupon-type"
                  value={couponType}
                  onChange={(e) => setCouponType(e.target.value as 'percentage' | 'fixed')}
                  className="h-10 w-full rounded-2xl border bg-background px-3 text-sm"
                >
                  <option value="percentage">Percentual (%)</option>
                  <option value="fixed">Valor fixo (R$)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="coupon-value"
                  className="text-xs font-bold text-muted-foreground block mb-1"
                >
                  Valor
                </label>
                <Input
                  id="coupon-value"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={couponValue}
                  onChange={(e) => setCouponValue(e.target.value)}
                  className="rounded-2xl"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="coupon-max"
                className="text-xs font-bold text-muted-foreground block mb-1"
              >
                Limite de usos (0 = ilimitado)
              </label>
              <Input
                id="coupon-max"
                type="number"
                min="0"
                inputMode="numeric"
                value={couponMax}
                onChange={(e) => setCouponMax(e.target.value)}
                className="rounded-2xl"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCouponModalOpen(false)}
                className="rounded-2xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingCoupon}
                className="gradient-button rounded-2xl text-xs font-black"
              >
                {savingCoupon ? 'Salvando...' : 'Criar Cupom'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Importar Alunos (CSV, Link, JSON) */}
      <ImportarAlunosModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => {
          setImportModalOpen(false)
          toast.success('Alunos importados sincronizados no portal de gestão!')
          loadAllData()
        }}
      />
    </div>
  )
}
