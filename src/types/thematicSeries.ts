export interface SeriesArticleItem {
  id: string
  title: string
  summary: string
  slug: string
  duration?: string
  order: number
}

export interface SeriesCtaConfig {
  text: string
  link: string
}

export type SeriesCategory =
  | 'todos'
  | 'tendencias'
  | 'marketing'
  | 'design'
  | 'negocios'
  | 'ia'
  | 'softskills'
  | string

export type SeriesLevel = 'todos' | 'iniciante' | 'intermediario' | 'avancado' | string

export interface ThematicSeriesRecord {
  id: string
  title: string
  subtitle: string
  badge: string
  icon: string // Lucide icon name, ex: 'Sparkles', 'Cpu', 'Megaphone', 'PenTool', 'Rocket', 'Zap', 'Heart'
  category: string
  level: string
  gradient: number // 0: Coral/Vermelho, 1: Lilás, 2: Roxo/Violeta, 3: Teal/Verde, 4: Âmbar/Laranja
  featured: boolean
  articles: SeriesArticleItem[]
  cta?: SeriesCtaConfig
  image?: string
  course_id?: string
  order?: number
  published: boolean
  created: string
  updated: string
}

export interface CreateThematicSeriesPayload {
  title: string
  subtitle?: string
  badge?: string
  icon?: string
  category?: string
  level?: string
  gradient?: number
  featured?: boolean
  articles?: SeriesArticleItem[]
  cta?: SeriesCtaConfig
  course_id?: string
  order?: number
  published?: boolean
  image?: File
}

export interface GenerateSeriesAiParams {
  theme: string
  targetAudience?: string
  tone?: string
  level?: string
  category?: string
  articlesCount?: number
}
