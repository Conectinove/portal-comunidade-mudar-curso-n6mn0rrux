import React, { useState } from 'react'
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
  Image,
  MessageSquare,
  BarChart3,
  DollarSign,
  Search,
  Download,
  Palette,
  ChevronRight,
  ChevronDown,
  LayoutDashboard,
  GraduationCap,
  Sparkles,
  Upload,
  BookOpen,
  Briefcase,
  Layers,
  HelpCircle,
  FileText,
  Shield,
  Zap,
  Store,
  Bell,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { DashboardConversaoView } from './DashboardConversaoView'
import { PortalVendasOverview } from './PortalVendasOverview'
import { ImportarAlunosModal } from './ImportarAlunosModal'
import { NovaMatriculaWizard } from './NovaMatriculaWizard'
import { ListaMatriculas } from './ListaMatriculas'
import { CadastrosPorOrigemPanel } from '../CadastrosPorOrigemPanel'
import { ModuloFinanceiroTab } from './ModuloFinanceiroTab'
import { FluxoCaixaTab } from './FluxoCaixaTab'
import { ContratosTab } from './ContratosTab'
import { HorariosTab } from './HorariosTab'
import { ModuloPedagogicoIntegrado } from './ModuloPedagogicoTab'
import type { CourseRecord, CourseClassRecord, EnrollmentRecord } from '@/types/community'

export type VendasSidebarItemKey =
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

export interface PortalVendasProps {
  courses?: CourseRecord[]
  classes?: CourseClassRecord[]
  enrollments?: EnrollmentRecord[]
  initialTab?: string
  initialSection?: string
  onSwitchToSection?: (tab: string, section?: string) => void
}

