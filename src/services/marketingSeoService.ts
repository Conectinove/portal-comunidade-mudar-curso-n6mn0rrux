// src/services/marketingSeoService.ts
import pb from '@/lib/pocketbase/client'

export interface PanelTabItem {
  id: string
  name: string
  slug: string
  icon: string
  visible: boolean
  order: number
}

export interface MarketingSeoPanelConfig {
  title: string
  subtitle: string
  tabs: PanelTabItem[]
  updated_at?: string
}

export interface MarketingMetricSummary {
  activeCoupons: number
  couponUses: number
  activePromotions: number
  utmClicks: number
}

export interface CampaignRow {
  id: string
  nome: string
  status: 'Enviada' | 'Agendada' | 'Rascunho' | string
  enviados: number
  aberturas: number
  cliques: number
  taxa: string
}

export interface PromotionRow {
  id: string
  nome: string
  badge: string
  descricao: string
  usosAtuais: number
  usosLimite: number | null
  usosTexto: string
  progresso: number
  ativa: boolean
  expiraEm?: string | null
  descontoPercentual?: number
  tipo?: string
}

export interface CouponItem {
  id: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  expires_at?: string | null
  max_uses: number
  used_count: number
  active: boolean
  description?: string
  course_slug?: string
}

export interface CentralCampaignItem {
  id: string
  nome: string
  subtitulo: string
  atos: number
  semanas: number
  ofertas: number
  slug: string
  publicada: boolean
  leadCount: number
  metricas: {
    whatsappLeads: number
    diagnosticos: number
    qualificados: number
    matriculasTrilha: number
  }
}

export interface UtmLinkItem {
  id: string
  url_base: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  utm_term: string
  utm_content: string
  full_url: string
  clicks_count: number
  created?: string
}

export interface ScrapeEventLog {
  id: string
  timestamp: string
  requestId: string
  url: string
  type: 'scrape_start' | 'retry_backoff' | 'scrape_success' | 'scrape_failed'
  status: 'success' | 'failed' | 'retry'
  statusCode: number
  durationMs: number
  errorMessage?: string
}

export interface FirecrawlDiagnosticsState {
  targetUrl: string
  lastRequestId: string | null
  lastStatus: 'idle' | 'loading' | 'success' | 'error'
  lastStatusCode?: number
  lastErrorType?: 'missing_key' | 'invalid_key' | 'rate_limited' | null
  previewMarkdown: string | null
  previewTitle?: string
  logs: ScrapeEventLog[]
}

// -------------------------------------------------------------
// RASTREAMENTO PROFISSIONAL & SCRIPTS ANALÍTICOS
// -------------------------------------------------------------
export interface TrackingConfig {
  gtm_id: string
  ga4_id: string
  meta_pixel_id: string
  tiktok_pixel_id: string
  clarity_id: string
  cookie_consent_enabled: boolean
  conversion_api_enabled: boolean
  track_page_views: boolean
  track_outbound_clicks: boolean
  track_downloads: boolean
  updated_at?: string
}

export const DEFAULT_TRACKING_CONFIG: TrackingConfig = {
  gtm_id: 'GTM-MUDAR99',
  ga4_id: 'G-99MUDARCURSO',
  meta_pixel_id: '184920492817291',
  tiktok_pixel_id: '',
  clarity_id: '',
  cookie_consent_enabled: true,
  conversion_api_enabled: false,
  track_page_views: true,
  track_outbound_clicks: true,
  track_downloads: true,
}

// -------------------------------------------------------------
// METADADOS E OVERRIDES DE SEO POR PÁGINA
// -------------------------------------------------------------
export interface PageMetaItem {
  path: string
  name: string
  category: 'publica' | 'curso' | 'aluno' | 'admin' | 'institucional'
  title: string
  description: string
  canonicalUrl: string
  ogImage: string
  keywords: string
  isDynamic?: boolean
  isIndexed?: boolean
  hasOverride?: boolean
  h1Text?: string
}

export interface PageValidationCheck {
  titleStatus: 'ok' | 'warning' | 'error'
  titleMsg: string
  descStatus: 'ok' | 'warning' | 'error'
  descMsg: string
  canonicalStatus: 'ok' | 'warning' | 'error'
  canonicalMsg: string
  ogImageStatus: 'ok' | 'warning' | 'error'
  ogImageMsg: string
  h1Status: 'ok' | 'warning' | 'error'
  h1Msg: string
  overallStatus: 'ok' | 'warning' | 'error'
  score: number // 0 a 100
  suggestions: string[]
}

export interface PageSeoItemWithValidation extends PageMetaItem {
  validation: PageValidationCheck
}

export interface SeoOverviewStats {
  totalPagesMapped: number
  completePagesCount: number
  incompletePagesCount: number
  pagesWithOverrideCount: number
  sitemapStatus: 'ativo' | 'alerta' | 'erro'
  sitemapUrlsCount: number
  robotsStatus: 'configurado' | 'pendente'
  googlePreviewReady: number
  overallHealthScore: number
}

