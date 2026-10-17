import pb from '@/lib/pocketbase/client'

export interface HomePageSectionItem {
  id: string
  num: number
  emoji: string
  title: string
  tipo: 'Nativa' | 'Custom'
  description: string
  status: 'Publicada' | 'Rascunho'
  variante: string
  categoria: 'ESTRUTURA' | 'CONTEÚDO' | 'CUSTOM'
  url?: string
  order: number
}

export interface HomePageSeoConfig {
  title: string
  description: string
  tags: string
}

export interface SectionTemplateItem {
  id: string
  emoji: string
  title: string
  description: string
  categoria: 'ESTRUTURA' | 'CONTEÚDO'
  defaultVariante: string
  url?: string
}

export interface LoginCardItem {
  id: string
  title: string
  subtitle: string
  badge: string
  icon: string
  imageUrl?: string
}

export interface HistoriaItem {
  id: string
  nome: string
  curso: string
  cidade: string
  depoimento: string
  fotoUrl?: string
  salarioAntes?: string
  salarioDepois?: string
}

export const TEMPLATES_NATIVOS_MUDARCURSO: SectionTemplateItem[] = [
  // ESTRUTURA (5 templates conforme captura)
  {
    id: 'tpl-hero-marca',
    emoji: '🚀',
    title: 'Hero Principal (Marca)',
    description: 'Hero da marca com mesh roxo, CTA duplo e selos de confiança',
    categoria: 'ESTRUTURA',
    defaultVariante: 'Editorial minimalista',
  },
  {
    id: 'tpl-hero-criativas',
    emoji: '🎨',
    title: 'Hero Carreiras Criativas',
    description: 'Hero editorial com foco em carreiras criativas',
    categoria: 'ESTRUTURA',
    defaultVariante: 'Editorial minimalista',
  },
  {
    id: 'tpl-banner-promo',
    emoji: '🔥',
    title: 'Banner Promo',
    description: 'Faixa promocional reutilizável (cupom, desconto, urgência)',
    categoria: 'ESTRUTURA',
    defaultVariante: 'Banner fixo no topo',
  },
  {
    id: 'tpl-teste-vocacional-cta',
    emoji: '🧭',
    title: 'Teste Vocacional (CTA)',
    description: 'Bloco bento linkando o /quiz-carreira',
    categoria: 'ESTRUTURA',
    defaultVariante: 'Bento card em destaque',
    url: '/quiz-carreira',
  },
  {
    id: 'tpl-diferenciais-bento',
    emoji: '💎',
    title: 'Diferenciais (Bento)',
    description: 'Grid bento com diferenciais da plataforma',
    categoria: 'ESTRUTURA',
    defaultVariante: 'Grid bento moderno',
  },
  // CONTEÚDO (9 + adicionais = 18 templates no grupo Conteúdo e outros para fechar os 23 nativos)
  {
    id: 'tpl-como-funciona',
    emoji: '⚡',
    title: 'Como funciona',
    description: 'Do cadastro ao certificado em 4 passos interativos',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Passo a passo com timeline',
  },
  {
    id: 'tpl-cursos-destaque',
    emoji: '🎓',
    title: 'Cursos em destaque',
    description: 'Vitrine dinâmica de cursos mais procurados com dados do catálogo',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Carrossel em cards modernos',
  },
  {
    id: 'tpl-descubra-carreiras',
    emoji: '🧭',
    title: 'Descubra carreiras',
    description: 'Exploração das 101 profissões do futuro e trilhas em alta',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Grid interativo com filtros',
  },
  {
    id: 'tpl-depoimentos',
    emoji: '💬',
    title: 'Depoimentos',
    description: 'Avaliações reais de alunos com notas e histórias de aprovação',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Grid de 3 colunas',
  },
  {
    id: 'tpl-mudarcurso-numeros',
    emoji: '📊',
    title: 'Mudarcurso em números',
    description: 'Métricas de impacto: alunos formados, certificados emitidos e polos',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Contadores com gradiente violeta',
  },
  {
    id: 'tpl-por-que-escolher',
    emoji: '✨',
    title: 'Por que escolher a MudarCurso?',
    description: 'Diferenciais do Método SERPRÓ Conectinove e suporte humanizado',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Lista com ícones ilustrados',
  },
  {
    id: 'tpl-pronto-mudar-curso',
    emoji: '🎯',
    title: 'Pronto para mudar de curso?',
    description: 'CTA final de fechamento e matrícula facilitada com garantia',
    categoria: 'ESTRUTURA',
    defaultVariante: 'CTA padrão',
  },
  {
    id: 'tpl-newsletter',
    emoji: '📩',
    title: 'Newsletter',
    description: 'Faixa de captura de e-mails para dicas e promoções de cursos',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Faixa com campo direto',
  },
  {
    id: 'tpl-cursos-da-semana',
    emoji: '⭐',
    title: 'Cursos da semana',
    description: 'Seleção especial curada pelo time pedagógico semanalmente',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Tabela compacta',
  },
  {
    id: 'tpl-leaderboard',
    emoji: '🏆',
    title: 'Leaderboard',
    description: 'Ranking público de estudantes com maiores pontuações e XP',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Top 5 com avatares',
  },
  {
    id: 'tpl-materiais-gratuitos',
    emoji: '📚',
    title: 'Materiais gratuitos',
    description: 'E-books, apostilas e modelos prontos para download imediato',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Cards com botão de download',
  },
  {
    id: 'tpl-autenticacao-pronta',
    emoji: '🔐',
    title: 'Autenticação Pronta para Uso',
    description: 'Bloco rápido de login e acesso ao portal do aluno e turmas',
    categoria: 'ESTRUTURA',
    defaultVariante: 'Card flutuante',
  },
  {
    id: 'tpl-para-educadores',
    emoji: '👨‍🏫',
    title: 'Para educadores / Para empresas / Para jovens',
    description: 'Segmentação de soluções para escolas, empresas e jovens aprendizes',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Abas segmentadas',
  },
  {
    id: 'tpl-promocao-destaque',
    emoji: '🏷️',
    title: 'Promoção em destaque',
    description: 'Contador regressivo e oferta por tempo limitado para matrículas',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Timer com badge promocional',
  },
  {
    id: 'tpl-ultimas-noticias',
    emoji: '📰',
    title: 'Últimas notícias',
    description: 'Posts do blog oficial e novidades do mercado de trabalho',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Lista editorial',
  },
  {
    id: 'tpl-vantagens-mercado',
    emoji: '💼',
    title: 'Vantagens de mercado',
    description: 'Comparativo de empregabilidade e salários de profissionais qualificados',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Comparativo lado a lado',
  },
  {
    id: 'tpl-grade-modular',
    emoji: '🧩',
    title: 'Grade Modular Interativa',
    description: 'Módulos pedagógicos com prévias de aulas práticas e exercícios',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Acordeão dinâmico',
  },
  {
    id: 'tpl-faq-oficial',
    emoji: '❓',
    title: 'Perguntas Frequentes (FAQ)',
    description: 'Respostas para dúvidas comuns sobre certificados, aulas ao vivo e pagamentos',
    categoria: 'CONTEÚDO',
    defaultVariante: 'Acordeão em 2 colunas',
  },
]