export function PortalVendas({
  courses = [],
  classes = [],
  enrollments = [],
  initialTab,
  initialSection,
  onSwitchToSection,
}: PortalVendasProps) {
  // Item ativo no menu lateral do Portal de Vendas
  const [activeItem, setActiveItem] = useState<VendasSidebarItemKey>(
    (initialSection as VendasSidebarItemKey) || 'nova-venda',
  )

  // Sub-seletor interno (ex: visão geral x kpis x atividade)
  const [dashboardSubTab, setDashboardSubTab] = useState<'visao-geral' | 'kpis' | 'atividade'>(
    'visao-geral',
  )
  const [dashboardMenuOpen, setDashboardMenuOpen] = useState(true)
  const [cursosMenuOpen, setCursosMenuOpen] = useState(false)
  const [funisMenuOpen, setFunisMenuOpen] = useState(false)
  const [landingMenuOpen, setLandingMenuOpen] = useState(false)

  // Modais
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // 17 itens exatos do menu lateral pedidos pelo usuário:
  const menuItems: Array<{
    id: VendasSidebarItemKey
    label: string
    icon: React.ComponentType<{ className?: string }>
    badge?: string
    badgeColor?: string
    hasSubmenu?: boolean
  }> = [
    { id: 'dashboard-conversao', label: 'Dashboard Conversão', icon: TrendingUp },
    { id: 'roi-canal', label: 'ROI por Canal', icon: Percent },
    { id: 'nova-venda', label: 'Nova Venda', icon: PlusCircle, badge: 'Ativo' },
    { id: 'novo-lead', label: 'Novo Lead', icon: UserPlus },
    { id: 'leads-interessados', label: 'Leads / Interessados', icon: Users, badge: '936' },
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

  // Estrutura expandida para navegação completa do Portal de Gestão
  const [gestaoExpandedMenu, setGestaoExpandedMenu] = useState<
    'vendas' | 'alunos' | 'marketing' | 'financeiro' | 'cursos'
  >('vendas')

  // Exportar Alunos / Relatório em CSV
  const handleExportAlunos = () => {
    const list =
      enrollments.length > 0
        ? enrollments
        : [
            {
              student_name: 'Carlos Eduardo Silva',
              student_email: 'carlos.eduardo@exemplo.com',
              student_phone: '11987654321',
              payment_status: 'paga',
              amount: 497.0,
              billing_type: 'PIX',
              created: new Date().toISOString(),
            },
            {
              student_name: 'Mariana Souza Lima',
              student_email: 'mariana.souza@exemplo.com',
              student_phone: '21998765432',
              payment_status: 'paga',
              amount: 497.0,
              billing_type: 'CARTAO',
              created: new Date().toISOString(),
            },
          ]

    const header = 'Nome;E-mail;Telefone;Status;Valor;Forma de Pagamento;Data\n'
    const rows = list
      .map(
        (e: any) =>
          `"${e.student_name || ''}";"${e.student_email || ''}";"${e.student_phone || ''}";"${
            e.payment_status || 'paga'
          }";"${e.amount || 497}";"${e.billing_type || 'PIX'}";"${(e.created || '').slice(0, 10)}"`,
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
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* 2) HEADER DO PORTAL DE VENDAS (CONFORME A CAPTURA DE TELA) */}
      {/* ============================================================== */}
      <div className="space-y-4">
        {/* Breadcrumb e Título da Página:
            Breadcrumb: Admin > Vendas e CRM > Nova Venda
            Título: Fazer Nova Venda — Registre uma nova venda de curso ou pacote.
        */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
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
                    : activeItem === 'novo-lead'
                      ? 'Novo Lead'
                      : activeItem === 'leads-interessados'
                        ? 'Leads / Interessados'
                        : 'Nova Venda'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
                <PlusCircle className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-black text-foreground tracking-tight">
                  {activeItem === 'dashboard-conversao'
                    ? 'Dashboard de Conversão'
                    : activeItem === 'roi-canal'
                      ? 'ROI por Canal de Aquisição'
                      : 'Fazer Nova Venda'}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {activeItem === 'dashboard-conversao'
                    ? 'Analise o funil de vendas e identifique gargalos.'
                    : activeItem === 'roi-canal'
                      ? 'Comparativo de retorno sobre investimento e custo por canal.'
                      : 'Registre uma nova venda de curso ou pacote.'}
                </p>
              </div>
            </div>
          </div>

          {/* Cards resumo no topo do portal: 17 Alunos, 98 Matrículas, R$ 2.699 Receita, 32% Conversão */}
          <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
            <div className="bg-white/90 dark:bg-card/90 border border-violet-100 dark:border-violet-900/40 rounded-2xl px-3 py-1.5 text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground block">Alunos</span>
              <strong className="text-sm font-black text-foreground">
                {enrollments.length > 0 ? enrollments.length : 17}
              </strong>
            </div>
            <div className="bg-white/90 dark:bg-card/90 border border-violet-100 dark:border-violet-900/40 rounded-2xl px-3 py-1.5 text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground block">Matrículas</span>
              <strong className="text-sm font-black text-purple-600">98</strong>
            </div>
            <div className="bg-white/90 dark:bg-card/90 border border-violet-100 dark:border-violet-900/40 rounded-2xl px-3 py-1.5 text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground block">Receita</span>
              <strong className="text-sm font-black text-emerald-600">R$ 2.699</strong>
            </div>
            <div className="bg-white/90 dark:bg-card/90 border border-violet-100 dark:border-violet-900/40 rounded-2xl px-3 py-1.5 text-center shadow-xs">
              <span className="text-[10px] font-bold text-muted-foreground block">Conversão</span>
              <strong className="text-sm font-black text-violet-600">32%</strong>
            </div>
          </div>
        </div>

        {/* BANNER ROXO DO PORTAL DE VENDAS CONFORME CAPTURA */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 text-white shadow-xl">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-white shadow-inner">
                <Store className="h-7 w-7" />
              </span>
              <div>
                <h2 className="text-2xl font-black tracking-tight">Portal de Vendas</h2>
                <p className="text-xs text-white/85 font-medium mt-0.5">
                  Gerencie vendas, landing pages, pacotes e afiliados
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Busca no Banner */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/70" />
                <input
                  type="text"
                  placeholder="Buscar venda, lead, curso..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 w-48 sm:w-56 rounded-2xl bg-white/15 pl-8 pr-3 text-xs text-white placeholder-white/60 backdrop-blur-md border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/40"
                />
              </div>

              {/* Sino com badge 9+ */}
              <button
                type="button"
                onClick={() => toast.info('9+ novas notificações comerciais e vendas recentes.')}
                className="relative flex h-9 w-9 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-white hover:bg-white/30 transition-all"
                title="Notificações"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-600 text-[9px] font-black text-white shadow">
                  9+
                </span>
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

              {/* Botão Editar */}
              <button
                type="button"
                onClick={() => toast.info('Abrindo configurações de layout do Portal de Vendas.')}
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
      {/* GRID COM MENU LATERAL DO PORTAL DE VENDAS + ÁREA DE CONTEÚDO */}
      {/* ============================================================== */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* 1) MENU LATERAL DO PORTAL DE VENDAS COM OS 17 ITENS EXATOS */}
        <aside className="w-full lg:w-72 shrink-0 space-y-4">
          <Surface className="p-3.5 space-y-1">
            <div className="px-3 py-2 text-[11px] font-black uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Menu Comercial</span>
              <Badge variant="outline" className="text-[9px] font-bold">
                17 Módulos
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

          {/* Submenu da Sidebar no estilo da captura:
              Dashboard (Visão Geral, KPIs, Atividade Recente)
              Cursos
              Funis de Venda
              Landing Pages
          */}
          <Surface className="p-3.5 space-y-2">
            <div className="px-2 py-1 text-[10px] font-black uppercase text-muted-foreground">
              Navegação Interna
            </div>

            {/* Item Dashboard colapsável */}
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
                    onClick={() => {
                      setActiveItem('nova-venda')
                      setDashboardSubTab('visao-geral')
                    }}
                    className={cn(
                      'flex w-full items-center rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all text-left',
                      activeItem === 'nova-venda' && dashboardSubTab === 'visao-geral'
                        ? 'bg-violet-600 text-white font-black'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Visão Geral
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveItem('dashboard-conversao')
                    }}
                    className={cn(
                      'flex w-full items-center rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all text-left',
                      activeItem === 'dashboard-conversao'
                        ? 'bg-violet-600 text-white font-black'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    KPIs
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveItem('nova-venda')
                      setDashboardSubTab('atividade')
                    }}
                    className={cn(
                      'flex w-full items-center rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all text-left',
                      dashboardSubTab === 'atividade'
                        ? 'bg-violet-600 text-white font-black'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Atividade Recente
                  </button>
                </div>
              )}
            </div>

            {/* Cursos */}
            <button
              type="button"
              onClick={() => {
                setCursosMenuOpen((v) => !v)
                toast.info('Catálogo de Cursos & Produtos Comerciais')
              }}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/50"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="h-3.5 w-3.5 text-violet-600" />
                <span>Cursos</span>
              </div>
              <ChevronDown
                className={cn('h-3.5 w-3.5 transition-transform', !cursosMenuOpen && '-rotate-90')}
              />
            </button>

            {/* Funis de Venda */}
            <button
              type="button"
              onClick={() => {
                setActiveItem('dashboard-conversao')
              }}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/50"
            >
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-violet-600" />
                <span>Funis de Venda</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            {/* Landing Pages */}
            <button
              type="button"
              onClick={() => {
                setActiveItem('campanhas')
              }}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/50"
            >
              <div className="flex items-center gap-2">
                <Megaphone className="h-3.5 w-3.5 text-violet-600" />
                <span>Landing Pages</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </Surface>

          {/* ESTRUTURA GESTÃO: ALUNOS, VENDAS, MARKETING, FINANCEIRO, PEDAGÓGICO */}
          <Surface className="p-3.5 space-y-2">
            <div className="px-2 py-1 text-[10px] font-black uppercase text-muted-foreground flex justify-between items-center">
              <span>Módulos de Gestão</span>
              <Badge variant="outline" className="text-[9px]">
                Hub
              </Badge>
            </div>

            {/* Menu Alunos */}
            <details className="group">
              <summary className="flex items-center justify-between cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted/50 list-none">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
                  <span>Alunos</span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
              </summary>
              <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-violet-100 pl-2.5 text-[11px] text-muted-foreground">
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Jornada do Aluno')}
                >
                  Jornada do Aluno
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Boas-Vindas')}
                >
                  Boas-Vindas
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Leaderboard Global')}
                >
                  Leaderboard Global
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Alertas Mobile')}
                >
                  Alertas Mobile
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/comunidade/ranking')}
                >
                  Ranking
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/comunidade/metas')}
                >
                  Missões
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/comunidade/dashboard')}
                >
                  Dashboard do Aluno
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => onSwitchToSection?.('matriculas', 'matriculas-todas')}
                >
                  Matrículas Presenciais
                </div>
                <div
                  className="py-1 text-violet-600 font-black cursor-pointer"
                  onClick={() => setImportModalOpen(true)}
                >
                  ⭐ Importar Alunos
                </div>
              </div>
            </details>

            {/* Menu Vendas */}
            <details className="group" open>
              <summary className="flex items-center justify-between cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted/50 list-none">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-3.5 w-3.5 text-violet-600" />
                  <span>Vendas</span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
              </summary>
              <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-violet-100 pl-2.5 text-[11px] text-muted-foreground">
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Promoção')}
                >
                  Promoção
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Trial Ativo')}
                >
                  Trial
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/matricula/serpro')}
                >
                  Checkout
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => setActiveItem('nova-venda')}
                >
                  Venda de Cursos
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/catalogo')}
                >
                  Catálogo
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Lançamento de Turma')}
                >
                  Lançamento
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Curso Web Design')}
                >
                  Curso Web Design
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Subscribe')}
                >
                  Subscribe
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Empreste Lucros')}
                >
                  Empreste Lucros
                </div>
              </div>
            </details>

            {/* Menu Marketing */}
            <details className="group">
              <summary className="flex items-center justify-between cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted/50 list-none">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-3.5 w-3.5 text-violet-600" />
                  <span>Marketing</span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
              </summary>
              <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-violet-100 pl-2.5 text-[11px] text-muted-foreground">
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/comunidade/carreiras')}
                >
                  Profissões
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Vida boa além da CLT')}
                >
                  Vida boa além da CLT
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/comunidade/admin?tab=landing-pages')}
                >
                  Marketing & SEO
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('IA & Automação')}
                >
                  IA & Automação
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/comunidade/assistente')}
                >
                  IA Centro
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('API Docs')}
                >
                  API Docs
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/comunidade/admin')}
                >
                  Admin Interno
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => onSwitchToSection?.('perfis-usuarios')}
                >
                  Roles (Admin Master)
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => setActiveItem('dashboard-conversao')}
                >
                  Leads Analytics
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Novo Relatório')}
                >
                  Novo Relatório
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('UX Audit')}
                >
                  UX Audit
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Gerenciar Menus')}
                >
                  Gerenciar Menus
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => (window.location.href = '/configuracoes')}
                >
                  Configurações Globais
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Developer Console')}
                >
                  Developer
                </div>
              </div>
            </details>

            {/* Menu Financeiro */}
            <details className="group">
              <summary className="flex items-center justify-between cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted/50 list-none">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-3.5 w-3.5 text-violet-600" />
                  <span>Financeiro</span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
              </summary>
              <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-violet-100 pl-2.5 text-[11px] text-muted-foreground">
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => onSwitchToSection?.('fluxo-caixa')}
                >
                  Fluxo de Caixa
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => onSwitchToSection?.('matriculas', 'contratos')}
                >
                  Contratos
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => onSwitchToSection?.('financeiro')}
                >
                  Boletos
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Recebimentos confirmados')}
                >
                  Recebimentos
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Parcelas Vencidas')}
                >
                  Parcelas Vencidas
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Inadimplência')}
                >
                  Inadimplência
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Cancelamentos')}
                >
                  Cancelamentos
                </div>
                <div
                  className="py-1 hover:text-violet-600 cursor-pointer font-medium"
                  onClick={() => toast.info('Bolsistas')}
                >
                  Bolsistas
                </div>
              </div>
            </details>

            {/* Cursos e Produtos, Turmas, Pedagógico */}
            <div className="space-y-1 pt-1 border-t">
              <button
                type="button"
                onClick={() => (window.location.href = '/catalogo')}
                className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 text-violet-600" />
                  <span>Cursos e Produtos</span>
                </div>
                <ChevronRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchToSection?.('turmas')}
                className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-violet-600" />
                  <span>Turmas</span>
                </div>
                <ChevronRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchToSection?.('pedagogico')}
                className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
                  <span>Pedagógico</span>
                </div>
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </Surface>

          {/* Botão de Destaque: Importar Alunos */}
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
          {/* 1. Dashboard de Conversão */}
          {activeItem === 'dashboard-conversao' && <DashboardConversaoView />}

          {/* 2. ROI por Canal */}
          {activeItem === 'roi-canal' && (
            <div className="space-y-6">
              <DashboardConversaoView />
            </div>
          )}

          {/* 3. Nova Venda / Visão Geral da captura */}
          {activeItem === 'nova-venda' && (
            <div className="space-y-6">
              {/* Seletor de Visão Geral / Formulário */}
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
                  Visão Geral da Captura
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
                  Formulário Nova Venda Manual
                </button>
              </div>

              {dashboardSubTab === 'visao-geral' ? (
                <PortalVendasOverview
                  onNavigateSection={(sec) => {
                    if (sec === 'dashboard-conversao') setActiveItem('dashboard-conversao')
                    else if (sec === 'indicacoes') setActiveItem('indicacoes')
                    else if (sec === 'campanhas') setActiveItem('campanhas')
                    else if (sec === 'relatorios') setActiveItem('relatorios')
                  }}
                  onOpenImportModal={() => setImportModalOpen(true)}
                />
              ) : (
                <NovaMatriculaWizard
                  currentStep={1}
                  onStepChange={() => {}}
                  courses={courses}
                  classes={classes}
                  onEnrollmentCreated={() => {
                    toast.success('Venda registrada com sucesso no sistema!')
                    setDashboardSubTab('visao-geral')
                  }}
                />
              )}
            </div>
          )}

          {/* 4. Novo Lead */}
          {activeItem === 'novo-lead' && (
            <Surface className="p-6 space-y-4 max-w-xl mx-auto">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
                  <UserPlus className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-foreground">Cadastrar Novo Lead</h3>
                  <p className="text-xs text-muted-foreground">
                    Insira o interessado para início da régua de nutrição comercial.
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  toast.success('Lead adicionado ao funil com sucesso!')
                  setActiveItem('leads-interessados')
                }}
                className="space-y-4 pt-2"
              >
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1">
                    Nome Completo
                  </label>
                  <Input placeholder="Ex: Roberto Carlos" className="rounded-2xl" required />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">
                      E-mail
                    </label>
                    <Input
                      type="email"
                      placeholder="roberto@email.com"
                      className="rounded-2xl"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground block mb-1">
                      WhatsApp / Telefone
                    </label>
                    <Input placeholder="(11) 99999-9999" className="rounded-2xl" required />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1">
                    Curso de Interesse
                  </label>
                  <select className="h-10 w-full rounded-2xl border bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500">
                    <option>Formação SERPRÓ 360</option>
                    <option>Curso Web Design</option>
                    <option>Profissões do Futuro</option>
                    <option>Empreste Lucros</option>
                  </select>
                </div>
                <Button className="gradient-button w-full rounded-2xl font-black text-xs h-11">
                  Salvar Lead Comercial
                </Button>
              </form>
            </Surface>
          )}

          {/* 5. Leads / Interessados */}
          {activeItem === 'leads-interessados' && <CadastrosPorOrigemPanel />}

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
                      Contatos prioritários para ligação, WhatsApp e fechamento com desconto.
                    </p>
                  </div>
                </div>
                <Badge className="bg-emerald-600 text-white font-bold text-xs">
                  8 Leads Pendentes Hoje
                </Badge>
              </div>

              <div className="space-y-3">
                {[
                  {
                    nome: 'Juliana Costa',
                    tel: '(11) 98765-4321',
                    interesse: 'Curso Web Design',
                    status: 'Tentativa 1',
                    tempo: 'Há 25 min',
                  },
                  {
                    nome: 'Fernando Silveira',
                    tel: '(69) 99234-5678',
                    interesse: 'SERPRÓ Presencial - Polo RO',
                    status: 'Agendou Retorno',
                    tempo: 'Há 1 hora',
                  },
                  {
                    nome: 'Beatriz Almeida',
                    tel: '(21) 98111-2233',
                    interesse: 'Profissões',
                    status: 'Interesse Alto',
                    tempo: 'Há 3 horas',
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-violet-300 transition-all"
                  >
                    <div>
                      <strong className="text-sm font-black text-foreground">{item.nome}</strong>
                      <p className="text-xs text-muted-foreground">
                        {item.tel} · Curso:{' '}
                        <span className="text-violet-600 font-bold">{item.interesse}</span>
                      </p>
                      <span className="text-[10px] text-muted-foreground">{item.tempo}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs font-bold">
                        {item.status}
                      </Badge>
                      <Button
                        size="sm"
                        onClick={() => toast.success(`Iniciando discagem para ${item.nome}`)}
                        className="rounded-xl text-xs font-bold gap-1 gradient-button"
                      >
                        <PhoneCall className="h-3 w-3" /> Ligar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Surface>
          )}

          {/* 7. Campanhas */}
          {activeItem === 'campanhas' && (
            <Surface className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-foreground">Campanhas Ativas</h3>
                  <p className="text-xs text-muted-foreground">
                    Páginas de captura, anúncios e réguas de e-mail marketing.
                  </p>
                </div>
                <Button
                  onClick={() => toast.info('Nova Campanha iniciada.')}
                  className="gradient-button rounded-2xl text-xs font-black"
                >
                  <PlusCircle className="h-3.5 w-3.5 mr-1" /> Nova Campanha
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border bg-muted/20 space-y-2">
                  <div className="flex justify-between items-center">
                    <strong className="text-sm font-black">Meta Ads — Web Design 2026</strong>
                    <Badge className="bg-emerald-600 text-white text-[10px]">Ativa</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Público de 18 a 35 anos interessados em transição de carreira para tecnologia.
                  </p>
                  <div className="flex justify-between text-xs pt-2 border-t">
                    <span>
                      Gasto: <strong>R$ 1.450,00</strong>
                    </span>
                    <span>
                      Leads: <strong className="text-purple-600">340</strong>
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border bg-muted/20 space-y-2">
                  <div className="flex justify-between items-center">
                    <strong className="text-sm font-black">Google Ads — SERPRÓ Concursos</strong>
                    <Badge className="bg-emerald-600 text-white text-[10px]">Ativa</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Palavras-chave: edital serpro, vaga t.i público, preparatório online.
                  </p>
                  <div className="flex justify-between text-xs pt-2 border-t">
                    <span>
                      Gasto: <strong>R$ 2.100,00</strong>
                    </span>
                    <span>
                      Leads: <strong className="text-purple-600">490</strong>
                    </span>
                  </div>
                </div>
              </div>
            </Surface>
          )}

          {/* 8. Cupons de Desconto */}
          {activeItem === 'cupons' && (
            <Surface className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-foreground">Cupons de Desconto</h3>
                  <p className="text-xs text-muted-foreground">
                    Códigos promocionais para campanhas de desconto em matrículas.
                  </p>
                </div>
                <Button
                  onClick={() => toast.info('Criador de Cupom aberto.')}
                  className="gradient-button rounded-2xl text-xs font-black"
                >
                  <PlusCircle className="h-3.5 w-3.5 mr-1" /> Criar Cupom
                </Button>
              </div>

              <div className="space-y-3">
                {[
                  {
                    codigo: 'BEMVINDO20',
                    desc: '20% de Desconto na 1ª Matrícula',
                    usos: 42,
                    max: 100,
                  },
                  { codigo: 'POLOROLIM', desc: 'R$ 100 OFF Polo Presencial', usos: 18, max: 50 },
                  { codigo: 'AFILIADOVIP', desc: '15% de Desconto Parceiros', usos: 94, max: 200 },
                ].map((c, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl border bg-muted/20 flex justify-between items-center"
                  >
                    <div>
                      <strong className="text-sm font-black font-mono text-violet-600">
                        {c.codigo}
                      </strong>
                      <p className="text-xs text-muted-foreground">{c.desc}</p>
                    </div>
                    <div className="text-right">
                      <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-950 text-xs font-bold">
                        {c.usos} / {c.max} usados
                      </Badge>
                    </div>
                  </div>
                ))}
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
                  6 Afiliados Ativos
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl border bg-muted/20 text-center">
                  <span className="text-[10px] uppercase font-black text-muted-foreground">
                    Indicações Totais
                  </span>
                  <strong className="text-2xl font-black text-foreground block mt-1">148</strong>
                </div>
                <div className="p-4 rounded-2xl border bg-muted/20 text-center">
                  <span className="text-[10px] uppercase font-black text-muted-foreground">
                    Matrículas Geradas
                  </span>
                  <strong className="text-2xl font-black text-purple-600 block mt-1">40</strong>
                </div>
                <div className="p-4 rounded-2xl border bg-muted/20 text-center">
                  <span className="text-[10px] uppercase font-black text-muted-foreground">
                    Comissões Pagas
                  </span>
                  <strong className="text-2xl font-black text-emerald-600 block mt-1">
                    R$ 1.960
                  </strong>
                </div>
              </div>
            </Surface>
          )}

          {/* 10. Satisfação */}
          {activeItem === 'satisfacao' && (
            <Surface className="p-6 space-y-4">
              <h3 className="text-base font-black text-foreground">Índice de Satisfação (NPS)</h3>
              <p className="text-xs text-muted-foreground">
                Pesquisa pós-venda e avaliação das primeiras 48h de experiência do aluno.
              </p>
              <div className="p-6 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-center space-y-2">
                <span className="text-4xl font-black text-emerald-600">92 NPS</span>
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Zona de Excelência · 96% dos novos alunos recomendam a Comunidade MudarCurso.
                </p>
              </div>
            </Surface>
          )}

          {/* 11. Funcionários */}
          {activeItem === 'funcionarios' && (
            <Surface className="p-6 space-y-4">
              <h3 className="text-base font-black text-foreground">
                Equipe Comercial e Vendedores
              </h3>
              <p className="text-xs text-muted-foreground">
                Metas, comissões individuais e fechamentos por atendente.
              </p>
              <div className="space-y-3">
                {[
                  {
                    nome: 'Ana Carolina (Comercial SP)',
                    vendas: 42,
                    meta: 50,
                    valor: 'R$ 20.874,00',
                  },
                  { nome: 'Lucas Ribeiro (Polo RO)', vendas: 36, meta: 35, valor: 'R$ 17.892,00' },
                  { nome: 'Mariana Duarte (Online)', vendas: 20, meta: 30, valor: 'R$ 9.940,00' },
                ].map((f, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl border bg-muted/20 flex justify-between items-center"
                  >
                    <div>
                      <strong className="text-sm font-black">{f.nome}</strong>
                      <p className="text-xs text-muted-foreground">
                        {f.vendas} vendas ({f.valor})
                      </p>
                    </div>
                    <Badge className="bg-violet-600 text-white font-bold text-xs">
                      {Math.round((f.vendas / f.meta) * 100)}% da meta
                    </Badge>
                  </div>
                ))}
              </div>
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
                    Latência: 42ms · Realtime ativo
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
          {activeItem === 'relatorios' && <DashboardConversaoView />}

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
                onClick={() => (window.location.href = '/comunidade')}
                className="gradient-button rounded-2xl text-xs font-black"
              >
                Abrir Feed da Comunidade
              </Button>
            </Surface>
          )}
        </main>
      </div>

      {/* Modal de Importar Alunos (CSV, Link, JSON) */}
      <ImportarAlunosModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => {
          setImportModalOpen(false)
          toast.success('Alunos importados sincronizados no portal de gestão!')
        }}
      />
    </div>
  )
}