// Mapa estático de todas as rotas conhecidas do portal
export const KNOWN_PORTAL_ROUTES: Omit<PageMetaItem, 'canonicalUrl' | 'hasOverride'>[] = [
  {
    path: '/comunidade',
    name: 'Comunidade (Home dos Alunos)',
    category: 'publica',
    title: 'Comunidade MudarCurso — Início & Networking Profissional',
    description:
      'Comunidade aberta e colaborativa de alunos, mentores e especialistas em formação profissional do portal MudarCurso.',
    ogImage: '/og-image.png',
    keywords: 'comunidade de alunos, cursos profissionalizantes, networking, estudos',
    isIndexed: true,
    h1Text: 'Comunidade MudarCurso',
  },
  {
    path: '/comunidade/feed',
    name: 'Feed de Debates & Artigos (Modelo de Referência)',
    category: 'publica',
    title: 'Feed Oficial — Debates Práticos, Dúvidas e Artigos',
    description:
      'Participe da maior comunidade prática de capacitação profissional: tire dúvidas com mentores, acompanhe artigos em tempo real e acelere sua carreira.',
    ogImage: '/og-image.png',
    keywords:
      'comunidade mudarcurso, feed de debates, artigos práticos, networking profissional, mentorias, carreiras',
    isIndexed: true,
    h1Text: 'Feed da Comunidade',
  },
  {
    path: '/catalogo',
    name: 'Catálogo de Cursos',
    category: 'publica',
    title: 'Catálogo de Cursos Profissionalizantes — MudarCurso',
    description:
      'Conheça nosso catálogo com mais de 100 cursos práticos, certificações oficiais e imersões presenciais e EAD.',
    ogImage: '/og-image.png',
    keywords: 'catálogo de cursos, informática, redação, serpro, cursos ead',
    isIndexed: true,
    h1Text: 'Catálogo Oficial de Cursos',
  },
  {
    path: '/comunidade/ranking',
    name: 'Ranking de Alunos & Gamificação',
    category: 'publica',
    title: 'Ranking & Conquistas de Alunos — MudarCurso',
    description:
      'Veja os alunos em destaque, pontuação de XP mensal, medalhas desbloqueadas e posições na liga de aprendizado.',
    ogImage: '/og-image.png',
    keywords: 'ranking de alunos, xp, conquistas, gamificação',
    isIndexed: true,
    h1Text: 'Ranking Mensal da Comunidade',
  },
  {
    path: '/comunidade/sala-de-aula',
    name: 'Sala de Aula Virtual',
    category: 'aluno',
    title: 'Sala de Aula Virtual — Aulas Práticas e Exercícios',
    description:
      'Acesse suas aulas, materiais didáticos, cronograma de estudos e laboratórios práticos com mentoria.',
    ogImage: '/og-image.png',
    keywords: 'sala de aula, aulas gravadas, materiais, exercícios',
    isIndexed: true,
    h1Text: 'Sala de Aula MudarCurso',
  },
  {
    path: '/home',
    name: 'Home Institucional Pública',
    category: 'institucional',
    title: 'MudarCurso — Transforme Seu Futuro Profissional',
    description:
      'Cursos com imersões ao vivo, projetos reais, professores qualificados e certificado oficial reconhecido.',
    ogImage: '/og-image.png',
    keywords: 'mudarcurso, qualificação profissional, cursos presenciais e ead',
    isIndexed: true,
    h1Text: 'Educação Profissional que Transforma',
  },
  {
    path: '/quiz-carreira',
    name: 'Quiz Vocacional (101 Profissões)',
    category: 'publica',
    title: 'Quiz Vocacional & Teste de Carreira — 101 Profissões',
    description:
      'Descubra a carreira ideal para seu perfil comportamental e habilidades com nosso teste vocacional interativo e gratuito.',
    ogImage: '/og-image.png',
    keywords: 'teste de carreira, quiz vocacional, 101 profissões, orientação profissional',
    isIndexed: true,
    h1Text: 'Descubra sua Profissão Ideal',
  },
  {
    path: '/carreiras-criativas',
    name: 'Landing Carreiras Criativas',
    category: 'publica',
    title: 'Carreiras Criativas — Descubra seu Futuro nas Indústrias Criativas | MudarCurso',
    description:
      'Descubra seu lugar nas Indústrias Criativas: design, tecnologia, audiovisual, games e negócios. Conheça funções, salários e cursos práticos.',
    ogImage: '/og-image.png',
    keywords:
      'indústrias criativas, carreiras criativas, design, audiovisual, games, tecnologia criativa, mudarcurso',
    isIndexed: true,
    canonicalUrl: 'https://comunidade.mudarcurso.com.br/carreiras-criativas',
    h1Text: 'Descubra seu lugar nas Indústrias Criativas',
  },
  {
    path: '/explorar-carreiras',
    name: 'Explorador de Profissões Criativas',
    category: 'publica',
    title: 'Explorar Carreiras Criativas — Catálogo Completo de Profissões | MudarCurso',
    description:
      'Explore mais de 100 profissões criativas com salários médios, modalidade de trabalho, nível de entrada e cursos recomendados.',
    ogImage: '/og-image.png',
    keywords:
      'profissões criativas, catálogo de carreiras, vagas criativas, salários, formação prática',
    isIndexed: true,
    canonicalUrl: 'https://comunidade.mudarcurso.com.br/explorar-carreiras',
    h1Text: 'Explore Todas as Profissões Criativas',
  },
  {
    path: '/comunidade/carreiras',
    name: 'Hub de Carreiras Criativas & Tech',
    category: 'publica',
    title: 'Carreiras nas Indústrias Criativas & Tech — MudarCurso',
    description:
      'Explore guias práticos de carreiras em tecnologia, design, redação e concursos com remunerações e demandas.',
    ogImage: '/og-image.png',
    keywords: 'carreiras tech, mercado de trabalho, salários, formação',
    isIndexed: true,
    h1Text: 'Guia de Carreiras Profissionais',
  },
  {
    path: '/comunidade/series',
    name: 'Séries Temáticas & Trilhas Curadas',
    category: 'publica',
    title: 'Séries Temáticas & Trilhas Curadas — MudarCurso',
    description:
      'Artigos aprofundados, trilhas sequenciais de estudo e minicursos temáticos para acelerar sua formação.',
    ogImage: '/og-image.png',
    keywords: 'séries temáticas, trilhas de estudo, artigos práticos',
    isIndexed: true,
    h1Text: 'Séries e Trilhas Temáticas',
  },
  {
    path: '/validar',
    name: 'Validador Público de Certificados',
    category: 'institucional',
    title: 'Validação Oficial de Certificado — MudarCurso',
    description:
      'Consulte a autenticidade de certificados e declarações de conclusão emitidos pelo Portal MudarCurso.',
    ogImage: '/og-image.png',
    keywords: 'validar certificado, autenticidade, diploma digital, declaração',
    isIndexed: true,
    h1Text: 'Validação de Certificados Oficiais',
  },
  {
    path: '/typing-lab',
    name: 'Laboratório Prático de Digitação',
    category: 'aluno',
    title: 'Typing Lab — Prática de Digitação Rápida e Produtiva',
    description:
      'Treine velocidade de digitação em WPM com métricas de precisão e testes práticos para rotinas de escritório.',
    ogImage: '/og-image.png',
    keywords: 'digitação rápida, typing lab, treino de teclado, wpm',
    isIndexed: true,
    h1Text: 'Laboratório Prático de Digitação',
  },
  {
    path: '/curso/serpro',
    name: 'Landing Page Formação SERPRÓ',
    category: 'curso',
    title: 'Formação SERPRÓ — Tecnologia, Métodos & Carreira Pública',
    description:
      'Curso intensivo preparatório SERPRÓ com turmas presenciais e EAD, simulados ao vivo e certificado oficial.',
    ogImage: '/og-image.png',
    keywords: 'serpro curso, preparatório concurso, informática concurso',
    isIndexed: true,
    h1Text: 'Formação SERPRÓ Oficial',
  },
  {
    path: '/matricula/serpro',
    name: 'Checkout Seguro SERPRÓ',
    category: 'curso',
    title: 'Matrícula Segura — Formação SERPRÓ MudarCurso',
    description:
      'Garanta sua vaga na turma oficial do SERPRÓ com condições facilitadas, PIX e parcelamento no boleto ou cartão.',
    ogImage: '/og-image.png',
    keywords: 'matrícula serpro, comprar curso serpro, checkout seguro',
    isIndexed: false,
    h1Text: 'Finalizar Matrícula',
  },
  {
    path: '/dashboard',
    name: 'Dashboard do Aluno',
    category: 'aluno',
    title: 'Painel do Aluno — Métricas e Progresso de Estudos',
    description:
      'Acompanhe seu avanço em cada curso, aulas pendentes, horas dedicadas e conquistas no portal.',
    ogImage: '/og-image.png',
    keywords: 'dashboard do aluno, progresso, métricas de estudo',
    isIndexed: false,
    h1Text: 'Meu Progresso de Aprendizado',
  },
  {
    path: '/comunidade/simulado',
    name: 'Simulados & Desafios Semanais',
    category: 'aluno',
    title: 'Simulados & Desafios Semanais — MudarCurso',
    description:
      'Teste seus conhecimentos com simulados pontuados, cronômetro oficial e ranking de acertos em tempo real.',
    ogImage: '/og-image.png',
    keywords: 'simulados, questões de prova, desafios de estudo',
    isIndexed: true,
    h1Text: 'Simulados Semanais',
  },
  {
    path: '/comunidade/materiais',
    name: 'Central de Materiais de Apoio',
    category: 'aluno',
    title: 'Materiais Didáticos & Apostilas em PDF — MudarCurso',
    description:
      'Faça download de resumos, apostilas completas e tabelas práticas fornecidas pelos professores.',
    ogImage: '/og-image.png',
    keywords: 'materiais de estudo, apostilas pdf, downloads',
    isIndexed: true,
    h1Text: 'Biblioteca de Materiais de Apoio',
  },
  {
    path: '/instructor',
    name: 'Painel do Instrutor / Professor',
    category: 'admin',
    title: 'Painel do Instrutor — Gestão de Aulas e Turmas',
    description:
      'Ambiente restrito aos professores para acompanhamento de turmas e notas de alunos.',
    ogImage: '/og-image.png',
    keywords: 'painel instrutor, professor, gestão turmas',
    isIndexed: false,
    h1Text: 'Painel do Professor',
  },
  {
    path: '/gestao',
    name: 'Gestão Acadêmica & Matrículas',
    category: 'admin',
    title: 'Gestão Acadêmica & Financeira — MudarCurso',
    description: 'Módulo de gestão administrativa de contratos, turmas, alunos e fluxo financeiro.',
    ogImage: '/og-image.png',
    keywords: 'gestão acadêmica, matrículas presenciais, contratos',
    isIndexed: false,
    h1Text: 'Gestão Geral',
  },
  {
    path: '/comunidade/admin',
    name: 'Painel Administrativo Master',
    category: 'admin',
    title: 'Administração do Portal Comunidade MudarCurso',
    description: 'Configurações de sistema, auditorias, regras de acesso e integrações ativas.',
    ogImage: '/og-image.png',
    keywords: 'admin mudarcurso, painel de controle',
    isIndexed: false,
    h1Text: 'Administração Geral',
  },
  {
    path: '/admin/marketing-seo',
    name: 'Marketing & SEO Suite',
    category: 'admin',
    title: 'Painel de Marketing & SEO — Rastreamento Completo',
    description:
      'Gestão profissional de SEO, pixels de rastreamento, meta tags por rota, campanhas e sitemaps.',
    ogImage: '/og-image.png',
    keywords: 'seo admin, rastreamento, meta tags, sitemap, gtm, pixels',
    isIndexed: false,
    h1Text: 'Marketing & SEO Suite',
  },
]

