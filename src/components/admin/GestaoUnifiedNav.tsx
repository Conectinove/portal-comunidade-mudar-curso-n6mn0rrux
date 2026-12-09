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
  Globe,
  X,
  ExternalLink,
  Menu,
  CheckCircle2,
  AlertTriangle,
  Rocket,
  Store,
  RefreshCw,
  Palette,
  LayoutTemplate,
  HeartHandshake,
  Award,
  Gift,
  Target,
  Mail,
  Activity,
  Plug,
  Smartphone,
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
  badgeColor?: 'violet' | 'amber' | 'rose' | 'emerald' | 'blue'
  description?: string
  isDirectLink?: string
}

export interface GestaoCategoryDef {
  id: GestaoSectionCategory
  title: string
  icon: React.ComponentType<{ className?: string }>
}

export const GESTAO_CATEGORIES: GestaoCategoryDef[] = [
  { id: 'visao-geral', title: 'Portal de Vendas & CRM', icon: Store },
  { id: 'crescimento', title: 'Crescimento & Marketing', icon: TrendingUp },
  { id: 'matriculas', title: 'Alunos & Matrículas', icon: GraduationCap },
  { id: 'contratos-financeiro', title: 'Financeiro & Contratos', icon: DollarSign },
  { id: 'sala-admin', title: 'Cursos, Turmas & Pedagógico', icon: BookOpen },
  { id: 'comunidade-admin', title: 'Comunidade & Moderação', icon: Users },
  { id: 'configuracoes', title: 'Configurações & Integrações', icon: Settings },
]

