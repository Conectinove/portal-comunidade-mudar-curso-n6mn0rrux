import pb from '@/lib/pocketbase/client'
import {
  ThematicSeriesRecord,
  CreateThematicSeriesPayload,
  GenerateSeriesAiParams,
  SeriesArticleItem,
} from '@/types/thematicSeries'
import { generateImage } from '@/lib/proceduralImageGenerator'
import { createPost } from '@/services/community'
import { PostRecord } from '@/types/community'

export const SERIES_GRADIENTS = [
  {
    id: 0,
    name: 'Vermelho / Coral',
    badgeClass: 'bg-rose-500/90 text-white',
    style: 'linear-gradient(135deg, #475569 0%, #334155 100%)',
    cssClass: 'from-slate-700 via-slate-800 to-slate-900',
    swatchColor: '#475569',
  },
  {
    id: 1,
    name: 'Lilás / Lavanda',
    badgeClass: 'bg-purple-500/90 text-white',
    style: 'linear-gradient(135deg, #c084fc 0%, #a855f7 100%)',
    cssClass: 'from-purple-400 to-purple-600',
    swatchColor: '#c084fc',
  },
  {
    id: 2,
    name: 'Roxo / Violeta',
    badgeClass: 'bg-violet-600/90 text-white',
    style: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
    cssClass: 'from-violet-500 to-indigo-600',
    swatchColor: '#8b5cf6',
  },
  {
    id: 3,
    name: 'Teal / Verde Esmeralda',
    badgeClass: 'bg-emerald-600/90 text-white',
    style: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)',
    cssClass: 'from-teal-500 to-emerald-700',
    swatchColor: '#14b8a6',
  },
  {
    id: 4,
    name: 'Âmbar / Laranja Solar',
    badgeClass: 'bg-amber-500/90 text-white',
    style: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
    cssClass: 'from-amber-400 to-orange-600',
    swatchColor: '#f59e0b',
  },
]

export const SERIES_CATEGORIES = [
  { id: 'todos', label: 'Todos os temas' },
  { id: 'tendencias', label: 'Tendências' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'design', label: 'Design' },
  { id: 'negocios', label: 'Negócios' },
  { id: 'ia', label: 'Inteligência Artificial' },
  { id: 'softskills', label: 'Soft Skills' },
]

export const SERIES_LEVELS = [
  { id: 'todos', label: 'Todos os níveis' },
  { id: 'iniciante', label: 'Iniciante' },
  { id: 'intermediario', label: 'Intermediário' },
  { id: 'avancado', label: 'Avançado' },
]

export function getSeriesImageUrl(series: ThematicSeriesRecord): string | null {
  if (!series.image) return null
  return pb.files.getURL(series, series.image)
}

/**
 * Listagem de séries temáticas
 */
export async function listThematicSeries(params?: {
  category?: string
  level?: string
  onlyPublished?: boolean
}): Promise<ThematicSeriesRecord[]> {
  const filters: string[] = []

  if (params?.onlyPublished) {
    filters.push('published = true')
  }

  if (params?.category && params.category !== 'todos') {
    filters.push(`category = "${params.category}"`)
  }

  if (params?.level && params.level !== 'todos') {
    filters.push(`(level = "${params.level}" || level = "todos")`)
  }

  try {
    const list = await pb.collection('thematic_series').getFullList<ThematicSeriesRecord>({
      filter: filters.join(' && '),
      sort: '-featured,order,created',
      requestKey: null,
    })
    return list
  } catch (err) {
    console.warn('Erro ao listar thematic_series:', err)
    return []
  }
}

/**
 * Buscar uma série temática pelo ID
 */
export async function getThematicSeriesById(id: string): Promise<ThematicSeriesRecord | null> {
  try {
    return await pb.collection('thematic_series').getOne<ThematicSeriesRecord>(id)
  } catch {
    return null
  }
}

/**
 * Criar nova série temática (com suporte a upload de imagem)
 */
export async function createThematicSeries(
  payload: CreateThematicSeriesPayload,
): Promise<ThematicSeriesRecord> {
  const formData = new FormData()
  formData.append('title', payload.title)
  if (payload.subtitle) formData.append('subtitle', payload.subtitle)
  if (payload.badge) formData.append('badge', payload.badge)
  if (payload.icon) formData.append('icon', payload.icon)
  if (payload.category) formData.append('category', payload.category)
  if (payload.level) formData.append('level', payload.level)
  if (payload.gradient !== undefined) formData.append('gradient', String(payload.gradient))
  formData.append('featured', String(Boolean(payload.featured)))
  if (payload.articles) formData.append('articles', JSON.stringify(payload.articles))
  if (payload.cta) formData.append('cta', JSON.stringify(payload.cta))
  if (payload.course_id) formData.append('course_id', payload.course_id)
  if (payload.order !== undefined) formData.append('order', String(payload.order))
  formData.append('published', String(payload.published ?? true))

  if (payload.image) {
    formData.append('image', payload.image)
  }

  return pb.collection('thematic_series').create<ThematicSeriesRecord>(formData)
}