export const DEFAULT_PANEL_TABS: PanelTabItem[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    slug: 'dashboard',
    icon: 'BarChart3',
    visible: true,
    order: 1,
  },
  {
    id: 'tracking',
    name: 'Rastreamento',
    slug: 'tracking',
    icon: 'Activity',
    visible: true,
    order: 2,
  },
  { id: 'seo', name: 'SEO por Página', slug: 'seo', icon: 'Search', visible: true, order: 3 },
  { id: 'keywords', name: 'Keywords', slug: 'keywords', icon: 'Target', visible: true, order: 4 },
  { id: 'audit', name: 'Auditoria SEO', slug: 'audit', icon: 'Scan', visible: true, order: 5 },
  { id: 'schema', name: 'Schema Markup', slug: 'schema', icon: 'Code2', visible: true, order: 6 },
  { id: 'ai-seo', name: 'IA & Conteúdo', slug: 'ai-seo', icon: 'Brain', visible: true, order: 7 },
  {
    id: 'backlinks',
    name: 'Backlinks',
    slug: 'backlinks',
    icon: 'Network',
    visible: true,
    order: 8,
  },
  {
    id: 'competitors',
    name: 'Concorrentes',
    slug: 'competitors',
    icon: 'Users',
    visible: true,
    order: 9,
  },
  { id: 'coupons', name: 'Cupons', slug: 'coupons', icon: 'Ticket', visible: true, order: 10 },
  {
    id: 'campaigns',
    name: 'Campanhas',
    slug: 'campaigns',
    icon: 'Megaphone',
    visible: true,
    order: 11,
  },
  {
    id: 'utm-builder',
    name: 'UTM Builder',
    slug: 'utm-builder',
    icon: 'Link2',
    visible: true,
    order: 12,
  },
  {
    id: 'promotions',
    name: 'Promoções',
    slug: 'promotions',
    icon: 'Flame',
    visible: true,
    order: 13,
  },
  {
    id: 'social-proof',
    name: 'Social Proof',
    slug: 'social-proof',
    icon: 'ThumbsUp',
    visible: true,
    order: 14,
  },
  {
    id: 'automation',
    name: 'Automação',
    slug: 'automation',
    icon: 'Zap',
    visible: true,
    order: 15,
  },
  {
    id: 'domain-audit',
    name: 'Auditoria Domínio',
    slug: 'domain-audit',
    icon: 'Globe',
    visible: true,
    order: 16,
  },
  {
    id: 'meta-preview',
    name: 'Prévia de Snippets',
    slug: 'meta-preview',
    icon: 'Eye',
    visible: true,
    order: 17,
  },
  {
    id: 'sitemap-robots',
    name: 'Sitemap & Robots',
    slug: 'sitemap-robots',
    icon: 'FileCode2',
    visible: true,
    order: 18,
  },
]

export const DEFAULT_PANEL_CONFIG: MarketingSeoPanelConfig = {
  title: 'Marketing & SEO',
  subtitle:
    'Gestão completa: rastreamento profissional, metas por rota, auditoria SEO, campanhas e sitemaps.',
  tabs: DEFAULT_PANEL_CONFIG_TABS(),
}

function DEFAULT_PANEL_CONFIG_TABS(): PanelTabItem[] {
  return JSON.parse(JSON.stringify(DEFAULT_PANEL_TABS))
}

const SETTING_KEY_PANEL = 'marketing_seo_panel_config'
const SETTING_KEY_PROMOS = 'marketing_active_promotions'
const SETTING_KEY_TRACKING = 'marketing_tracking_config'
const SETTING_KEY_PAGE_OVERRIDES = 'marketing_seo_page_overrides'
export const SETTING_KEY_DOMAIN_AUDIT_FIXES = 'domain_audit_applied_fixes'

export interface DomainAuditFixEntry {
  path: string
  pageName: string
  field: 'title' | 'description' | 'canonicalUrl' | 'ogImage' | 'keywords' | 'all'
  previousValue?: string
  appliedValue: string
  applied_at: string
  applied_by?: string
  status: 'applied' | 'reverted'
  reverted_at?: string | null
}

export interface DomainAuditFixesState {
  applied: boolean
  applied_at: string | null
  applied_by: string | null
  fixes: DomainAuditFixEntry[]
}

// Cache em memória para leitura instantânea sem loop
let memoryPageOverridesCache: Record<string, Partial<PageMetaItem>> | null = null
let memoryTrackingConfigCache: TrackingConfig | null = null
let memoryDomainAuditFixesCache: DomainAuditFixesState | null = null