export const DEFAULT_SEO_CONFIG: HomePageSeoConfig = {
  title: 'MudarCurso —',
  description:
    'Cursos profissionalizantes SERPRÓ com turmas ao vivo, gravações, material prático e certificado. Web Design, Programação, Excel e mais. Inscreva-se.',
  tags: 'Cursos SERPRÓ, Cursos Profissionalizantes, Aulas ao Vivo, Curso com Certificado, Web Designer, Programação, Excel, Designer Gráfico, Preparatório Bancário, Rolim de Moura, MudarCurso, Conectinove',
}

const SETTING_KEY_SECTIONS = 'home_sections_config'
const SETTING_KEY_SEO = 'home_seo_settings'
const SETTING_KEY_LOGIN_CARDS = 'home_login_cards_settings'
const SETTING_KEY_HISTORIAS = 'home_historias_settings'

export const DEFAULT_LOGIN_CARDS: LoginCardItem[] = [
  {
    id: 'card-1',
    title: 'Aulas ao Vivo & Interativas',
    subtitle:
      'Conecte-se com professores do Método SERPRÓ Conectinove e tire dúvidas em tempo real.',
    badge: 'SERPRÓ 360',
    icon: '🚀',
    imageUrl: 'https://img.usecurling.com/p/600/400?q=classroom+learning',
  },
  {
    id: 'card-2',
    title: 'Certificados Válidos em Todo o Brasil',
    subtitle: 'Emissão ágil com QR Code verificador e registro de horas complementares.',
    badge: 'Reconhecido',
    icon: '📜',
    imageUrl: 'https://img.usecurling.com/p/600/400?q=certificate+graduation',
  },
  {
    id: 'card-3',
    title: 'Comunidade & Duelos de XP',
    subtitle:
      'Ganhe pontos, suba no ranking semanal e troque conquistas por recompensas exclusivas.',
    badge: 'Gamificação',
    icon: '🏆',
    imageUrl: 'https://img.usecurling.com/p/600/400?q=team+community',
  },
]