/**
 * Atualizar série temática existente
 */
export async function updateThematicSeries(
  id: string,
  payload: Partial<CreateThematicSeriesPayload>,
): Promise<ThematicSeriesRecord> {
  const formData = new FormData()
  if (payload.title !== undefined) formData.append('title', payload.title)
  if (payload.subtitle !== undefined) formData.append('subtitle', payload.subtitle)
  if (payload.badge !== undefined) formData.append('badge', payload.badge)
  if (payload.icon !== undefined) formData.append('icon', payload.icon)
  if (payload.category !== undefined) formData.append('category', payload.category)
  if (payload.level !== undefined) formData.append('level', payload.level)
  if (payload.gradient !== undefined) formData.append('gradient', String(payload.gradient))
  if (payload.featured !== undefined) formData.append('featured', String(payload.featured))
  if (payload.articles !== undefined) formData.append('articles', JSON.stringify(payload.articles))
  if (payload.cta !== undefined) formData.append('cta', JSON.stringify(payload.cta))
  if (payload.course_id !== undefined) formData.append('course_id', payload.course_id)
  if (payload.order !== undefined) formData.append('order', String(payload.order))
  if (payload.published !== undefined) formData.append('published', String(payload.published))

  if (payload.image instanceof File) {
    formData.append('image', payload.image)
  }

  return pb.collection('thematic_series').update<ThematicSeriesRecord>(id, formData)
}

/**
 * Alternar status de publicação da série temática (publicar / despublicar)
 */
export async function togglePublishThematicSeries(
  id: string,
  published: boolean,
): Promise<ThematicSeriesRecord> {
  return pb.collection('thematic_series').update<ThematicSeriesRecord>(id, { published })
}

/**
 * Excluir série temática
 */
export async function deleteThematicSeries(id: string): Promise<boolean> {
  return pb.collection('thematic_series').delete(id)
}

/**
 * Gerador de IA Local (sem API externa):
 * Gera título, subtítulo e N artigos curados com títulos e resumos coerentes
 * baseados no tema, público-alvo, tom, nível e categoria.
 */