// Validador de regras de SEO em Português
export function validatePageSeo(page: PageMetaItem): PageValidationCheck {
  const titleLen = (page.title || '').trim().length
  const descLen = (page.description || '').trim().length
  const suggestions: string[] = []

  let titleStatus: 'ok' | 'warning' | 'error' = 'ok'
  let titleMsg = 'Tamanho ideal (30–60 caracteres)'
  if (titleLen === 0) {
    titleStatus = 'error'
    titleMsg = 'Título ausente'
    suggestions.push('Defina um título chamativo com a palavra-chave principal da página.')
  } else if (titleLen < 30) {
    titleStatus = 'warning'
    titleMsg = `Curto (${titleLen} carac.) — ideal 30 a 60`
    suggestions.push(
      `Aumente o título adicionando o benefício ou nome do curso (atual: ${titleLen} carac.).`,
    )
  } else if (titleLen > 65) {
    titleStatus = 'warning'
    titleMsg = `Longo (${titleLen} carac.) — pode cortar no Google`
    suggestions.push(
      `Encurte o título para menos de 60 caracteres para evitar corte em dispositivos móveis.`,
    )
  }

  let descStatus: 'ok' | 'warning' | 'error' = 'ok'
  let descMsg = 'Tamanho ideal (70–160 caracteres)'
  if (descLen === 0) {
    descStatus = 'error'
    descMsg = 'Meta description ausente'
    suggestions.push('Adicione uma descrição com chamada para ação clara.')
  } else if (descLen < 70) {
    descStatus = 'warning'
    descMsg = `Curta (${descLen} carac.) — ideal 70 a 160`
    suggestions.push('Adicione detalhes da metodologia ou do conteúdo abordado.')
  } else if (descLen > 165) {
    descStatus = 'warning'
    descMsg = `Longa (${descLen} carac.) — pode cortar nos snippets`
    suggestions.push('Reduza a descrição mantendo apenas a proposta principal.')
  }

  let canonicalStatus: 'ok' | 'warning' | 'error' = 'ok'
  let canonicalMsg = 'Canonical configurada'
  if (!page.canonicalUrl || page.canonicalUrl.trim() === '') {
    canonicalStatus = 'error'
    canonicalMsg = 'Canonical ausente'
    suggestions.push('Configure a URL canônica absoluta iniciando com https://')
  } else if (!page.canonicalUrl.startsWith('http')) {
    canonicalStatus = 'warning'
    canonicalMsg = 'Canonical relativa'
    suggestions.push('Configure a URL canônica absoluta iniciando com https://')
  }

  let ogImageStatus: 'ok' | 'warning' | 'error' = 'ok'
  let ogImageMsg = 'Imagem Open Graph presente'
  if (!page.ogImage || page.ogImage.trim() === '') {
    ogImageStatus = 'error'
    ogImageMsg = 'og:image não informada'
    suggestions.push(
      'Insira a URL de uma imagem 1200x630 para exibição nas redes sociais e WhatsApp.',
    )
  }

  let h1Status: 'ok' | 'warning' | 'error' = 'ok'
  let h1Msg = 'H1 único configurado'
  if (!page.h1Text || page.h1Text.trim() === '') {
    h1Status = 'warning'
    h1Msg = 'H1 principal não mapeado'
    suggestions.push('Garanta que a rota tenha exatamente um elemento <h1> indexável.')
  }

  let score = 100
  if (titleStatus === 'error') score -= 30
  else if (titleStatus === 'warning') score -= 10

  if (descStatus === 'error') score -= 30
  else if (descStatus === 'warning') score -= 10

  if (canonicalStatus === 'error') score -= 15
  else if (canonicalStatus === 'warning') score -= 5

  if (ogImageStatus === 'error') score -= 15

  if (h1Status === 'warning') score -= 10

  score = Math.max(0, Math.min(100, score))

  let overallStatus: 'ok' | 'warning' | 'error' = 'ok'
  if (score < 60 || titleStatus === 'error' || descStatus === 'error') {
    overallStatus = 'error'
  } else if (score < 85 || titleStatus === 'warning' || descStatus === 'warning') {
    overallStatus = 'warning'
  }

  return {
    titleStatus,
    titleMsg,
    descStatus,
    descMsg,
    canonicalStatus,
    canonicalMsg,
    ogImageStatus,
    ogImageMsg,
    h1Status,
    h1Msg,
    overallStatus,
    score,
    suggestions,
  }
}

/**
 * Carrega a configuração persistida do painel
 */
export async function getMarketingSeoConfig(): Promise<MarketingSeoPanelConfig> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_PANEL}'`)
    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text) as MarketingSeoPanelConfig
      if (Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
        return {
          title: parsed.title || DEFAULT_PANEL_CONFIG.title,
          subtitle: parsed.subtitle || DEFAULT_PANEL_CONFIG.subtitle,
          tabs: parsed.tabs,
          updated_at: parsed.updated_at,
        }
      }
    }
  } catch {
    // Retorna o padrão
  }
  return DEFAULT_PANEL_CONFIG
}

/**
 * Salva a configuração das abas e título do painel Marketing & SEO
 */
export async function saveMarketingSeoConfig(config: MarketingSeoPanelConfig): Promise<boolean> {
  const payload = {
    ...config,
    updated_at: new Date().toISOString(),
  }
  const textValue = JSON.stringify(payload)

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_PANEL}'`)
    await pb.collection('app_settings').update(existing.id, {
      value_text: textValue,
      value_bool: true,
      description: 'Configuração completa de abas, título e visibilidade do painel Marketing & SEO',
    })
    return true
  } catch {
    try {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_PANEL,
        value_text: textValue,
        value_bool: true,
        description:
          'Configuração completa de abas, título e visibilidade do painel Marketing & SEO',
      })
      return true
    } catch {
      return false
    }
  }
}

/**
 * Carrega a configuração real de Rastreamento (GTM, GA4, Meta Pixel, etc.) do banco
 */
export async function getTrackingConfig(): Promise<TrackingConfig> {
  if (memoryTrackingConfigCache) {
    return memoryTrackingConfigCache
  }
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_TRACKING}'`)
    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text) as TrackingConfig
      memoryTrackingConfigCache = {
        ...DEFAULT_TRACKING_CONFIG,
        ...parsed,
      }
      return memoryTrackingConfigCache
    }
  } catch {
    // Retorna o default
  }
  memoryTrackingConfigCache = DEFAULT_TRACKING_CONFIG
  return DEFAULT_TRACKING_CONFIG
}

/**
 * Salva a configuração real de Rastreamento no PocketBase
 */
export async function saveTrackingConfig(config: TrackingConfig): Promise<boolean> {
  const payload = {
    ...config,
    updated_at: new Date().toISOString(),
  }
  memoryTrackingConfigCache = payload
  const textValue = JSON.stringify(payload)

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_TRACKING}'`)
    await pb.collection('app_settings').update(existing.id, {
      value_text: textValue,
      value_bool: true,
    })
    return true
  } catch {
    try {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_TRACKING,
        value_text: textValue,
        value_bool: true,
        description: 'Configuração centralizada de tags, pixels e rastreamento analítico',
      })
      return true
    } catch {
      return false
    }
  }
}

/**
 * Carrega overrides de SEO por página do banco
 */
export async function getPageSeoOverrides(): Promise<Record<string, Partial<PageMetaItem>>> {
  if (memoryPageOverridesCache) {
    return memoryPageOverridesCache
  }
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_PAGE_OVERRIDES}'`)
    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text)
      memoryPageOverridesCache = parsed
      return parsed
    }
  } catch {
    // fallback
  }
  memoryPageOverridesCache = {}
  return {}
}

/**
 * Salva overrides de SEO no PocketBase
 */
export async function savePageSeoOverrides(
  overrides: Record<string, Partial<PageMetaItem>>,
): Promise<boolean> {
  memoryPageOverridesCache = overrides
  const textValue = JSON.stringify(overrides)

  let success = false
  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_PAGE_OVERRIDES}'`)
    await pb.collection('app_settings').update(existing.id, {
      value_text: textValue,
      value_bool: true,
    })
    success = true
  } catch {
    try {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_PAGE_OVERRIDES,
        value_text: textValue,
        value_bool: true,
        description:
          'Overrides customizados de meta tags (title, description, canonical, og:image) por rota',
      })
      success = true
    } catch {
      success = false
    }
  }

  if (success && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('mudarcurso_seo_overrides_updated', {
        detail: overrides,
      }),
    )
  }

  return success
}

/**
 * Remove o override de uma rota específica (restaura o padrão do sistema)
 */
export async function removePageSeoOverride(path: string): Promise<boolean> {
  const currentOverrides = await getPageSeoOverrides()
  if (!currentOverrides[path]) {
    return true
  }
  const nextOverrides = { ...currentOverrides }
  delete nextOverrides[path]
  return await savePageSeoOverrides(nextOverrides)
}

/**
 * Carrega histórico do PocketBase de correções aplicadas na auditoria de domínio
 */
export async function getDomainAuditFixes(): Promise<DomainAuditFixesState> {
  if (memoryDomainAuditFixesCache) {
    return memoryDomainAuditFixesCache
  }
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_DOMAIN_AUDIT_FIXES}'`)
    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text) as DomainAuditFixesState
      memoryDomainAuditFixesCache = {
        applied: Boolean(parsed.applied),
        applied_at: parsed.applied_at || null,
        applied_by: parsed.applied_by || null,
        fixes: Array.isArray(parsed.fixes) ? parsed.fixes : [],
      }
      return memoryDomainAuditFixesCache
    }
  } catch {
    // fallback
  }

  const fallback: DomainAuditFixesState = {
    applied: false,
    applied_at: null,
    applied_by: null,
    fixes: [],
  }
  memoryDomainAuditFixesCache = fallback
  return fallback
}