export const GESTAO_NAV_ITEMS: GestaoNavItem[] = [
  // Portal de Vendas & Visão Geral (incluindo: Promoção, Trial, Checkout, Venda de Cursos, Catálogo, Lançamento, Curso Web Design, Subscribe, Empreste Lucros)
  {
    id: 'portal-vendas',
    label: 'Portal de Vendas & CRM',
    category: 'visao-geral',
    icon: Store,
    badgeColor: 'violet',
    description: 'Portal de Vendas completo: KPIs, 17 módulos comerciais e ações rápidas',
  },
  {
    id: 'consultor-crm',
    label: 'CRM & Pipeline Comercial',
    category: 'visao-geral',
    icon: Target,
    isDirectLink: '/comunidade/admin?tab=crm',
    badgeColor: 'emerald',
    description: 'Pipeline de leads, atendimento WhatsApp Donna, registro de contatos e conversão',
  },
  {
    id: 'painel-consultor',
    label: 'Painel do Consultor',
    category: 'visao-geral',
    icon: Briefcase,
    isDirectLink: '/consultor',
    badgeColor: 'violet',
    description: 'Metas individuais e comissões do vendedor',
  },
  {
    id: 'dashboard-conversao',
    label: 'Dashboard Conversão',
    category: 'visao-geral',
    icon: TrendingUp,
    description: 'Funil de Vendas de 4 estágios, taxas de conversão e ROI por Canal',
  },
  {
    id: 'roi-canal',
    label: 'ROI por Canal',
    category: 'visao-geral',
    icon: TrendingUp,
    description: 'Comparativo de retorno: Instagram, Google Ads, Orgânico e Indicações',
  },
  {
    id: 'nova-venda',
    label: 'Nova Venda',
    category: 'visao-geral',
    icon: LayoutDashboard,
    description: 'Registro rápido e seguro de nova venda de curso ou pacote',
  },
  {
    id: 'vendas-promocao',
    label: 'Promoção',
    category: 'visao-geral',
    icon: Sparkles,
    description: 'Campanhas promocionais temporárias e ofertas sazonais',
  },
  {
    id: 'vendas-trial',
    label: 'Trial',
    category: 'visao-geral',
    icon: Clock,
    description: 'Acessos experimentais gratuitos com conversão em matrícula',
  },
  {
    id: 'vendas-checkout',
    label: 'Checkout',
    category: 'visao-geral',
    icon: CreditCard,
    isDirectLink: '/matricula/serpro',
    description: 'Tela de pagamento transparente e carrinho de compras',
  },
  {
    id: 'venda-cursos',
    label: 'Venda de Cursos',
    category: 'visao-geral',
    icon: BookOpen,
    description: 'Fluxo comercial direto para cursos avulsos e trilhas',
  },
  {
    id: 'vendas-catalogo',
    label: 'Catálogo',
    category: 'visao-geral',
    icon: BookOpen,
    isDirectLink: '/catalogo',
    description: 'Vitrine pública de cursos da Comunidade MudarCurso',
  },
  {
    id: 'vendas-lancamento',
    label: 'Lançamento',
    category: 'visao-geral',
    icon: Rocket,
    description: 'Estratégia de abertura de novas turmas com contagem regressiva',
  },
  {
    id: 'curso-web-design',
    label: 'Curso Web Design',
    category: 'visao-geral',
    icon: Sparkles,
    description: 'Formação em Design e Criação de Sites Modernos',
  },
  {
    id: 'vendas-subscribe',
    label: 'Subscribe',
    category: 'visao-geral',
    icon: RefreshCw,
    description: 'Planos de assinatura mensal e acesso contínuo aos cursos',
  },
  {
    id: 'empreste-lucros',
    label: 'Empreste Lucros',
    category: 'visao-geral',
    icon: DollarSign,
    description: 'Modelo de parcerias com polos e divisão de receitas comerciais',
  },
  {
    id: 'dashboard',
    label: 'Dashboard Executivo',
    category: 'visao-geral',
    icon: LayoutDashboard,
    description: '11 KPIs executivos, evolução de matrículas e alertas operacionais',
  },
  {
    id: 'metricas-engajamento',
    label: 'Métricas de Engajamento',
    category: 'visao-geral',
    icon: TrendingUp,
    badgeColor: 'violet',
    description: 'DAU/WAU, interações sociais, conclusão de aulas e alunos em risco',
  },
  {
    id: 'metricas-uso',
    label: 'Métricas de Uso',
    category: 'visao-geral',
    icon: Activity,
    badgeColor: 'violet',
    description:
      'Consolidação real: usuários ativos, posts, chats, digitação, gráfico 30d e top 10',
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
    label: 'Funil de Matrículas',
    category: 'visao-geral',
    icon: TrendingUp,
    description: 'Funil de Vendas de 4 estágios, taxas de conversão e ROI por Canal',
  },
  {
    id: 'funil-conversao',
    label: 'Funil de Conversão',
    category: 'visao-geral',
    icon: TrendingUp,
    description: 'Jornada real do conteúdo ao pagamento: etapas, taxas e metas do mês',
  },
  {
    id: 'google-ads-tracker',
    label: 'Google Ads — Tracker',
    category: 'crescimento',
    icon: Target,
    badgeColor: 'violet',
    description: 'Campanhas, custo, cliques, impressões e conversões do Google Ads (Admin Master)',
  },
  {
    id: 'facebook-ads-tracker',
    label: 'Facebook Ads — Tracker',
    category: 'crescimento',
    icon: Target,
    badgeColor: 'violet',
    description:
      'Campanhas, custo, cliques, impressões e conversões do Facebook/Meta Ads (Admin Master)',
  },
  {
    id: 'relatorios-acesso',
    label: 'Acesso aos Relatórios',
    category: 'configuracoes',
    icon: ShieldCheck,
    badgeColor: 'violet',
    description: 'Define quais perfis acessam cada relatório da Gestão, por curso',
  },

  // Crescimento & Marketing (estrutura detalhada: Profissões, Vida boa além da CLT, Marketing & SEO, IA & Automação, IA Centro, API Docs, Admin Interno, Roles (Admin Master), Leads Analytics, Novo Relatório, UX Audit, Gerenciar Menus, Configurações Globais, Developer)
  {
    id: 'email-marketing',
    label: 'E-mail Marketing & Mailchimp',
    category: 'crescimento',
    icon: Mail,
    badgeColor: 'violet',
    description: 'Campanhas de e-mail, integração Mailchimp, audiências e sincronização de alunos',
  },
  {
    id: 'hub-comunicacao',
    label: 'Hub de Comunicação',
    category: 'crescimento',
    icon: MessageSquare,
    badgeColor: 'violet',
    description: 'Central unificada: Réguas de atendimento, Landing Pages, NPS e WhatsApp',
  },
  {
    id: 'regua-atendimento',
    label: 'Régua de Atendimento',
    category: 'crescimento',
    icon: Layers,
    badgeColor: 'violet',
    description: 'Fluxos automatizados multi-canal por segmento com gatilhos inteligentes',
  },
  {
    id: 'pesquisas-nps',
    label: 'Pesquisas NPS & CSAT',
    category: 'crescimento',
    icon: HeartHandshake,
    description: 'Nível de recomendação, feedbacks reais e score médio de satisfação',
  },
  {
    id: 'origem-cadastros',
    label: 'Cadastros por Origem',
    category: 'crescimento',
    icon: TrendingUp,
    description: 'Rastreamento de canais de aquisição, UTMs, referrer e conversões',
  },
  {
    id: 'profissoes',
    label: 'Profissões',
    category: 'crescimento',
    icon: Briefcase,
    isDirectLink: '/comunidade/carreiras',
    description: 'Mapeamento de 48+ profissões do futuro e trilhas recomendadas',
  },
  {
    id: 'vida-boa-clt',
    label: 'Vida boa além da CLT',
    category: 'crescimento',
    icon: Sparkles,
    description: 'Páginas e narrativas de transição de carreira para trabalho remoto e renda extra',
  },
  {
    id: 'marketing-seo',
    label: 'Marketing & SEO',
    category: 'crescimento',
    icon: Rocket,
    isDirectLink: '/comunidade/admin?tab=marketing-seo',
    description:
      'Gestão completa: rastreamento, SEO, cupons, campanhas, UTMs, promoções e automações',
  },
  {
    id: 'ia-automacao',
    label: 'IA & Automação',
    category: 'crescimento',
    icon: Sparkles,
    description: 'Fluxos automáticos de follow-up e réguas de nutrição de leads',
  },
  {
    id: 'ia-centro',
    label: 'IA Centro (Donna)',
    category: 'crescimento',
    icon: Sparkles,
    isDirectLink: '/comunidade/assistente',
    description: 'Assistente Donna Simpática IA conectada ao catálogo e atendimento',
  },
  {
    id: 'api-docs',
    label: 'API Docs',
    category: 'crescimento',
    icon: Settings,
    description: 'Documentação dos endpoints REST, webhooks e integrações externas',
  },
  {
    id: 'central-comando',
    label: 'Central de Comando',
    category: 'crescimento',
    icon: Sparkles,
    isDirectLink: '/central',
    badgeColor: 'violet',
    description: 'Configurações globais da publicação: logotipo, botões, UTMs, acesso e retenção',
  },
  {
    id: 'admin-interno',
    label: 'Admin Interno',
    category: 'crescimento',
    icon: ShieldCheck,
    isDirectLink: '/comunidade/admin',
    description: 'Painel administrativo geral e configurações centrais da plataforma',
  },
  {
    id: 'roles-admin-master',
    label: 'Roles (Admin Master)',
    category: 'crescimento',
    icon: ShieldAlert,
    description: 'Gerenciamento hierárquico dos 6 níveis de acesso de usuários',
  },
  {
    id: 'popups-lead-capture',
    label: 'Popups & Captura de Leads',
    category: 'crescimento',
    icon: LayoutTemplate,
    description: 'Configuração da Faixa de Newsletter, Popup de Saída, rotas e lista de leads',
  },
  {
    id: 'leads-analytics',
    label: 'Leads Analytics',
    category: 'crescimento',
    icon: TrendingUp,
    description: 'Análise aprofundada de visitantes, cliques e taxas de retenção',
  },
  {
    id: 'novo-relatorio',
    label: 'Novo Relatório',
    category: 'crescimento',
    icon: FileText,
    description: 'Geração customizada de relatórios gerenciais e acadêmicos',
  },
  {
    id: 'ux-audit',
    label: 'UX Audit',
    category: 'crescimento',
    icon: Sparkles,
    description: 'Auditoria de usabilidade, contraste e navegação da plataforma',
  },
  {
    id: 'gerenciar-menus',
    label: 'Gerenciar Menus',
    category: 'crescimento',
    icon: Settings,
    description: 'Customização da ordem e visibilidade dos menus da comunidade',
  },
  {
    id: 'configuracoes-globais',
    label: 'Configurações Globais',
    category: 'crescimento',
    icon: Settings,
    isDirectLink: '/comunidade/configuracoes',
    description: 'Parâmetros institucionais, logos, cores de tema e provedores',
  },
  {
    id: 'developer',
    label: 'Developer',
    category: 'crescimento',
    icon: Rocket,
    description: 'Console de desenvolvedor, monitoramento de logs e schema do banco',
  },

  // Cursos e Produtos / Sala Admin (estrutura pedida pelo usuário: Pacote MUDAR com importador)
  {
    id: 'importar-cursos',
    label: 'Importar Cursos (Pacote MUDAR)',
    category: 'sala-admin',
    icon: Upload,
    badgeColor: 'violet',
    description: 'Importador genérico de cursos (.json / .csv) com prévia e idempotência',
  },
  {
    id: 'importar-alunos',
    label: 'Importar Alunos (CSV / Link / JSON)',
    category: 'matriculas',
    icon: Upload,
    badgeColor: 'violet',
    description: 'Importação em massa com validação de dados e persistência automática',
  },
  {
    id: 'jornada-aluno',
    label: 'Jornada do Aluno',
    category: 'matriculas',
    icon: Sparkles,
    description: 'Etapas de progressão, engajamento e conclusão de trilhas',
  },
  {
    id: 'boas-vindas',
    label: 'Boas-Vindas',
    category: 'matriculas',
    icon: Sparkles,
    description: 'Onboarding dos novos matriculados com mensagens personalizadas',
  },
  {
    id: 'leaderboard-global',
    label: 'Leaderboard Global',
    category: 'matriculas',
    icon: TrendingUp,
    description: 'Pontuação de XP, streak e engajamento dos estudantes',
  },
  {
    id: 'alertas-mobile',
    label: 'Alertas Mobile',
    category: 'matriculas',
    icon: MessageSquare,
    description: 'Notificações push e avisos de aulas ao vivo',
  },
  {
    id: 'ranking',
    label: 'Ranking',
    category: 'matriculas',
    icon: TrendingUp,
    isDirectLink: '/comunidade/ranking',
    description: 'Classificação geral dos alunos da comunidade',
  },
  {
    id: 'missoes',
    label: 'Missões',
    category: 'matriculas',
    icon: Sparkles,
    isDirectLink: '/comunidade/metas',
    description: 'Missões diárias e semanais de estudo',
  },
  {
    id: 'dashboard-aluno',
    label: 'Dashboard do Aluno',
    category: 'matriculas',
    icon: GraduationCap,
    isDirectLink: '/dashboard',
    description: 'Visão do aluno com aulas recentes e progresso de certificados',
  },
  {
    id: 'nova-matricula',
    label: 'Nova Matrícula (Wizard)',
    category: 'matriculas',
    icon: UserPlus,
    description: 'Cadastro em 6 etapas: dados, endereço, curso, pagamento e contrato',
  },
  {
    id: 'matriculas-todas',
    label: 'Matrículas Presenciais',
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

  // Financeiro (itens detalhados: Fluxo de Caixa, Contratos, Boletos, Recebimentos, Parcelas Vencidas, Inadimplência, Cancelamentos, Bolsistas, Regras Financeiras)
  {
    id: 'fluxo-caixa',
    label: 'Fluxo de Caixa',
    category: 'contratos-financeiro',
    icon: Briefcase,
    description: 'Entradas recebidas, projeção de receitas e conciliação bancária',
  },
  {
    id: 'contratos',
    label: 'Contratos',
    category: 'contratos-financeiro',
    icon: FileCheck,
    badgeKey: 'contratosPendentes',
    badgeColor: 'amber',
    description: 'Modelos oficiais Conectinove, hash digital, disparo WhatsApp/E-mail',
  },
  {
    id: 'boletos',
    label: 'Boletos & Carnês',
    category: 'contratos-financeiro',
    icon: CreditCard,
    description: 'Emissão e gestão de carnês bancários integrados ao Asaas',
  },
  {
    id: 'recebimentos',
    label: 'Recebimentos',
    category: 'contratos-financeiro',
    icon: DollarSign,
    description: 'Histórico de transações quitadas via PIX, Cartão e Boleto',
  },
  {
    id: 'parcelas-vencidas',
    label: 'Parcelas Vencidas',
    category: 'contratos-financeiro',
    icon: Clock,
    badgeKey: 'inadimplentes',
    badgeColor: 'rose',
    description: 'Mensalidades em atraso com régua de cobrança automática',
  },
  {
    id: 'inadimplencia',
    label: 'Inadimplência',
    category: 'contratos-financeiro',
    icon: ShieldAlert,
    description: 'Indicadores de perdas e recuperação de crédito de alunos',
  },
  {
    id: 'cancelamentos',
    label: 'Cancelamentos',
    category: 'contratos-financeiro',
    icon: X,
    description: 'Solicitações de cancelamento de matrícula e termos de rescisão',
  },
  {
    id: 'bolsistas',
    label: 'Bolsistas',
    category: 'contratos-financeiro',
    icon: Sparkles,
    description: 'Gestão de estudantes com desconto social ou gratuidade integral',
  },
  {
    id: 'financeiro',
    label: 'Módulo Financeiro Completo',
    category: 'contratos-financeiro',
    icon: DollarSign,
    badgeKey: 'inadimplentes',
    badgeColor: 'rose',
    description: 'Carnê de boletos, cobranças Asaas, parcelas e recibos',
  },
  {
    id: 'regras-financeiras',
    label: 'Regras Financeiras',
    category: 'contratos-financeiro',
    icon: Sparkles,
    description: 'Políticas de parcelamento, juros, suspensão e descontos',
  },

  // Cursos e Produtos, Turmas & Pedagógico
  {
    id: 'cursos-produtos',
    label: 'Cursos e Produtos',
    category: 'sala-admin',
    icon: BookOpen,
    isDirectLink: '/catalogo',
    description: 'Catálogo de formações, e-books, bundles e cursos livres',
  },
  {
    id: 'turmas',
    label: 'Turmas & Grade Curricular',
    category: 'sala-admin',
    icon: BookOpen,
    badgeKey: 'totalTurmas',
    badgeColor: 'violet',
    description: 'Cronograma semanal, horários por dia e alocação de turmas',
  },
  {
    id: 'pedagogico',
    label: 'Pedagógico Integrado',
    category: 'sala-admin',
    icon: GraduationCap,
    description: 'Progresso, presença, evasão e avisos aos responsáveis',
  },
  {
    id: 'relatorio-submissoes',
    label: 'Relatório de Submissões',
    category: 'sala-admin',
    icon: FileCheck,
    description: 'Taxa de entrega por aula/turma, tempo médio e histórico semanal',
  },
  {
    id: 'instructor-panel',
    label: 'Painel do Instrutor',
    category: 'sala-admin',
    icon: Sparkles,
    isDirectLink: '/instructor',
    description: 'Dashboard exclusivo: turmas atribuídas, alunos, entregas e atalhos rápidos',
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
    id: 'materiais',
    label: 'Materiais de Apoio',
    category: 'sala-admin',
    icon: FileText,
    description: 'Biblioteca e repositório de apostilas, exercícios e arquivos de apoio',
  },
  {
    id: 'magic-author',
    label: 'MagicAuthor (Criador de Aulas)',
    category: 'sala-admin',
    icon: Sparkles,
    description: 'Criador interativo de aulas com blocos, mídias e inteligência artificial',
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
    id: 'comunidade-desafios',
    label: 'Desafios & Metas (XP)',
    category: 'comunidade-admin',
    icon: Award,
    description: 'Metas gamificadas, streak, digitação, XP e participantes',
  },
  {
    id: 'comunidade-premios',
    label: 'Prêmios & Resgates (XP)',
    category: 'comunidade-admin',
    icon: Gift,
    description: 'Catálogo de prêmios por XP, pedidos de resgate, entregas e estornos',
  },
  {
    id: 'comunidade-simulados',
    label: 'Simulados & Quizzes',
    category: 'comunidade-admin',
    icon: Layers,
    isDirectLink: '/comunidade/admin?tab=quizzes',
    description: 'Banco de questões, simulados e taxas de acerto',
  },

  // Configurações & Integrações
  {
    id: 'home-page-manager',
    label: 'Home Page Oficial',
    category: 'crescimento',
    icon: LayoutTemplate,
    isDirectLink: '/comunidade/admin?tab=home-page',
    description: 'Gerenciador das 28 seções da Home, variantes, SEO e templates nativos',
  },
  {
    id: 'landing-pages',
    label: 'Páginas que Vendem',
    category: 'crescimento',
    icon: Rocket,
    isDirectLink: '/comunidade/admin?tab=landing-pages',
    description: 'Construtor avançado de landing pages com SEO IA, preview e régua de follow-up',
  },
  {
    id: 'marketing-ai-tools',
    label: 'Ferramentas de Marketing IA',
    category: 'crescimento',
    icon: Sparkles,
    isDirectLink: '/comunidade/admin?tab=landing-pages',
    description:
      'Relatório IA, Testes A/B, Otimizador de Budget, Gerador de Campanhas e Automação de Redes',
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
    id: 'campanhas',
    label: 'Dashboard de Campanhas',
    category: 'configuracoes',
    icon: Target,
    badgeColor: 'violet',
    description: 'Visitas, leads, conversão e cliques WhatsApp por plataforma de anúncios (UTM)',
  },
  {
    id: 'central-integracoes',
    label: 'Central de Integrações',
    category: 'configuracoes',
    icon: Globe,
    badgeColor: 'blue',
    description: 'Ativação e credenciais de CRM Webhook, Suri WhatsApp, Anúncios e Admin Master',
  },
  {
    id: 'integracoes',
    label: 'Integrações (Diagnóstico)',
    category: 'configuracoes',
    icon: Plug,
    badgeColor: 'emerald',
    description: 'Status real por integração: Asaas, Suri, CRM, Plataformas de Anúncios e Drive',
  },
  {
    id: 'busca-metricas',
    label: 'Métricas de Busca',
    category: 'configuracoes',
    icon: Search,
    badgeColor: 'violet',
    description: 'Uso real da busca do Segundo Cérebro: termos, fontes e buscas salvas',
  },
  {
    id: 'notificacoes-email',
    label: 'Notificações de E-mail',
    category: 'configuracoes',
    icon: Mail,
    badgeColor: 'violet',
    description: 'Toggles por tipo de evento (metas e portal), status do serviço e logs reais',
  },
  {
    id: 'suri-whatsapp',
    label: 'Suri AI — WhatsApp',
    category: 'configuracoes',
    icon: MessageSquare,
    isDirectLink: '/comunidade/configuracoes#suri-whatsapp',
    description: 'Gateway Cloud API Suri AI (cb11960664), Token, Webhook e Disparos',
  },
  {
    id: 'configuracoes-sistema',
    label: 'Configurações do Portal',
    category: 'configuracoes',
    icon: Settings,
    isDirectLink: '/comunidade/configuracoes',
    description: 'Integrações Asaas, PocketBase, E-mails e parâmetros globais',
  },
  {
    id: 'goodbarber',
    label: 'GoodBarber',
    category: 'configuracoes',
    icon: Smartphone,
    badgeColor: 'blue',
    description: 'App mobile GoodBarber: token, prospects, grupos, push e estatísticas',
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
  onOpenEdicaoAvancada?: () => void
}

export function GestaoUnifiedNav({
  currentTab,
  currentSubSection,
  onSelectTab,
  breadcrumbs,
  onQuickAction,
  onOpenEdicaoAvancada,
}: GestaoUnifiedNavProps) {
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [expandedCategory, setExpandedCategory] = useState<GestaoSectionCategory | null>(null)
  const [mobileExpandedCategories, setMobileExpandedCategories] = useState<GestaoSectionCategory[]>(
    [],
  )
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GestaoGlobalSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const categoryBarRef = useRef<HTMLDivElement>(null)
  const mobileMenuRef = useRef<HTMLDivElement>(null)

  // Fecha o painel de categoria com clique/toque fora ou Escape (mobile + acessibilidade)
  useEffect(() => {
    if (!expandedCategory) return
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const node = e.target as Node
      if (categoryBarRef.current && !categoryBarRef.current.contains(node)) {
        setExpandedCategory(null)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedCategory(null)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [expandedCategory])

  // Drawer mobile: foco inicial no container + Escape fecha
  useEffect(() => {
    if (!mobileMenuOpen) return
    mobileMenuRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen])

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
    if (result.targetSection === 'cursos-produtos') {
      if (perms.isAdminMaster) {
        onSelectTab('pedagogico', 'cursos-produtos')
        return
      }
      navigate('/catalogo')
      return
    }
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
        [
          'instructor-panel',
          'turmas',
          'painel-professor',
          'chat-turma',
          'pedagogico',
          'comunidade-simulados',
          'materiais',
          'magic-author',
        ].includes(item.id),
      )
    }
    if (perms.isVendedor) {
      return GESTAO_NAV_ITEMS.filter(
        (item) =>
          [
            'funil',
            'funil-conversao',
            'origem-cadastros',
            'nova-matricula',
            'matriculas-todas',
            'matriculas-pendentes',
            'matriculas-ativas',
            'contratos',
            'central-integracoes',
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

  // Categoria que contém o item ativo (para auto-expandir desktop e mobile)
  const activeCategoryId = useMemo<GestaoSectionCategory | null>(() => {
    const activeItem = filteredNavItems.find((item) => isItemActive(item))
    return activeItem ? activeItem.category : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredNavItems, currentTab, currentSubSection])

  // Auto-expandir a seção ativa no desktop e no mobile
  useEffect(() => {
    if (activeCategoryId) {
      setExpandedCategory((prev) => prev ?? activeCategoryId)
      setMobileExpandedCategories((prev) =>
        prev.includes(activeCategoryId) ? prev : [...prev, activeCategoryId],
      )
    }
  }, [activeCategoryId])

  const toggleMobileCategory = (catId: GestaoSectionCategory) => {
    setMobileExpandedCategories((prev) =>
      prev.includes(catId) ? prev.filter((c) => c !== catId) : [...prev, catId],
    )
  }

  // Verificar se um item está ativo (declaration hoisted: é usada pelo useMemo
  // de activeCategoryId acima, que roda antes de uma const arrow ser inicializada)
  function isItemActive(item: GestaoNavItem) {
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

    if (item.id === 'cursos-produtos') {
      if (perms.isAdminMaster) {
        return (
          (currentTab === 'pedagogico' && currentSubSection === 'cursos-produtos') ||
          currentTab === 'cursos-produtos'
        )
      }
      return false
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
    if (item.id === 'funil-conversao') return currentTab === 'funil-conversao'
    if (item.id === 'onboarding') return currentTab === 'onboarding'
    if (item.id === 'comunidade-desafios') return currentTab === 'desafios'
    if (item.id === 'comunidade-premios') return currentTab === 'premios'
    if (item.id === 'metricas-engajamento') return currentTab === 'metricas-engajamento'

    return currentTab === item.id
  }

  const handleItemClick = (item: GestaoNavItem) => {
    setMobileMenuOpen(false)
    if (item.id === 'cursos-produtos') {
      if (perms.isAdminMaster) {
        onSelectTab('pedagogico', 'cursos-produtos')
        return
      }
      navigate('/catalogo')
      return
    }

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

    // Itens informativos/estruturais do menu que não têm aba própria:
    // caem em telas reais existentes em vez de rebater para portal-vendas
    const orphanFallbacks: Record<string, { tab: string; section?: string }> = {
      'vendas-promocao': { tab: 'campanhas' },
      'vendas-trial': { tab: 'funil', section: 'etapas' },
      'venda-cursos': { tab: 'funil', section: 'conversao' },
      'vendas-lancamento': { tab: 'marketing-ai-tools' },
      'curso-web-design': { tab: 'importar-cursos' },
      'vendas-subscribe': { tab: 'funil', section: 'conversao' },
      'empreste-lucros': { tab: 'funil', section: 'conversao' },
      dashboard: { tab: 'matriculas', section: 'dashboard' },
      'jornada-aluno': { tab: 'jornada-acompanhamento' },
      'boas-vindas': { tab: 'onboarding', section: 'boas-vindas' },
      'leaderboard-global': { tab: 'desafios' },
      'alertas-mobile': { tab: 'notificacoes' },
      boletos: { tab: 'financeiro', section: 'boletos' },
      recebimentos: { tab: 'financeiro', section: 'recebimentos' },
      'parcelas-vencidas': { tab: 'financeiro', section: 'parcelas-vencidas' },
      inadimplencia: { tab: 'financeiro', section: 'inadimplencia' },
      cancelamentos: { tab: 'financeiro', section: 'cancelamentos' },
      bolsistas: { tab: 'financeiro', section: 'bolsistas' },
      'ia-automacao': { tab: 'hub-comunicacao' },
      'api-docs': { tab: 'central-integracoes' },
      'leads-analytics': { tab: 'origem-cadastros' },
      'novo-relatorio': { tab: 'relatorios-acesso' },
      'ux-audit': { tab: 'metricas-uso' },
      'gerenciar-menus': { tab: 'portal-vendas', section: 'visao-geral' },
      developer: { tab: 'integracoes' },
    }
    const fallback = orphanFallbacks[item.id]
    if (fallback) {
      onSelectTab(fallback.tab, fallback.section)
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
                  Conectinove EAD · v0.0.201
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
                  className="hover:text-violet-600 transition inline-flex items-center min-h-[44px] py-2.5 -my-2.5 px-0.5"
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
                            'transition hover:text-violet-600 inline-flex items-center min-h-[44px] py-2.5 -my-2.5 px-0.5',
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
              className="h-11 rounded-2xl border-violet-200 bg-white/80 dark:bg-card px-3.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:border-violet-400 gap-2 shadow-2xs"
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
              className="h-11 rounded-2xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white hover:opacity-95 font-black text-xs gap-1.5 shadow-xs px-4"
            >
              <UserPlus className="h-4 w-4" />
              <span>Nova Matrícula</span>
            </Button>

            {/* Edição Avançada do Portal (visível para perfis administrativos; controle em canAccessAdvancedEdition) */}
            {onOpenEdicaoAvancada && (
              <Button
                type="button"
                variant="outline"
                onClick={onOpenEdicaoAvancada}
                className="h-11 rounded-2xl border-violet-200 bg-white/80 dark:bg-card px-3.5 text-xs font-black text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 hover:border-violet-400 gap-1.5 shadow-2xs"
                title="Abrir Edição Avançada do Portal (aparência, identidade, navegação, seções e integrações)"
              >
                <Palette className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <span className="hidden md:inline">Edição Avançada</span>
              </Button>
            )}

            {/* Toggle Mobile do Menu */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Fechar menu da Gestão' : 'Abrir menu da Gestão'}
              aria-expanded={mobileMenuOpen}
              className="h-11 w-11 rounded-2xl border-violet-200 lg:hidden text-violet-700"
              title="Abrir menu da Gestão"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* BARRA DE CATEGORIAS EM ABAS / PÍLULAS                          */}
        {/* Rolável horizontalmente com snap a partir de 640px; abaixo    */}
        {/* disso some — o menu hambúrguer cobre toda a navegação.       */}
        {/* ============================================================== */}
        <div
          ref={categoryBarRef}
          className="mt-4 pt-3 border-t border-violet-100/70 dark:border-violet-900/40 hidden sm:flex items-center gap-2 overflow-x-auto pb-1 snap-x snap-proximity motion-reduce:snap-none"
        >
          <div className="flex items-center gap-1.5 shrink-0 pr-1">
            {groupedNav.map((cat) => {
              const Icon = cat.icon
              // Identificar se a aba ativa pertence a esta categoria
              const hasActiveChild = cat.items.some((item) => isItemActive(item))
              const expanded = expandedCategory === cat.id

              return (
                <div key={cat.id} className="relative shrink-0 snap-start">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-haspopup="true"
                    onClick={() => {
                      if (hasActiveChild || expanded) {
                        // Colapsa (ou alterna) o painel da própria categoria
                        setExpandedCategory(expanded ? null : cat.id)
                        return
                      }
                      // Primeiro clique numa categoria inativa: abre o painel dela
                      setExpandedCategory(cat.id)
                    }}
                    className={cn(
                      'flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-black transition-all duration-150 ease-out shrink-0 min-h-[44px]',
                      hasActiveChild
                        ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                        : expanded
                          ? 'bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-800'
                          : 'bg-white/60 dark:bg-card/60 text-muted-foreground hover:text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/30 border border-violet-100/60 dark:border-violet-900/30',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{cat.title}</span>
                    <ChevronDown
                      className={cn(
                        'h-3 w-3 transition-transform duration-150',
                        expanded && 'rotate-180',
                      )}
                    />
                  </button>

                  {/* Painel expansível: itens da seção */}
                  {expanded && (
                    <div className="absolute left-0 top-full z-40 mt-2 w-72 rounded-2xl border border-violet-100 bg-white p-2 shadow-xl dark:border-violet-900 dark:bg-card animate-in fade-in slide-in-from-top-1 duration-150">
                      <div className="max-h-80 overflow-y-auto space-y-0.5 pr-0.5">
                        {cat.items.map((item) => {
                          const active = isItemActive(item)
                          const ItemIcon = item.icon
                          const badgeVal = item.badgeKey ? badges[item.badgeKey] : 0
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setExpandedCategory(null)
                                handleItemClick(item)
                              }}
                              className={cn(
                                'flex w-full items-center justify-between gap-2 p-2.5 rounded-xl text-left transition min-h-[44px]',
                                active
                                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                                  : 'hover:bg-violet-50 dark:hover:bg-violet-950/40',
                              )}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <ItemIcon
                                  className={cn(
                                    'h-4 w-4 shrink-0',
                                    active ? 'text-white' : 'text-violet-600 dark:text-violet-400',
                                  )}
                                />
                                <span className="min-w-0">
                                  <span
                                    className={cn(
                                      'block truncate text-xs font-black',
                                      active ? 'text-white' : 'text-foreground',
                                    )}
                                  >
                                    {item.label}
                                  </span>
                                  {item.description && (
                                    <span
                                      className={cn(
                                        'block truncate text-[10px] font-semibold',
                                        active ? 'text-white/80' : 'text-muted-foreground',
                                      )}
                                    >
                                      {item.description}
                                    </span>
                                  )}
                                </span>
                              </span>
                              {badgeVal > 0 && (
                                <span
                                  className={cn(
                                    'text-[10px] font-black px-2 py-0.5 rounded-full shrink-0',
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
                  )}
                </div>
              )
            })}
          </div>

          {/* Badges de Alerta Operacional no Topo */}
          <div className="hidden xl:flex items-center gap-2 shrink-0">
            {badges.matriculasPendentes > 0 && (
              <button
                type="button"
                onClick={() => onSelectTab('matriculas', 'matriculas-pendentes')}
                className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition duration-150 ease-out dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                title="Matrículas aguardando pagamento ou documentação"
              >
                <Clock className="h-3 w-3" />
                {badges.matriculasPendentes} pendentes
              </button>
            )}
            {badges.contratosPendentes > 0 && (
              <button
                type="button"
                onClick={() => onSelectTab('matriculas', 'contratos')}
                className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition duration-150 ease-out dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                title="Contratos aguardando assinatura"
              >
                <FileCheck className="h-3 w-3" />
                {badges.contratosPendentes} contratos
              </button>
            )}
            {badges.inadimplentes > 0 && (
              <button
                type="button"
                onClick={() => onSelectTab('financeiro')}
                className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition duration-150 ease-out dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                title="Parcelas com vencimento ultrapassado"
              >
                <AlertTriangle className="h-3 w-3" />
                {badges.inadimplentes} vencidas
              </button>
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
                    {onOpenEdicaoAvancada && (
                      <button
                        type="button"
                        onClick={() => {
                          setGlobalSearchOpen(false)
                          onOpenEdicaoAvancada()
                        }}
                        className="p-2.5 rounded-xl border border-violet-100 dark:border-violet-900 bg-violet-50/40 hover:bg-violet-100/60 transition text-left text-xs font-bold"
                      >
                        🎨 Edição Avançada do Portal
                      </button>
                    )}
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
        <div
          ref={mobileMenuRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação da Gestão"
          tabIndex={-1}
          className="lg:hidden rounded-3xl border border-violet-100 bg-white p-4 shadow-lg outline-none dark:border-violet-900 dark:bg-card space-y-4 animate-in fade-in slide-in-from-top-2 duration-150"
        >
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <span className="text-xs font-black uppercase text-foreground">Menu da Gestão</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] min-w-[44px] px-3"
            >
              Fechar
            </Button>
          </div>

          <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
            {groupedNav.map((cat) => {
              const expanded = mobileExpandedCategories.includes(cat.id)
              const hasActiveChild = cat.items.some((item) => isItemActive(item))
              return (
                <div key={cat.id} className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => toggleMobileCategory(cat.id)}
                    className={cn(
                      'flex w-full items-center justify-between p-2.5 rounded-2xl text-[10px] font-black uppercase tracking-wider transition min-h-[44px]',
                      hasActiveChild
                        ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                        : 'bg-violet-50/60 dark:bg-white/[0.03] text-violet-700 dark:text-violet-300',
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      {React.createElement(cat.icon, { className: 'h-3.5 w-3.5' })}
                      {cat.title}
                    </span>
                    <ChevronDown
                      className={cn('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')}
                    />
                  </button>
                  {expanded && (
                    <div className="space-y-1">
                      {cat.items.map((item) => {
                        const active = isItemActive(item)
                        const Icon = item.icon
                        const badgeVal = item.badgeKey ? badges[item.badgeKey] : 0

                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-current={active ? 'page' : undefined}
                            onClick={() => handleItemClick(item)}
                            className={cn(
                              'flex w-full items-center justify-between p-2.5 rounded-2xl text-xs font-bold transition duration-150 ease-out text-left min-h-[44px]',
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
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