export function generateLocalSeriesSkeleton(params: GenerateSeriesAiParams): {
  title: string
  subtitle: string
  badge: string
  icon: string
  category: string
  level: string
  gradient: number
  featured: boolean
  articles: SeriesArticleItem[]
  cta: { text: string; link: string }
} {
  const theme = (params.theme || '').trim() || 'Nova Trilha Profissional'
  const count = Math.min(Math.max(params.articlesCount || 5, 2), 10)
  const category = params.category || 'tendencias'
  const level = params.level || 'todos'

  // Determinar ícone e gradiente baseados no tema / categoria
  let icon = 'Sparkles'
  let gradient = 2
  let badge = '✨ TENDÊNCIA 2026'

  const lowerTheme = theme.toLowerCase()
  if (/tech|tecnologia|program|dev|código|software/i.test(lowerTheme)) {
    icon = 'Cpu'
    gradient = 2
    badge = '🔥 SÉRIE TECH'
  } else if (/marketing|vendas|tráfego|conteúdo|copy/i.test(lowerTheme)) {
    icon = 'Megaphone'
    gradient = 3
    badge = '🔥 ALTA CONVERSÃO'
  } else if (/design|ux|ui|figma|arte|criativ/i.test(lowerTheme)) {
    icon = 'PenTool'
    gradient = 1
    badge = '🎨 DESIGN MODERNO'
  } else if (/negócio|empreend|escala|dinheiro|venda/i.test(lowerTheme)) {
    icon = 'Rocket'
    gradient = 2
    badge = '🧭 NEGÓCIOS & ESCALA'
  } else if (/ia|inteligência|prompt|chatgpt|automa/i.test(lowerTheme)) {
    icon = 'Zap'
    gradient = 4
    badge = '⚡ IA APLICADA'
  } else if (/liderança|comunicação|humana|mente|carreira/i.test(lowerTheme)) {
    icon = 'Heart'
    gradient = 0
    badge = '❤️ SOFT SKILLS'
  }

  // Subtítulo contextualizado
  const audience = params.targetAudience?.trim() || 'profissionais e estudantes'
  const tone = params.tone?.trim() || 'prático e inspirador'
  const subtitle = `Guia completo e curado sobre ${theme}, desenhado com foco ${tone} para ${audience}.`

  // Gerar esqueleto de N artigos
  const articleTemplates = [
    {
      t: `1. Fundamentos e Panorama: entendendo ${theme}`,
      s: `Mapeamento das bases essenciais, contexto atual do mercado e o que você precisa dominar primeiro.`,
      d: '6 min',
    },
    {
      t: `2. Ferramentas e Métodos Recomendados para ${theme}`,
      s: `Stack essencial, ferramentas gratuitas e fluxo de trabalho recomendado para obter resultados rápidos.`,
      d: '8 min',
    },
    {
      t: `3. Passo a Passo Prático: do conceito à execução`,
      s: `Roteiro estruturado para aplicar os princípios aprendidos em projetos e demandas reais do seu dia a dia.`,
      d: '10 min',
    },
    {
      t: `4. Erros Comuns e Como Evitá-los ao Praticar ${theme}`,
      s: `As principais armadilhas enfrentadas por profissionais e atalhos para economizar tempo e recursos.`,
      d: '7 min',
    },
    {
      t: `5. Escala, Portfólio e Próximos Passos Profissionais`,
      s: `Como documentar seus aprendizados, mensurar impacto e se destacar no mercado contemporâneo.`,
      d: '9 min',
    },
    {
      t: `6. Estudos de Caso Reais e Referências de Sucesso`,
      s: `Análise detalhada de profissionais e projetos que aplicaram ${theme} com alto retorno.`,
      d: '11 min',
    },
    {
      t: `7. Automação e Otimização Contínua`,
      s: `Como ganhar escala e manter consistência com rotinas bem desenhadas e suporte inteligente.`,
      d: '8 min',
    },
    {
      t: `8. Tendências Futuras e Inovações no Horizonte`,
      s: `O que esperar para os próximos ciclos e como manter suas competências sempre atualizadas.`,
      d: '7 min',
    },
    {
      t: `9. Resolução de Desafios Complexos na Prática`,
      s: `Metodologias ágeis e tomadas de decisão estruturadas para cenários imprevistos.`,
      d: '9 min',
    },
    {
      t: `10. Checklist Final e Plano de Ação em 30 Dias`,
      s: `Plano prático de 4 semanas com metas claras para consolidar seu domínio sobre ${theme}.`,
      d: '12 min',
    },
  ]

  const articles: SeriesArticleItem[] = []
  for (let i = 0; i < count; i++) {
    const tpl = articleTemplates[i % articleTemplates.length]
    const slug = `${theme.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-artigo-${i + 1}`
    articles.push({
      id: `gen-art-${Date.now()}-${i + 1}`,
      title: tpl.t,
      summary: tpl.s,
      slug,
      duration: tpl.d,
      order: i + 1,
    })
  }

  return {
    title: theme,
    subtitle,
    badge,
    icon,
    category,
    level,
    gradient,
    featured: false,
    articles,
    cta: {
      text: `Explorar ${theme}`,
      link: '/comunidade/feed',
    },
  }
}

/**
 * Publicação cruzada: Publica a série (ou um artigo) como POST no Feed da Comunidade
 * com capa procedural gerada automaticamente baseada no tema da série.
 */
export async function publishSeriesToFeed(params: {
  series: ThematicSeriesRecord
  articleId?: string
}): Promise<PostRecord> {
  const { series, articleId } = params

  const targetArticle = articleId
    ? series.articles.find((a) => a.id === articleId)
    : series.articles[0]

  const postTitle = targetArticle
    ? `[Série: ${series.title}] ${targetArticle.title}`
    : `📚 Coleção Curada: ${series.title}`

  const postSubtitle = targetArticle ? targetArticle.summary : series.subtitle

  // Montar conteúdo rico do post
  const articleListText = series.articles
    .map((a, idx) => `${idx + 1}. **${a.title}**\n   ${a.summary} (${a.duration || '5 min'})`)
    .join('\n\n')

  const postContent = `
${postSubtitle}

---

### 📖 Artigos desta Série Temática:

${articleListText}

${series.cta?.link ? `\n👉 Saiba mais: [${series.cta.text || 'Acessar Série'}](${series.cta.link})` : ''}
`.trim()

  // Gerar capa procedural baseada no tema da série
  let coverFile: File | undefined
  try {
    const genImage = await generateImage({
      theme: series.title,
      footer: `Série Temática: ${series.title}`,
      width: 1200,
      height: 630,
    })
    coverFile = genImage.file
  } catch (err) {
    console.warn('Erro ao gerar capa procedural para o post da série:', err)
  }

  // Criar post no Feed reutilizando o serviço existente createPost
  const newPost = await createPost(postContent, coverFile, false, {
    title: postTitle,
    subtitle: postSubtitle,
    summary: postSubtitle.slice(0, 160),
    slug: `serie-${series.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`,
    layout: 'editorial',
  })

  return newPost
}