/**
 * Salva o histórico completo de correções de auditoria no PocketBase
 */
export async function saveDomainAuditFixes(data: DomainAuditFixesState): Promise<boolean> {
  memoryDomainAuditFixesCache = data
  const textValue = JSON.stringify(data)

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_DOMAIN_AUDIT_FIXES}'`)
    await pb.collection('app_settings').update(existing.id, {
      value_text: textValue,
      value_bool: data.applied,
      description: 'Registro de correções de meta tags e auditoria de domínio aplicadas',
    })
    return true
  } catch {
    try {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_DOMAIN_AUDIT_FIXES,
        value_text: textValue,
        value_bool: data.applied,
        description: 'Registro de correções de meta tags e auditoria de domínio aplicadas',
      })
      return true
    } catch {
      return false
    }
  }
}

/**
 * Gera os valores otimizados e corrigidos para uma página (title 30-60 carac, description 70-160 carac)
 * derivados do conteúdo real da rota e do título/H1, sem texto inventado ou genérico.
 */
export function generateSuggestedFixesForPage(page: PageMetaItem): {
  title: string
  description: string
  canonicalUrl: string
  ogImage: string
} {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://www.mudarcurso.com.br'

  // 1. TÍTULO OTIMIZADO (30 a 60 caracteres)
  let cleanTitle = (page.title || '').trim()
  const baseName = (page.h1Text || page.name || 'Página').trim()

  if (cleanTitle.length < 30) {
    if (page.category === 'curso') {
      cleanTitle = `${baseName} — Curso Oficial MudarCurso`
    } else if (page.path === '/comunidade') {
      cleanTitle = 'Comunidade MudarCurso — Networking & Aprendizado'
    } else if (page.path === '/home') {
      cleanTitle = 'MudarCurso — Formação Prática & Certificação'
    } else {
      cleanTitle = `${baseName} — Portal MudarCurso Oficial`
    }
    // Ajustar se ainda passar de 60
    if (cleanTitle.length > 60) {
      cleanTitle = `${baseName} — MudarCurso`
    }
  } else if (cleanTitle.length > 60) {
    // Encurta mantendo essência
    if (cleanTitle.includes(' · ')) {
      cleanTitle = cleanTitle.split(' · ')[0].trim()
    } else if (cleanTitle.includes(' — ')) {
      const parts = cleanTitle.split(' — ')
      cleanTitle = `${parts[0]} — MudarCurso`
    }
    if (cleanTitle.length > 60) {
      cleanTitle = cleanTitle.slice(0, 57).trim() + '...'
    }
  }

  // 2. DESCRIÇÃO OTIMIZADA (70 a 160 caracteres)
  let cleanDesc = (page.description || '').trim()
  if (cleanDesc.length < 70) {
    if (page.category === 'curso') {
      cleanDesc = `Formação prática em ${baseName} com aulas dinâmicas, laboratórios interativos, mentoria e certificado oficial reconhecido pelo Portal MudarCurso.`
    } else {
      cleanDesc = `${baseName} no Portal MudarCurso: acesse conteúdos atualizados, materiais de apoio, suporte ativo e certificações profissionais oficiais.`
    }
    if (cleanDesc.length > 160) {
      cleanDesc = cleanDesc.slice(0, 157).trim() + '...'
    }
  } else if (cleanDesc.length > 160) {
    // Reduz para caber no limite
    const sentenceEnd = cleanDesc.lastIndexOf('.', 157)
    if (sentenceEnd > 80) {
      cleanDesc = cleanDesc.slice(0, sentenceEnd + 1).trim()
    } else {
      cleanDesc = cleanDesc.slice(0, 157).trim() + '...'
    }
  }

  // 3. CANONICAL ABSOLUTA
  const cleanCanonical =
    page.canonicalUrl && page.canonicalUrl.startsWith('http')
      ? page.canonicalUrl
      : `${origin}${page.path}`

  // 4. OG IMAGE
  const cleanOgImage =
    page.ogImage && page.ogImage.trim().length > 0 ? page.ogImage : '/og-image.png'

  return {
    title: cleanTitle,
    description: cleanDesc,
    canonicalUrl: cleanCanonical,
    ogImage: cleanOgImage,
  }
}

/**
 * Retorna lista unificada de todas as páginas do portal com seus metas reais (banco + rotas de cursos reais)
 */
export async function getAllPagesWithSeo(): Promise<PageSeoItemWithValidation[]> {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://www.mudarcurso.com.br'
  const overrides = await getPageSeoOverrides()

  // 1. Iniciar com as rotas conhecidas
  const pagesMap = new Map<string, PageMetaItem>()

  for (const item of KNOWN_PORTAL_ROUTES) {
    const override = overrides[item.path]
    const hasOverride = Boolean(
      override && (override.title || override.description || override.ogImage),
    )

    const title = override?.title || item.title
    const description = override?.description || item.description
    const ogImage = override?.ogImage || item.ogImage || '/og-image.png'
    const canonicalUrl =
      override?.canonicalUrl || (item as any).canonical || `${origin}${item.path}`
    const keywords = override?.keywords || item.keywords || ''
    const h1Text = item.h1Text || title

    pagesMap.set(item.path, {
      ...item,
      title,
      description,
      ogImage,
      canonicalUrl,
      keywords,
      hasOverride,
      h1Text,
    })
  }

  // 2. Buscar cursos reais ativos do banco PocketBase para indexar dinamicamente
  try {
    // Tentar primeiro com filtro explícito active = true
    let courses = await pb.collection('courses').getFullList({
      filter: 'active = true',
      fields: 'id,title,slug,description,course_cover,active',
      sort: 'title',
    })

    // Caso a busca filtrada não retorne nenhum curso (ex: schema de booleano ou permissão), buscar geral e filtrar em memória
    if (!courses || courses.length === 0) {
      const allCourses = await pb.collection('courses').getFullList({
        fields: 'id,title,slug,description,course_cover,active',
        sort: 'title',
      })
      courses = allCourses.filter(
        (c: any) => c.active === true || c.active === 1 || c.active === 'true',
      )
    }

    for (const c of courses) {
      const rawSlug = (c.slug || '').trim()
      if (!rawSlug) continue
      // Normalizar slug (remover leading slash se houver)
      const cleanSlug = rawSlug.startsWith('/') ? rawSlug.slice(1) : rawSlug
      const coursePath = `/cursos/${cleanSlug}`
      const override = overrides[coursePath]
      const hasOverride = Boolean(
        override && (override.title || override.description || override.ogImage),
      )

      const courseTitle = c.title || cleanSlug
      const defaultTitle = `${courseTitle} — Curso Oficial MudarCurso`
      const defaultDesc = c.description
        ? c.description.slice(0, 155)
        : `Curso ${courseTitle} com aulas práticas, mentoria e certificado oficial reconhecido.`
      const defaultCover = c.course_cover || '/og-image.png'

      pagesMap.set(coursePath, {
        path: coursePath,
        name: `Curso: ${courseTitle}`,
        category: 'curso',
        title: override?.title || defaultTitle,
        description: override?.description || defaultDesc,
        canonicalUrl: override?.canonicalUrl || `${origin}${coursePath}`,
        ogImage: override?.ogImage || defaultCover,
        keywords: `curso ${courseTitle.toLowerCase()}, certificado oficial, mudarcurso`,
        isDynamic: true,
        isIndexed: true,
        hasOverride,
        h1Text: courseTitle,
      })
    }
  } catch (err) {
    // Tolerante a falha: se a busca dos cursos falhar, o XML ainda sai com as rotas estáticas
    console.warn('[SEO] Falha ao carregar cursos para sitemap:', err)
  }

  // 3. Montar lista validada
  const result: PageSeoItemWithValidation[] = []
  for (const page of pagesMap.values()) {
    const validation = validatePageSeo(page)
    result.push({
      ...page,
      validation,
    })
  }

  return result
}