export const DEFAULT_HISTORIAS: HistoriaItem[] = [
  {
    id: 'hist-1',
    nome: 'Janete Silva',
    curso: 'Informática Essencial Completa',
    cidade: 'Rolim de Moura / RO',
    depoimento:
      'Consegui meu primeiro emprego no escritório depois de dominar Excel e rotinas administrativas no Método SERPRÓ. Mudou completamente a renda da minha família!',
    salarioAntes: 'Sem renda fixa',
    salarioDepois: 'R$ 2.400 / mês',
    fotoUrl: 'https://img.usecurling.com/ppl/medium?gender=female&seed=101',
  },
  {
    id: 'hist-2',
    nome: 'Carlos Eduardo',
    curso: 'Web Design & Front-end Moderno',
    cidade: 'Cacoal / RO',
    depoimento:
      'Comecei do absoluto zero e criei portfólio já nas primeiras semanas. Hoje atuo como freelancer criando sites comerciais para empresas de todo o estado.',
    salarioAntes: 'R$ 1.320 / mês',
    salarioDepois: 'R$ 4.200 / mês',
    fotoUrl: 'https://img.usecurling.com/ppl/medium?gender=male&seed=202',
  },
  {
    id: 'hist-3',
    nome: 'Mariana Costa',
    curso: 'Design Gráfico Comercial',
    cidade: 'Ji-Paraná / RO',
    depoimento:
      'O suporte dos professores e a comunidade me deram a segurança que faltava. Em 3 meses já estava com clientes fixos de social media.',
    salarioAntes: 'R$ 1.200 / mês',
    salarioDepois: 'R$ 3.800 / mês',
    fotoUrl: 'https://img.usecurling.com/ppl/medium?gender=female&seed=303',
  },
]

/**
 * Obtém os cards do login configurados
 */
export async function getHomePageLoginCards(): Promise<LoginCardItem[]> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_LOGIN_CARDS}'`)
    if (record && record.value_text) {
      const parsed = JSON.parse(record.value_text)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch (err) {
    console.warn('[homePageService] Usando fallback local para cards do login:', err)
  }
  return DEFAULT_LOGIN_CARDS
}

/**
 * Salva os cards do login no PocketBase
 */
export async function saveHomePageLoginCards(cards: LoginCardItem[]): Promise<boolean> {
  try {
    let existing: any = null
    try {
      existing = await pb
        .collection('app_settings')
        .getFirstListItem(`key = '${SETTING_KEY_LOGIN_CARDS}'`)
    } catch {
      existing = null
    }

    const payload = JSON.stringify(cards)
    if (existing?.id) {
      await pb.collection('app_settings').update(existing.id, {
        value_text: payload,
        value_bool: true,
      })
    } else {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_LOGIN_CARDS,
        value_bool: true,
        value_text: payload,
        description: 'Cards visuais e textos exibidos na tela de login e boas-vindas do portal',
      })
    }
    return true
  } catch (err) {
    console.error('[homePageService] Erro ao salvar cards do login:', err)
    throw err
  }
}

