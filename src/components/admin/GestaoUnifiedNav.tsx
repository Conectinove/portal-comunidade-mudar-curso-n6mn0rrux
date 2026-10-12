import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import {
  GraduationCap,
  LayoutDashboard,
  UserPlus,
  FileText,
  FileCheck,
  DollarSign,
  TrendingUp,
  Clock,
  Users,
  Briefcase,
  Upload,
  BookOpen,
  Radio,
  CreditCard,
  MessageSquare,
  Sparkles,
  Search,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  Layers,
  Settings,
  X,
  ExternalLink,
  Menu,
  CheckCircle2,
  AlertTriangle,
  Rocket,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export interface GestaoBadges {
  matriculasPendentes: number
  contratosPendentes: number
  inadimplentes: number
  totalMatriculas: number
  totalTurmas: number
  totalContratos: number
}

export type GestaoSectionCategory =
  | 'visao-geral'
  | 'crescimento'
  | 'matriculas'
  | 'contratos-financeiro'
  | 'sala-admin'
  | 'comunidade-admin'
  | 'configuracoes'

export interface GestaoNavItem {
  id: string
  label: string
  category: GestaoSectionCategory
  icon: React.ComponentType<{ className?: string }>
  badgeKey?: keyof GestaoBadges
  badgeColor?: 'violet' | 'amber' | 'rose' | 'emerald'
  description?: string
  isDirectLink?: string
}

export interface GestaoCategoryDef {
  id: GestaoSectionCategory
  title: string
  icon: React.ComponentType<{ className?: string }>
}

export const GESTAO_CATEGORIES: GestaoCategoryDef[] = [
  { id: 'visao-geral', title: 'Visão Geral & Operação', icon: LayoutDashboard },
  { id: 'crescimento', title: 'Crescimento & Aquisição', icon: TrendingUp },
  { id: 'matriculas', title: 'Matrículas & Alunos', icon: GraduationCap },
  { id: 'contratos-financeiro', title: 'Contratos & Financeiro', icon: DollarSign },
  { id: 'sala-admin', title: 'Sala de Aula & Docência', icon: BookOpen },
  { id: 'comunidade-admin', title: 'Comunidade & Moderação', icon: Users },
  { id: 'configuracoes', title: 'Configurações & Integrações', icon: Settings },
]

export const GESTAO_NAV_ITEMS: GestaoNavItem[] = [
  // Visão Geral
  {
    id: 'dashboard',
    label: 'Dashboard Executivo',
    category: 'visao-geral',
    icon: LayoutDashboard,
    description: '11 KPIs executivos, evolução de matrículas e alertas operacionais',
  },
  {
    id: 'perfis-usuarios',
    label: 'Perfis de Usuários',
    category: 'visao-geral',
    icon: ShieldCheck,
    badgeColor: 'violet',
    description: 'Gestão dos 6 papéis, troca em 1 clique e controle de permissões',
  },
  {
    id: 'funil',
    label: 'Funil de Conversão',
    category: 'visao-geral',
    icon: TrendingUp,
    description: 'Taxa de conversão de cadastros até o pagamento',
  },

  // Crescimento & Aquisição
  {
    id: 'origem-cadastros',
    label: 'Cadastros por Origem',
    category: 'crescimento',
    icon: TrendingUp,
    description: 'Rastreamento de canais de aquisição, UTMs, referrer e conversões',
  },

  // Matrículas & Alunos
  {
    id: 'nova-matricula',
    label: 'Nova Matrícula (Wizard)',
    category: 'matriculas',
    icon: UserPlus,
    description: 'Cadastro em 6 etapas: dados, endereço, curso, pagamento e contrato',
  },
  {
    id: 'matriculas-todas',
    label: 'Todas as Matrículas',
    category: 'matriculas',
    icon: FileText,
    badgeKey: 'totalMatriculas',
    badgeColor: 'violet',
    description: 'Listagem completa em cards ou tabela executiva',
  },
  {
    id: 'matriculas-pendentes',
    label: 'Matrículas Pendentes',
    category: 'matriculas',
    icon: Clock,
    badgeKey: 'matriculasPendentes',
    badgeColor: 'amber',
    description: 'Aguardando pagamento ou assinatura do contrato',
  },
  {
    id: 'matriculas-ativas',
    label: 'Matrículas Ativas (Pagas)',
    category: 'matriculas',
    icon: CheckCircle2,
    badgeColor: 'emerald',
    description: 'Alunos com acesso liberado aos cursos e aulas',
  },
  {
    id: 'importar-alunos',
    label: 'Importar Alunos (CSV/Lote)',
    category: 'matriculas',
    icon: Upload,
    description: 'Importação em massa de turmas ou planilhas de polos',
  },

  // Contratos & Financeiro
  {
    id: 'contratos',
    label: 'Painel de Contratos',
    category: 'contratos-financeiro',
    icon: FileCheck,
    badgeKey: 'contratosPendentes',
    badgeColor: 'amber',
    description: 'Modelos oficiais Conectinove, hash digital, disparo WhatsApp/E-mail',
  },
  {
    id: 'financeiro',
    label: 'Módulo Financeiro & Boletos',
    category: 'contratos-financeiro',
    icon: DollarSign,
    badgeKey: 'inadimplentes',
    badgeColor: 'rose',
    description: 'Carnê de boletos, cobranças Asaas, parcelas e recibos',
  },
  {
    id: 'fluxo-caixa',
    label: 'Fluxo de Caixa',
    category: 'contratos-financeiro',
    icon: Briefcase,
    description: 'Entradas recebidas, projeção de receitas e conciliação',
  },
  {
    id: 'regras-financeiras',
    label: 'Regras Financeiras',
    category: 'contratos-financeiro',
    icon: Sparkles,
    description: 'Políticas de parcelamento, juros, suspensão e descontos',
  },

  // Sala de Aula & Docência
  {
    id: 'turmas',
    label: 'Grade de Aulas & Turmas',
    category: 'sala-admin',
    icon: BookOpen,
    badgeKey: 'totalTurmas',
    badgeColor: 'violet',
    description: 'Cronograma semanal, horários por dia e alocação de turmas',
  },
  {
    id: 'painel-professor',
    label: 'Painel do Professor (Ao Vivo)',
    category: 'sala-admin',
    icon: Radio,
    description: 'Transmissão, cronômetro de aula, presença e XP automático',
  },
  {
    id: 'chat-turma',
    label: 'Chat da Turma Ao Vivo',
    category: 'sala-admin',
    icon: MessageSquare,
    description: 'Comunicação em tempo real entre instrutor e alunos conectados',
  },
  {
    id: 'pedagogico',
    label: 'Módulo Pedagógico Integrado',
    category: 'sala-admin',
    icon: GraduationCap,
    description: 'Progresso, presença, evasão e avisos aos responsáveis',
  },

  // Comunidade & Moderação (acessos diretos aos módulos administrativos existentes)
  {
    id: 'onboarding',
    label: 'Onboarding de Alunos',
    category: 'comunidade-admin',
    icon: Sparkles,
    description: 'Etapas de boas-vindas, formulário e contas EAD auto-geradas',
  },
  {
    id: 'comunidade-health',
    label: 'Saúde da Comunidade',
    category: 'comunidade-admin',
    icon: ShieldAlert,
    isDirectLink: '/comunidade/admin?tab=health',
    description: 'Engajamento, retenção e métricas de atividade dos membros',
  },
  {
    id: 'comunidade-moderacao',
    label: 'Moderação de Posts',
    category: 'comunidade-admin',
    icon: MessageSquare,
    isDirectLink: '/comunidade/admin?tab=posts',
    description: 'Aprovação ou reprovação de publicações da comunidade',
  },
  {
    id: 'comunidade-simulados',
    label: 'Simulados & Quizzes',
    category: 'comunidade-admin',
    icon: Layers,
    isDirectLink: '/comunidade/admin?tab=quizzes',
    description: 'Banco de questões, desafios semanais e taxas de acerto',
  },

  // Configurações & Integrações
  {
    id: 'landing-pages',
    label: 'Páginas que Vendem',
    category: 'crescimento',
    icon: Rocket,
    isDirectLink: '/comunidade/admin?tab=landing-pages',
    description: 'Construtor avançado de landing pages com SEO IA, preview e régua de follow-up',
  },
  {
    id: 'checkout-config',
    label: 'Checkout & Landing Page',
    category: 'configuracoes',
    icon: CreditCard,
    isDirectLink: '/comunidade/admin?tab=checkout',
    description: 'Personalização visual, depoimentos e configuração de gateways',
  },
  {
    id: 'divulgacao-kit',
    label: 'Kit de Divulgação (WATI / Donna)',
    category: 'configuracoes',
    icon: MessageSquare,
    isDirectLink: '/comunidade/admin?tab=divulgacao',
    description: 'Templates WATI Donna Simpática, copies para afiliados e WhatsApp',
  },
  {
    id: 'suri-whatsapp',
    label: 'Suri AI — WhatsApp',
    category: 'configuracoes',
    icon: MessageSquare,
    isDirectLink: '/configuracoes#suri-whatsapp',
    description: 'Gateway Cloud API Suri AI (cb11960664), Token, Webhook e Disparos',
  },
  {
    id: 'configuracoes-sistema',
    label: 'Configurações do Portal',
    category: 'configuracoes',
    icon: Settings,
    isDirectLink: '/configuracoes',
    description: 'Integrações Asaas, PocketBase, E-mails e parâmetros globais',
  },
]

export interface GestaoGlobalSearchResult {
  id: string
  title: string
  subtitle: string
  category: string
  type: 'matricula' | 'contrato' | 'turma' | 'ferramenta'
  targetTab: string
  targetSection?: string
  directUrl?: string
}

interface GestaoUnifiedNavProps {
  currentTab: string
  currentSubSection: string
  onSelectTab: (tab: string, subSection?: string) => void
  breadcrumbs?: Array<{ label: string; onClick?: () => void; active?: boolean }>
  onQuickAction?: (action: 'nova-matricula' | 'exportar' | 'carne' | 'busca') => void
}

export function GestaoUnifiedNav({
  currentTab,
  currentSubSection,
  onSelectTab,
  breadcrumbs,
  onQuickAction,
}: GestaoUnifiedNavProps) {
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GestaoGlobalSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Badges com dados reais do PocketBase
  const [badges, setBadges] = useState<GestaoBadges>({
    matriculasPendentes: 0,
    contratosPendentes: 0,
    inadimplentes: 0,
    totalMatriculas: 0,
    totalTurmas: 0,
    totalContratos: 0,
  })

  // Carregar contagens reais
  useEffect(() => {
    let active = true

    async function fetchRealBadges() {
      try {
        const [contractsRes, enrollmentsRes, classesRes] = await Promise.allSettled([
          pb.collection('student_contracts').getFullList({
            fields: 'id,status',
            requestKey: null,
          }),
          pb.collection('enrollments').getFullList({
            fields: 'id,payment_status,due_date',
            requestKey: null,
          }),
          pb.collection('course_classes').getFullList({
            fields: 'id,status',
            requestKey: null,
          }),
        ])

        if (!active) return

        let cPendentes = 0
        let cTotal = 0
        if (contractsRes.status === 'fulfilled') {
          const list = contractsRes.value as Array<{ id: string; status?: string }>
          cTotal = list.length
          cPendentes = list.filter((c) => c.status === 'pendente' || !c.status).length
        }

        let mPendentes = 0
        let mTotal = 0
        let inadimplentes = 0
        const now = new Date()

        if (enrollmentsRes.status === 'fulfilled') {
          const list = enrollmentsRes.value as Array<{
            id: string
            payment_status?: string
            due_date?: string
          }>
          mTotal = list.length
          list.forEach((e) => {
            if (e.payment_status === 'pendente' || !e.payment_status) {
              mPendentes++
              if (e.due_date && new Date(e.due_date) < now) {
                inadimplentes++
              }
            }
          })
        }

        let tTotal = 0
        if (classesRes.status === 'fulfilled') {
          tTotal = (classesRes.value as any[]).length
        }

        setBadges({
          contratosPendentes: cPendentes,
          totalContratos: cTotal,
          matriculasPendentes: mPendentes,
          totalMatriculas: mTotal,
          inadimplentes,
          totalTurmas: tTotal,
        })
      } catch (err) {
        console.warn('[GestaoUnifiedNav] Erro ao carregar badges reais:', err)
      }
    }

    void fetchRealBadges()

    const interval = setInterval(fetchRealBadges, 30000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  // Busca global rápida e profunda no banco
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([])
      return
    }

    const term = searchQuery.toLowerCase().trim()
    let active = true
    setIsSearching(true)

    const timer = setTimeout(async () => {
      const results: GestaoGlobalSearchResult[] = []

      // 1. Ferramentas do Menu
      GESTAO_NAV_ITEMS.forEach((item) => {
        if (
          item.label.toLowerCase().includes(term) ||
          item.description?.toLowerCase().includes(term)
        ) {
          results.push({
            id: `tool-${item.id}`,
            title: item.label,
            subtitle: item.description || 'Ferramenta da Gestão',
            category: 'Menu / Ferramenta',
            type: 'ferramenta',
            targetTab: item.category === 'matriculas' ? 'matriculas' : item.id,
            targetSection: item.id,
            directUrl: item.isDirectLink,
          })
        }
      })

      // 2. Busca no PocketBase (Matrículas e Contratos)
      try {
        const [enrMatches, contractMatches] = await Promise.allSettled([
          pb.collection('enrollments').getList(1, 6, {
            filter: `student_name ~ "${term}" || student_email ~ "${term}" || student_cpf ~ "${term}" || access_code ~ "${term}"`,
            requestKey: null,
          }),
          pb.collection('student_contracts').getList(1, 6, {
            filter: `student_name ~ "${term}" || student_cpf ~ "${term}" || contract_number ~ "${term}" || signature_code ~ "${term}"`,
            requestKey: null,
          }),
        ])

        if (active) {
          if (enrMatches.status === 'fulfilled') {
            enrMatches.value.items.forEach((e: any) => {
              results.push({
                id: `enr-${e.id}`,
                title: e.student_name || 'Aluno Sem Nome',
                subtitle: `Matrícula: ${e.access_code || e.id} · ${e.payment_status || 'pendente'} · ${e.student_email || e.student_cpf || ''}`,
                category: 'Matrícula Presencial',
                type: 'matricula',
                targetTab: 'matriculas',
                targetSection: 'matriculas-todas',
              })
            })
          }

          if (contractMatches.status === 'fulfilled') {
            contractMatches.value.items.forEach((c: any) => {
              results.push({
                id: `contract-${c.id}`,
                title: `Contrato ${c.contract_number || c.id.slice(0, 8)}`,
                subtitle: `Aluno: ${c.student_name || 'N/A'} · Status: ${c.status || 'pendente'} · Hash: ${c.signature_code || '---'}`,
                category: 'Contrato Digital',
                type: 'contrato',
                targetTab: 'matriculas',
                targetSection: 'contratos',
              })
            })
          }
        }
      } catch (err) {
        console.warn('Erro na busca global da Gestão:', err)
      } finally {
        if (active) {
          setSearchResults(results)
          setIsSearching(false)
        }
      }
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [searchQuery])

  // Abertura de busca com atalho de teclado Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setGlobalSearchOpen(true)
        setTimeout(() => searchInputRef.current?.focus(), 80)
      } else if (e.key === 'Escape') {
        setGlobalSearchOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleSelectSearchResult = (result: GestaoGlobalSearchResult) => {
    setGlobalSearchOpen(false)
    setSearchQuery('')
    if (result.directUrl) {
      navigate(result.directUrl)
    } else {
      onSelectTab(result.targetTab, result.targetSection)
    }
  }

  const { user } = useAuth()
  const perms = getUserPermissions(user)

  // Filtra itens de acordo com o papel:
  // - admin_master: tudo
  // - professor: apenas turmas, painel do professor, chat da turma e pedagógico (sala-admin)
  // - vendedor: apenas funil de conversão, cadastros por origem, e abas de matrículas/contratos
  const filteredNavItems = useMemo(() => {
    if (perms.isAdminMaster) return GESTAO_NAV_ITEMS
    if (perms.isProfessor) {
      return GESTAO_NAV_ITEMS.filter((item) =>
        ['turmas', 'painel-professor', 'chat-turma', 'pedagogico'].includes(item.id),
      )
    }
    if (perms.isVendedor) {
      return GESTAO_NAV_ITEMS.filter(
        (item) =>
          [
            'funil',
            'origem-cadastros',
            'nova-matricula',
            'matriculas-todas',
            'matriculas-pendentes',
            'matriculas-ativas',
            'contratos',
          ].includes(item.id) || item.category === 'matriculas',
      )
    }
    return []
  }, [perms])

  // Agrupamento dos itens por categoria filtrados
  const groupedNav = useMemo(() => {
    return GESTAO_CATEGORIES.map((cat) => ({
      ...cat,
      items: filteredNavItems.filter((item) => item.category === cat.id),
    })).filter((cat) => cat.items.length > 0)
  }, [filteredNavItems])

  // Verificar se um item está ativo
  const isItemActive = (item: GestaoNavItem) => {
    if (item.category === 'matriculas') {
      if (currentTab === 'matriculas') {
        if (item.id === 'nova-matricula') return currentSubSection === 'nova-matricula'
        if (item.id === 'matriculas-todas')
          return (
            currentSubSection === 'matriculas-todas' ||
            currentSubSection === 'matriculas-busca' ||
            !currentSubSection
          )
        if (item.id === 'matriculas-pendentes') return currentSubSection === 'matriculas-pendentes'
        if (item.id === 'matriculas-ativas') return currentSubSection === 'matriculas-ativas'
        if (item.id === 'importar-alunos') return currentSubSection === 'importar-alunos'
      }
      return false
    }

    if (item.id === 'dashboard') {
      return currentTab === 'matriculas' && currentSubSection === 'dashboard'
    }

    if (item.id === 'contratos') {
      return (
        (currentTab === 'matriculas' && currentSubSection === 'contratos') ||
        currentTab === 'contratos'
      )
    }

    if (item.id === 'financeiro') {
      return (
        currentTab === 'financeiro' ||
        (currentTab === 'matriculas' && currentSubSection.startsWith('financeiro-'))
      )
    }

    if (item.id === 'fluxo-caixa') {
      return (
        currentTab === 'fluxo-caixa' ||
        (currentTab === 'matriculas' && currentSubSection.startsWith('fluxo-caixa'))
      )
    }

    if (item.id === 'regras-financeiras') {
      return (
        currentTab === 'matriculas' &&
        (currentSubSection === 'regras-financeiras' || currentSubSection === 'configuracoes')
      )
    }

    if (item.id === 'pedagogico') {
      return (
        currentTab === 'pedagogico' ||
        (currentTab === 'matriculas' && currentSubSection.startsWith('pedagogico'))
      )
    }

    if (item.id === 'turmas') {
      return (
        currentTab === 'turmas' ||
        (currentTab === 'matriculas' && currentSubSection.startsWith('horarios-'))
      )
    }

    if (item.id === 'painel-professor') return currentTab === 'painel'
    if (item.id === 'chat-turma') return currentTab === 'chat'
    if (item.id === 'funil') return currentTab === 'funil'
    if (item.id === 'onboarding') return currentTab === 'onboarding'

    return currentTab === item.id
  }

  const handleItemClick = (item: GestaoNavItem) => {
    setMobileMenuOpen(false)
    if (item.isDirectLink) {
      navigate(item.isDirectLink)
      return
    }

    if (item.category === 'matriculas') {
      onSelectTab('matriculas', item.id)
      return
    }

    if (item.id === 'dashboard') {
      onSelectTab('matriculas', 'dashboard')
      return
    }

    if (item.id === 'contratos') {
      onSelectTab('matriculas', 'contratos')
      return
    }

    if (item.id === 'financeiro') {
      onSelectTab('financeiro', 'financeiro-parcelas')
      return
    }

    if (item.id === 'fluxo-caixa') {
      onSelectTab('fluxo-caixa', 'fluxo-caixa')
      return
    }

    if (item.id === 'regras-financeiras') {
      onSelectTab('matriculas', 'regras-financeiras')
      return
    }

    if (item.id === 'painel-professor') {
      onSelectTab('painel')
      return
    }

    if (item.id === 'chat-turma') {
      onSelectTab('chat')
      return
    }

    onSelectTab(item.id)
  }

  return (
    <div className="space-y-4">
      {/* ============================================================== */}
      {/* HEADER EXECUTIVO COM IDENTIDADE ROXO→ROSA E BREADCRUMBS         */}
      {/* ============================================================== */}
      <div className="rounded-[28px] border border-violet-100/90 bg-gradient-to-r from-white via-white to-violet-50/40 p-4 sm:p-5 shadow-xs backdrop-blur-md dark:border-violet-900/50 dark:bg-card/90">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Logo, Título e Breadcrumb */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md">
              <GraduationCap className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 bg-violet-100/70 dark:bg-violet-950/60 px-2.5 py-0.5 rounded-full">
                  Portal de Gestão Integrada
                </span>
                <span className="text-[10px] text-muted-foreground font-semibold hidden sm:inline">
                  Conectinove EAD · v0.0.112
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground mt-0.5 truncate">
                Central de Operações & Gestão
              </h1>

              {/* Breadcrumb Interativo */}
              <nav className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground mt-0.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => onSelectTab('matriculas', 'dashboard')}
                  className="hover:text-violet-600 transition"
                >
                  Gestão
                </button>
                <span>›</span>
                {breadcrumbs && breadcrumbs.length > 0 ? (
                  breadcrumbs.map((bc, idx) => (
                    <React.Fragment key={idx}>
                      {idx > 0 && <span>›</span>}
                      {bc.onClick ? (
                        <button
                          type="button"
                          onClick={bc.onClick}
                          className={cn(
                            'transition hover:text-violet-600',
                            bc.active
                              ? 'text-foreground font-black'
                              : 'text-muted-foreground font-semibold',
                          )}
                        >
                          {bc.label}
                        </button>
                      ) : (
                        <span
                          className={cn(
                            bc.active
                              ? 'text-foreground font-black'
                              : 'text-muted-foreground font-semibold',
                          )}
                        >
                          {bc.label}
                        </span>
                      )}
                    </React.Fragment>
                  ))
                ) : (
                  <span className="text-foreground font-black">Visão Geral</span>
                )}
              </nav>
            </div>
          </div>

          {/* Ações Rápidas de Topo: Busca Global + Atalhos */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Botão de Busca Global */}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setGlobalSearchOpen(true)
                setTimeout(() => searchInputRef.current?.focus(), 80)
              }}
              className="h-10 rounded-2xl border-violet-200 bg-white/80 dark:bg-card px-3.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:border-violet-400 gap-2 shadow-2xs"
            >
              <Search className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span className="hidden sm:inline">
                Busca unificada (alunos, contratos, turmas)...
              </span>
              <span className="sm:hidden">Buscar...</span>
              <kbd className="hidden md:inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-mono font-bold text-muted-foreground">
                ⌘K
              </kbd>
            </Button>

            {/* Botão Nova Matrícula Rápida */}
            <Button
              type="button"
              onClick={() => {
                if (onQuickAction) onQuickAction('nova-matricula')
                else onSelectTab('matriculas', 'nova-matricula')
              }}
              className="h-10 rounded-2xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white hover:opacity-95 font-black text-xs gap-1.5 shadow-xs px-4"
            >
              <UserPlus className="h-4 w-4" />
              <span>Nova Matrícula</span>
            </Button>

            {/* Toggle Mobile do Menu */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="h-10 w-10 rounded-2xl border-violet-200 lg:hidden text-violet-700"
              title="Abrir menu da Gestão"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* BARRA DE CATEGORIAS EM ABAS / PÍLULAS                          */}
        {/* ============================================================== */}
        <div className="mt-4 pt-3 border-t border-violet-100/70 dark:border-violet-900/40 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0">
            {groupedNav.map((cat) => {
              const Icon = cat.icon
              // Identificar se a aba ativa pertence a esta categoria
              const hasActiveChild = cat.items.some((item) => isItemActive(item))

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    const firstItem = cat.items[0]
                    if (firstItem) handleItemClick(firstItem)
                  }}
                  className={cn(
                    'flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-black transition-all shrink-0',
                    hasActiveChild
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                      : 'bg-white/60 dark:bg-card/60 text-muted-foreground hover:text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/30 border border-violet-100/60 dark:border-violet-900/30',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.title}</span>
                </button>
              )
            })}
          </div>

          {/* Badges de Alerta Operacional no Topo */}
          <div className="hidden xl:flex items-center gap-2 shrink-0">
            {badges.matriculasPendentes > 0 && (
              <span
                onClick={() => onSelectTab('matriculas', 'matriculas-pendentes')}
                className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                title="Matrículas aguardando pagamento ou documentação"
              >
                <Clock className="h-3 w-3" />
                {badges.matriculasPendentes} pendentes
              </span>
            )}
            {badges.contratosPendentes > 0 && (
              <span
                onClick={() => onSelectTab('matriculas', 'contratos')}
                className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                title="Contratos aguardando assinatura"
              >
                <FileCheck className="h-3 w-3" />
                {badges.contratosPendentes} contratos
              </span>
            )}
            {badges.inadimplentes > 0 && (
              <span
                onClick={() => onSelectTab('financeiro')}
                className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                title="Parcelas com vencimento ultrapassado"
              >
                <AlertTriangle className="h-3 w-3" />
                {badges.inadimplentes} vencidas
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* MODAL DE BUSCA GLOBAL UNIFICADA (Cmd+K / Ctrl+K)                */}
      {/* ============================================================== */}
      {globalSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-20 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-2xl rounded-3xl border border-violet-100 bg-white p-4 shadow-2xl dark:border-violet-900 dark:bg-card">
            {/* Campo de Busca */}
            <div className="relative flex items-center border-b border-violet-100 dark:border-violet-900 pb-3">
              <Search className="h-5 w-5 text-violet-600 shrink-0 ml-1" />
              <Input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar aluno, CPF, email, contrato, turma ou ferramenta..."
                className="border-0 bg-transparent text-sm sm:text-base font-bold shadow-none focus-visible:ring-0 pl-3 pr-8"
              />
              <button
                type="button"
                onClick={() => setGlobalSearchOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Resultados */}
            <div className="mt-3 max-h-96 overflow-y-auto space-y-2 pr-1">
              {isSearching && (
                <div className="py-6 text-center text-xs font-bold text-muted-foreground animate-pulse">
                  Buscando nos cadastros de matrículas, contratos e turmas...
                </div>
              )}

              {!isSearching && searchQuery.trim().length >= 2 && searchResults.length === 0 && (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Nenhum registro encontrado para{' '}
                  <strong className="text-foreground">"{searchQuery}"</strong>.
                </div>
              )}

              {!isSearching && searchResults.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground px-2 py-1">
                    Resultados Encontrados ({searchResults.length})
                  </div>
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => handleSelectSearchResult(res)}
                      className="w-full text-left p-3 rounded-2xl hover:bg-violet-50 dark:hover:bg-violet-950/40 transition flex items-start justify-between gap-3 group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-foreground group-hover:text-violet-600 transition">
                            {res.title}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300">
                            {res.category}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {res.subtitle}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 group-hover:translate-x-0.5 transition shrink-0 mt-1" />
                    </button>
                  ))}
                </div>
              )}

              {/* Dicas de Atalho quando vazio */}
              {!searchQuery && (
                <div className="py-4 px-2 space-y-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground block">
                    Atalhos Rápidos da Gestão
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGlobalSearchOpen(false)
                        onSelectTab('matriculas', 'nova-matricula')
                      }}
                      className="p-2.5 rounded-xl border border-violet-100 dark:border-violet-900 bg-violet-50/40 hover:bg-violet-100/60 transition text-left text-xs font-bold"
                    >
                      🎓 Abrir Wizard de Matrícula
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGlobalSearchOpen(false)
                        onSelectTab('matriculas', 'contratos')
                      }}
                      className="p-2.5 rounded-xl border border-violet-100 dark:border-violet-900 bg-violet-50/40 hover:bg-violet-100/60 transition text-left text-xs font-bold"
                    >
                      📋 Painel de Contratos
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGlobalSearchOpen(false)
                        onSelectTab('financeiro')
                      }}
                      className="p-2.5 rounded-xl border border-violet-100 dark:border-violet-900 bg-violet-50/40 hover:bg-violet-100/60 transition text-left text-xs font-bold"
                    >
                      💰 Carnê de Boletos & Asaas
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGlobalSearchOpen(false)
                        onSelectTab('fluxo-caixa')
                      }}
                      className="p-2.5 rounded-xl border border-violet-100 dark:border-violet-900 bg-violet-50/40 hover:bg-violet-100/60 transition text-left text-xs font-bold"
                    >
                      📈 Fluxo de Caixa Integrado
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* DRAWER / MENU MOBILE COMPLETO                                   */}
      {/* ============================================================== */}
      {mobileMenuOpen && (
        <div className="lg:hidden rounded-3xl border border-violet-100 bg-white p-4 shadow-lg dark:border-violet-900 dark:bg-card space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <span className="text-xs font-black uppercase text-foreground">Menu da Gestão</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMobileMenuOpen(false)}
            >
              Fechar
            </Button>
          </div>

          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {groupedNav.map((cat) => (
              <div key={cat.id} className="space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 block">
                  {cat.title}
                </span>
                <div className="space-y-1">
                  {cat.items.map((item) => {
                    const active = isItemActive(item)
                    const Icon = item.icon
                    const badgeVal = item.badgeKey ? badges[item.badgeKey] : 0

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleItemClick(item)}
                        className={cn(
                          'flex w-full items-center justify-between p-2.5 rounded-2xl text-xs font-bold transition text-left',
                          active
                            ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                            : 'hover:bg-violet-50 dark:hover:bg-violet-950/40 text-foreground',
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </div>
                        {badgeVal > 0 && (
                          <span
                            className={cn(
                              'text-[10px] font-black px-2 py-0.5 rounded-full',
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
                            )}
                          >
                            {badgeVal}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