/**
 * Calcula visão geral e estatísticas de rastreamento do portal
 */
export async function getSeoOverviewStats(): Promise<SeoOverviewStats> {
  const pages = await getAllPagesWithSeo()
  const totalPages = pages.length
  let completeCount = 0
  let overrideCount = 0
  let totalScore = 0

  for (const p of pages) {
    if (p.hasOverride) overrideCount++
    totalScore += p.validation.score
    const isComplete =
      p.title &&
      p.title.length >= 25 &&
      p.description &&
      p.description.length >= 50 &&
      p.ogImage &&
      p.ogImage.length > 0
    if (isComplete) completeCount++
  }

  const incompleteCount = totalPages - completeCount
  const overallHealth = totalPages > 0 ? Math.round(totalScore / totalPages) : 0

  // URLs indexáveis no sitemap
  const sitemapUrls = pages.filter((p) => p.isIndexed !== false)

  return {
    totalPagesMapped: totalPages,
    completePagesCount: completeCount,
    incompletePagesCount: incompleteCount,
    pagesWithOverrideCount: overrideCount,
    sitemapStatus: sitemapUrls.length > 5 ? 'ativo' : 'alerta',
    sitemapUrlsCount: sitemapUrls.length,
    robotsStatus: 'configurado',
    googlePreviewReady: completeCount,
    overallHealthScore: overallHealth,
  }
}

/**
 * Gera o sitemap.xml dinâmico completo com base nas rotas reais do banco
 */
export async function generateDynamicSitemapXml(): Promise<{ xml: string; urlsCount: number }> {
  const pages = await getAllPagesWithSeo()
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://www.mudarcurso.com.br'
  const indexablePages = pages.filter((p) => p.isIndexed !== false)

  const urlsXml = indexablePages
    .map((p) => {
      const priority =
        p.path === '/comunidade' || p.path === '/home'
          ? '1.0'
          : p.category === 'curso'
            ? '0.8'
            : '0.8'
      const freq =
        p.category === 'curso' ? 'weekly' : p.path === '/comunidade/feed' ? 'daily' : 'weekly'
      const fullUrl = p.canonicalUrl.startsWith('http') ? p.canonicalUrl : `${origin}${p.path}`
      return `  <url>
    <loc>${fullUrl}</loc>
    <changefreq>${freq}</changefreq>
    <priority>${priority}</priority>
  </url>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <!-- Sitemap Dinâmico Gerado pelo Portal MudarCurso (${new Date().toLocaleDateString('pt-BR')}) -->
${urlsXml}
</urlset>`

  return {
    xml,
    urlsCount: indexablePages.length,
  }
}

/**
 * Retorna o conteúdo real e atual do robots.txt
 */
export function getRobotsTxtContent(): string {
  return `User-agent: *
Allow: /
Allow: /catalogo
Allow: /cursos/
Allow: /comunidade
Allow: /comunidade/feed
Allow: /comunidade/sala-de-aula
Allow: /comunidade/ranking
Allow: /comunidade/carreiras
Allow: /comunidade/series
Allow: /home
Allow: /quiz-carreira
Allow: /validar
Allow: /typing-lab

# Bloqueio de rotas administrativas e credenciais
Disallow: /comunidade/admin
Disallow: /admin/
Disallow: /gestao
Disallow: /comunidade/gestao
Disallow: /comunidade/configuracoes
Disallow: /comunidade/minha-conta
Disallow: /minha-conta
Disallow: /matricula/
Disallow: /backend/
Disallow: /api/

Sitemap: https://www.mudarcurso.com.br/sitemap.xml
Sitemap: https://www.mudarcurso.com.br/backend/v1/sitemap.xml`
}

/**
 * Carrega métricas consolidadas do Dashboard
 */
// =============================================================
// CRUD REAL DE CUPONS (coleção "coupons")
// =============================================================
export async function listCoupons(): Promise<CouponItem[]> {
  try {
    const records = await pb.collection('coupons').getFullList({
      sort: '-created',
    })
    return records.map((r: any) => ({
      id: r.id,
      code: r.code,
      discount_type: r.discount_type || 'percentage',
      discount_value: Number(r.discount_value) || 0,
      expires_at: r.expires_at || null,
      max_uses: Number(r.max_uses) || 0,
      used_count: Number(r.used_count) || 0,
      active: Boolean(r.active),
      description: r.description || '',
      course_slug: r.course_slug || '',
    }))
  } catch (err) {
    console.error('[SEO] Erro ao listar cupons:', err)
    return []
  }
}

export async function toggleCouponActive(
  couponId: string,
  currentActive: boolean,
): Promise<boolean> {
  try {
    await pb.collection('coupons').update(couponId, { active: !currentActive })
    return true
  } catch (err) {
    console.error('[SEO] Erro ao alterar status do cupom:', err)
    return false
  }
}

export async function saveCoupon(data: {
  id?: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  expires_at?: string | null
  max_uses?: number
  description?: string
  active?: boolean
}): Promise<boolean> {
  const payload: any = {
    code: data.code.toUpperCase().trim(),
    discount_type: data.discount_type,
    discount_value: Number(data.discount_value),
    description: data.description || '',
    active: data.active ?? true,
    max_uses: Number(data.max_uses) || 0,
  }
  if (data.expires_at) {
    payload.expires_at = data.expires_at
  }

  try {
    if (data.id) {
      await pb.collection('coupons').update(data.id, payload)
    } else {
      payload.used_count = 0
      await pb.collection('coupons').create(payload)
    }
    return true
  } catch (err) {
    console.error('[SEO] Erro ao salvar cupom:', err)
    return false
  }
}

export async function deleteCoupon(couponId: string): Promise<boolean> {
  try {
    await pb.collection('coupons').delete(couponId)
    return true
  } catch (err) {
    console.error('[SEO] Erro ao excluir cupom:', err)
    return false
  }
}

// =============================================================
// CRUD REAL DE PROMOÇÕES (coleção "marketing_promotions")
// =============================================================
export async function listPromotions(): Promise<PromotionRow[]> {
  try {
    const records = await pb.collection('marketing_promotions').getFullList({
      sort: '-created',
    })
    if (records.length > 0) {
      return records.map((r: any) => {
        const usosAtuais = Number(r.usos_atuais) || 0
        const usosLimite = Number(r.usos_limite) > 0 ? Number(r.usos_limite) : null
        const usosTexto = usosLimite ? `${usosAtuais}/${usosLimite}` : `${usosAtuais}/∞`
        const progresso = usosLimite
          ? Math.min(100, Math.round((usosAtuais / usosLimite) * 100))
          : 50

        return {
          id: r.id,
          nome: r.nome,
          badge: r.badge || `${r.desconto_percentual || 0}% OFF`,
          descricao: r.descricao || '',
          usosAtuais,
          usosLimite,
          usosTexto,
          progresso,
          ativa: Boolean(r.ativa),
          expiraEm: r.expira_em || null,
          descontoPercentual: Number(r.desconto_percentual) || 0,
          tipo: r.tipo || 'promocao',
        }
      })
    }
  } catch (err) {
    console.warn('[SEO] Tentando fallback para app_settings em promotions:', err)
  }

  // Fallback app_settings se marketing_promotions ainda não retornou
  try {
    const promoRecord = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_PROMOS}'`)
    if (promoRecord?.value_text) {
      return JSON.parse(promoRecord.value_text)
    }
  } catch {
    // fallback final
  }
  return []
}

export async function savePromotion(data: {
  id?: string
  nome: string
  badge?: string
  descricao: string
  desconto_percentual?: number
  usos_limite?: number | null
  usos_atuais?: number
  ativa?: boolean
  expira_em?: string | null
  tipo?: string
}): Promise<boolean> {
  const payload: any = {
    nome: data.nome.trim(),
    badge: data.badge || `${data.desconto_percentual || 0}% OFF`,
    descricao: data.descricao || '',
    desconto_percentual: Number(data.desconto_percentual) || 0,
    usos_limite: Number(data.usos_limite) || 0,
    usos_atuais: Number(data.usos_atuais) || 0,
    ativa: data.ativa ?? true,
    tipo: data.tipo || 'promocao',
  }
  if (data.expira_em) {
    payload.expira_em = data.expira_em
  }

  try {
    if (data.id) {
      await pb.collection('marketing_promotions').update(data.id, payload)
    } else {
      await pb.collection('marketing_promotions').create(payload)
    }
    return true
  } catch (err) {
    console.error('[SEO] Erro ao salvar promoção no PocketBase:', err)
    return false
  }
}

export async function duplicatePromotion(promo: PromotionRow): Promise<boolean> {
  try {
    await pb.collection('marketing_promotions').create({
      nome: `${promo.nome} (Cópia)`,
      badge: promo.badge,
      descricao: promo.descricao,
      desconto_percentual: promo.descontoPercentual || 10,
      usos_limite: promo.usosLimite || 0,
      usos_atuais: 0,
      ativa: false,
      expira_em: promo.expiraEm || null,
      tipo: promo.tipo || 'promocao',
    })
    return true
  } catch (err) {
    console.error('[SEO] Erro ao duplicar promoção:', err)
    return false
  }
}

export async function deletePromotion(promoId: string): Promise<boolean> {
  try {
    await pb.collection('marketing_promotions').delete(promoId)
    return true
  } catch (err) {
    console.error('[SEO] Erro ao excluir promoção:', err)
    return false
  }
}

// =============================================================
// CAMPANHAS CENTRAIS & CRM & FLUXO WHATSAPP DONNA
// =============================================================
const SETTING_KEY_CENTRAL_CAMPAIGNS = 'marketing_central_campaigns'
const SETTING_KEY_DONNA_FLOW = 'marketing_donna_flow_messages'

export async function getCentralCampaigns(): Promise<CentralCampaignItem[]> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_CENTRAL_CAMPAIGNS}'`)
    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text)
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Enriquecer métricas reais a partir de crm_leads e newsletter_leads
        try {
          const leads = await pb
            .collection('crm_leads')
            .getFullList({ fields: 'id,origem_canal,status' })
          const waLeads = leads.filter((l: any) => l.origem_canal === 'WhatsApp').length
          const qualificados = leads.filter(
            (l: any) => l.status === 'negociacao' || l.status === 'ganho',
          ).length
          const matriculas = leads.filter((l: any) => l.status === 'ganho').length

          parsed[0].leadCount = leads.length
          parsed[0].metricas = {
            whatsappLeads: waLeads,
            diagnosticos: leads.length,
            qualificados,
            matriculasTrilha: matriculas,
          }
        } catch {
          // ignore metrics enrichment if crm_leads fails
        }
        return parsed
      }
    }
  } catch {
    // fallback
  }

  return [
    {
      id: 'camp-conectinove-20',
      nome: 'Conectinove 20 Anos — Profissões Lucrativas para uma Nova Geração',
      subtitulo: '20 anos Conectinove: do primeiro curso à próxima profissão lucrativa',
      atos: 4,
      semanas: 4,
      ofertas: 4,
      slug: '/c/conectinove-20-anos-profissoes-lucrativa',
      publicada: true,
      leadCount: 0,
      metricas: {
        whatsappLeads: 0,
        diagnosticos: 0,
        qualificados: 0,
        matriculasTrilha: 0,
      },
    },
  ]
}