/**
 * Obtém as histórias de sucesso configuradas
 */
export async function getHomePageHistorias(): Promise<HistoriaItem[]> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_HISTORIAS}'`)
    if (record && record.value_text) {
      const parsed = JSON.parse(record.value_text)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch (err) {
    console.warn('[homePageService] Usando fallback local para histórias:', err)
  }
  return DEFAULT_HISTORIAS
}

/**
 * Salva as histórias no PocketBase
 */
export async function saveHomePageHistorias(historias: HistoriaItem[]): Promise<boolean> {
  try {
    let existing: any = null
    try {
      existing = await pb
        .collection('app_settings')
        .getFirstListItem(`key = '${SETTING_KEY_HISTORIAS}'`)
    } catch {
      existing = null
    }

    const payload = JSON.stringify(historias)
    if (existing?.id) {
      await pb.collection('app_settings').update(existing.id, {
        value_text: payload,
        value_bool: true,
      })
    } else {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_HISTORIAS,
        value_bool: true,
        value_text: payload,
        description: 'Histórias de sucesso, fotos e depoimentos de alunos da Home Page',
      })
    }
    return true
  } catch (err) {
    console.error('[homePageService] Erro ao salvar histórias:', err)
    throw err
  }
}

/**
 * Obtém a lista atual de seções configuradas para a Home Page
 */
export async function getHomePageSections(): Promise<HomePageSectionItem[]> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_SECTIONS}'`)
    if (record && record.value_text) {
      const parsed = JSON.parse(record.value_text)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.sort((a, b) => a.order - b.order)
      }
    }
  } catch (err) {
    console.warn('[homePageService] Usando fallback local para seções:', err)
  }
  return []
}

/**
 * Salva a lista de seções da Home Page no banco de dados
 */
export async function saveHomePageSections(sections: HomePageSectionItem[]): Promise<boolean> {
  try {
    let existing: any = null
    try {
      existing = await pb
        .collection('app_settings')
        .getFirstListItem(`key = '${SETTING_KEY_SECTIONS}'`)
    } catch {
      existing = null
    }

    const payload = JSON.stringify(sections)

    if (existing?.id) {
      await pb.collection('app_settings').update(existing.id, {
        value_text: payload,
        value_bool: true,
      })
    } else {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_SECTIONS,
        value_bool: true,
        value_text: payload,
        description: 'Configuração das 28 seções ativas e rascunhos da Home Page do Portal',
      })
    }
    return true
  } catch (err) {
    console.error('[homePageService] Erro ao salvar seções da home:', err)
    throw err
  }
}

/**
 * Obtém os dados de SEO configurados da Home
 */
export async function getHomePageSeo(): Promise<HomePageSeoConfig> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY_SEO}'`)
    if (record && record.value_text) {
      const parsed = JSON.parse(record.value_text)
      return {
        title: parsed.title || DEFAULT_SEO_CONFIG.title,
        description: parsed.description || DEFAULT_SEO_CONFIG.description,
        tags: parsed.tags || DEFAULT_SEO_CONFIG.tags,
      }
    }
  } catch (err) {
    console.warn('[homePageService] Usando fallback de SEO:', err)
  }
  return DEFAULT_SEO_CONFIG
}

/**
 * Salva os dados de SEO da Home no banco de dados
 */
export async function saveHomePageSeo(config: HomePageSeoConfig): Promise<boolean> {
  try {
    let existing: any = null
    try {
      existing = await pb.collection('app_settings').getFirstListItem(`key = '${SETTING_KEY_SEO}'`)
    } catch {
      existing = null
    }

    const payload = JSON.stringify(config)

    if (existing?.id) {
      await pb.collection('app_settings').update(existing.id, {
        value_text: payload,
        value_bool: true,
      })
    } else {
      await pb.collection('app_settings').create({
        key: SETTING_KEY_SEO,
        value_bool: true,
        value_text: payload,
        description: 'Configurações de SEO e Meta Tags da Home Page Oficial MudarCurso',
      })
    }
    return true
  } catch (err) {
    console.error('[homePageService] Erro ao salvar SEO:', err)
    throw err
  }
}