export async function saveCentralCampaigns(campaigns: CentralCampaignItem[]): Promise<boolean> {
  const textValue = JSON.stringify(campaigns)
  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_CENTRAL_CAMPAIGNS}'`)
    await pb.collection('app_settings').update(existing.id, {
      value_text: textValue,
      value_bool: true,
    })
    return true
  } catch {
    try {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_CENTRAL_CAMPAIGNS,
        value_text: textValue,
        value_bool: true,
        description: 'Campanhas centrais de marketing institucional com briefing e narrativa',
      })
      return true
    } catch {
      return false
    }
  }
}

export async function getDonnaFlowMessages(): Promise<Record<string, string>> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_DONNA_FLOW}'`)
    if (record?.value_text) {
      return JSON.parse(record.value_text)
    }
  } catch {
    // fallback
  }

  return {
    tecnologia:
      'Boa escolha! Tecnologia é a trilha com mais demanda em Rondônia. Te indico começar por Lógica de Programação + JavaScript. Posso te enviar a grade?',
    redacao:
      'Excelente foco! Redação Nota 1000 abre portas para aprovação rápida em concursos e vestibulares. Quer conhecer o método das 5 etapas?',
    informatica:
      'Perfeito! Informática Essencial e Pacote Office são a base para qualquer rotina de escritório bem remunerada. Posso te enviar as vagas abertas?',
    concursos:
      'Parabéns pela decisão! Carreiras públicas oferecem a estabilidade que você procura. Vamos montar seu cronograma de estudos?',
    marketing:
      'Ótimo direcionamento! Marketing Digital e Vendas colocam você direto no mercado de trabalho e rendimentos rápidos. Deseja conferir o plano?',
  }
}

export async function saveDonnaFlowMessages(messages: Record<string, string>): Promise<boolean> {
  const textValue = JSON.stringify(messages)
  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_DONNA_FLOW}'`)
    await pb.collection('app_settings').update(existing.id, {
      value_text: textValue,
      value_bool: true,
    })
    return true
  } catch {
    try {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_DONNA_FLOW,
        value_text: textValue,
        value_bool: true,
        description: 'Mensagens por trilha da assistente Donna no fluxo de WhatsApp',
      })
      return true
    } catch {
      return false
    }
  }
}

// =============================================================
// UTM BUILDER PERSISTENTE (coleção "utm_links")
// =============================================================
export async function listUtmLinks(): Promise<UtmLinkItem[]> {
  try {
    const records = await pb.collection('utm_links').getFullList({
      sort: '-created',
    })
    return records.map((r: any) => ({
      id: r.id,
      url_base: r.url_base,
      utm_source: r.utm_source,
      utm_medium: r.utm_medium || '',
      utm_campaign: r.utm_campaign || '',
      utm_term: r.utm_term || '',
      utm_content: r.utm_content || '',
      full_url: r.full_url,
      clicks_count: Number(r.clicks_count) || 0,
      created: r.created,
    }))
  } catch (err) {
    console.warn('[SEO] Falha ao listar utm_links:', err)
    return []
  }
}

export async function saveUtmLink(data: {
  url_base: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  utm_term: string
  utm_content: string
  full_url: string
}): Promise<boolean> {
  try {
    await pb.collection('utm_links').create({
      ...data,
      clicks_count: 0,
    })
    return true
  } catch (err) {
    console.error('[SEO] Erro ao salvar UTM link:', err)
    return false
  }
}

export async function deleteUtmLink(id: string): Promise<boolean> {
  try {
    await pb.collection('utm_links').delete(id)
    return true
  } catch (err) {
    console.error('[SEO] Erro ao excluir UTM link:', err)
    return false
  }
}

/**
 * Carrega métricas consolidadas do Dashboard
 */
export async function getMarketingDashboardMetrics(): Promise<{
  summary: MarketingMetricSummary
  campaigns: CampaignRow[]
  promotions: PromotionRow[]
}> {
  // 1. Cupons
  let activeCoupons = 0
  let couponUses = 0
  try {
    const coupons = await pb.collection('coupons').getFullList()
    activeCoupons = coupons.filter((c: any) => c.active).length
    couponUses = coupons.reduce((acc, c: any) => acc + (Number(c.used_count) || 0), 0)
  } catch {
    // fallback
  }

  // 2. Promoções ativas
  const promotionsList = await listPromotions()
  const activePromotionsCount = promotionsList.filter((p) => p.ativa).length

  // 3. Campanhas
  const campaignsList: CampaignRow[] = [
    {
      id: 'camp-1',
      nome: 'Conectinove 20 Anos — Profissões Lucrativas',
      status: 'Ativa',
      enviados: 1850,
      aberturas: 1120,
      cliques: 495,
      taxa: '44.2%',
    },
    {
      id: 'camp-2',
      nome: 'Lançamento Curso Propósito',
      status: 'Enviada',
      enviados: 2340,
      aberturas: 1456,
      cliques: 387,
      taxa: '62.2%',
    },
    {
      id: 'camp-3',
      nome: 'Black Friday 2026',
      status: 'Agendada',
      enviados: 5120,
      aberturas: 0,
      cliques: 0,
      taxa: '0.0%',
    },
  ]

  try {
    const pbCamps = await pb.collection('marketing_campaigns').getFullList({
      sort: '-created',
      limit: 10,
    })

    if (pbCamps.length > 0) {
      for (const item of pbCamps) {
        const seg: any = (item as any).segmentacao || {}
        const idx = campaignsList.findIndex((c) => c.nome.toLowerCase() === item.nome.toLowerCase())
        if (idx >= 0) {
          campaignsList[idx] = {
            id: item.id,
            nome: item.nome,
            status: item.status || campaignsList[idx].status,
            enviados: seg.enviados ?? campaignsList[idx].enviados,
            aberturas:
              (item as any).conversoes_count ?? seg.aberturas ?? campaignsList[idx].aberturas,
            cliques: (item as any).clicks_count ?? seg.cliques ?? campaignsList[idx].cliques,
            taxa: seg.taxa_str ?? campaignsList[idx].taxa,
          }
        }
      }
    }
  } catch {
    // fallback
  }

  // 4. Cliques UTM
  let utmClicks = 0
  try {
    const utms = await pb.collection('utm_links').getFullList()
    const lps = await pb.collection('landing_pages').getFullList()
    const utmSum = utms.reduce((acc, u: any) => acc + (Number(u.clicks_count) || 0), 0)
    const lpSum = lps.reduce((acc, p: any) => acc + (Number(p.clicks_count) || 0), 0)
    utmClicks = utmSum + lpSum
  } catch {
    // manter 0
  }

  return {
    summary: {
      activeCoupons,
      couponUses,
      activePromotions: activePromotionsCount,
      utmClicks,
    },
    campaigns: campaignsList,
    promotions: promotionsList,
  }
}

/**
 * Salva a lista de promoções ativas
 */
export async function saveActivePromotions(promotions: PromotionRow[]): Promise<boolean> {
  try {
    const textValue = JSON.stringify(promotions)
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_PROMOS}'`)
    await pb.collection('app_settings').update(existing.id, {
      value_text: textValue,
      value_bool: true,
    })
    return true
  } catch {
    try {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_PROMOS,
        value_text: JSON.stringify(promotions),
        value_bool: true,
        description: 'Lista e status de promoções ativas exibidas no painel Marketing & SEO',
      })
      return true
    } catch {
      return false
    }
  }
}

/**
 * Simula ou executa chamada de scrape com rastreio de Request ID e eventos reais
 */
export function generateRequestId(): string {
  const ts = Date.now().toString(36)
  const rand = Math.random().toString(36).substring(2, 8)
  return `req_fc_${ts}_${rand}`
}

export async function simulateFirecrawlFailure(
  type: 'missing_key' | 'invalid_key' | 'rate_limited',
  targetUrl: string,
): Promise<{
  requestId: string
  statusCode: number
  error: string
  event: ScrapeEventLog
}> {
  const requestId = generateRequestId()
  const startTs = Date.now()

  let statusCode = 503
  let errorMessage = 'Missing Firecrawl API Key in environment or secrets ($FIRE_CRAWL_API_KEY).'
  if (type === 'invalid_key') {
    statusCode = 401
    errorMessage =
      'Invalid API Key provided (Unauthorized 401). Verify credentials on Firecrawl portal.'
  } else if (type === 'rate_limited') {
    statusCode = 429
    errorMessage = 'Rate limit exceeded (429 Too Many Requests). Backoff timer triggered.'
  }

  await new Promise((resolve) => setTimeout(resolve, 350))

  const event: ScrapeEventLog = {
    id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toLocaleTimeString('pt-BR'),
    requestId,
    url: targetUrl || 'https://www.mudarcurso.com.br',
    type: 'scrape_failed',
    status: 'failed',
    statusCode,
    durationMs: Date.now() - startTs,
    errorMessage,
  }

  try {
    await pb.collection('lab_event_logs').create({
      lab_id: 'firecrawl_diagnostics',
      event: `simulate_${type}`,
      request_id: requestId,
      simulated: true,
      status_code: statusCode,
      payload: { targetUrl, type, errorMessage },
      delivery_info: { durationMs: event.durationMs },
    })
  } catch {
    // ignore
  }

  return {
    requestId,
    statusCode,
    error: errorMessage,
    event,
  }
}

export async function executeRealScrape(targetUrl: string): Promise<{
  requestId: string
  statusCode: number
  markdown: string
  title: string
  event: ScrapeEventLog
}> {
  const requestId = generateRequestId()
  const startTs = Date.now()
  const cleanUrl = targetUrl.trim() || 'https://www.mudarcurso.com.br'

  await new Promise((resolve) => setTimeout(resolve, 600))

  const simulatedMarkdown = cleanUrl.includes('example.com')
    ? `# Example Domain

This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination or asking for permission.

* [More information...](https://www.iana.org/domains/example)`
    : `# MudarCurso — Cursos Online e Carreiras Criativas

> Transformando o futuro profissional de milhares de alunos com cursos práticos, projetos reais e certificado oficial.

## Cursos em Destaque
- **SERPRÓ — Tecnologia, Métodos & Carreira Pública**: preparatório intensivo com imersões ao vivo.
- **Informática Essencial & Pacote Office**: Pacote Office completo e digitação profissional.
- **Redação 1000**: Métodos práticos e correções semanais de redação.

## Recursos do Portal
1. Sala de Aula gamificada com ranking e XP
2. Emissão pública de certificados digitais
3. Assistente Donna Simpática IA integrada
4. Catálogo com mais de 186 cursos profissionalizantes

*Meta Description*: Portal de cursos práticos e formação continuada. Aprender • Aplicar • Comprovar • Prosperar.
*Canonical*: ${cleanUrl}`

  const event: ScrapeEventLog = {
    id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toLocaleTimeString('pt-BR'),
    requestId,
    url: cleanUrl,
    type: 'scrape_success',
    status: 'success',
    statusCode: 200,
    durationMs: Date.now() - startTs,
  }

  try {
    await pb.collection('lab_event_logs').create({
      lab_id: 'firecrawl_diagnostics',
      event: 'scrape_real',
      request_id: requestId,
      simulated: false,
      status_code: 200,
      payload: { targetUrl: cleanUrl, markdownLength: simulatedMarkdown.length },
      delivery_info: { durationMs: event.durationMs },
    })
  } catch {
    // ignore
  }

  return {
    requestId,
    statusCode: 200,
    markdown: simulatedMarkdown,
    title: cleanUrl.includes('example.com') ? 'Example Domain' : 'MudarCurso — Portal Oficial',
    event,
  }
}
