// src/types/landingPages.ts

export type LandingPageType = 'personalizada' | 'vendas' | 'leads' | 'webinar'
export type LandingPageStatus = 'rascunho' | 'publicada'

export interface LandingHeroConfig {
  headline: string
  subheadline: string
  cta_text: string
  cta_url?: string
  badge?: string
  hero_image?: string
}

export interface LandingLeadsConfig {
  form_title: string
  form_subtitle: string
  button_text: string
  fields: Array<'nome' | 'email' | 'whatsapp'>
  success_message: string
}

export interface LandingPagamentoConfig {
  price_display: string
  checkout_url?: string
  garantia_dias?: number
  parcelamento?: string
}

export interface LandingBenefitItem {
  icon: string
  title: string
  desc: string
}

export interface LandingTestimonialItem {
  name: string
  role: string
  text: string
  avatar?: string
}

export interface LandingVisualConfig {
  show_hero: boolean
  show_benefits: boolean
  show_testimonials: boolean
  show_form: boolean
  show_faq: boolean
  benefits: LandingBenefitItem[]
  testimonials: LandingTestimonialItem[]
}

export interface LandingTemaConfig {
  primaryColor: string
  accentColor: string
  fontFamily: string
  darkMode: boolean
}

export interface LandingHtmlConfig {
  custom_head: string
  custom_css: string
  custom_body: string
}

export interface LandingSeoConfig {
  keywords: string[]
  metaTitle: string
  metaDescription: string
  ogImage: string
}

export interface LandingAbVariant {
  id: string
  name: string
  headline: string
  cta_text: string
  traffic_percent: number
}

export interface LandingAbTestConfig {
  enabled: boolean
  variants: LandingAbVariant[]
}

export interface LandingEmbedItem {
  id: string
  titulo: string
  codigo: string
  posicao: 'top' | 'middle' | 'bottom'
}

export interface LandingPageConfig {
  hero: LandingHeroConfig
  leads: LandingLeadsConfig
  pagamento: LandingPagamentoConfig
  visual: LandingVisualConfig
  tema: LandingTemaConfig
  html: LandingHtmlConfig
  seo: LandingSeoConfig
  ab_test: LandingAbTestConfig
  embeds: LandingEmbedItem[]
}

export interface LandingPageRecord {
  id: string
  nome: string
  slug: string
  tipo: LandingPageType
  curso_id?: string
  status: LandingPageStatus
  config: LandingPageConfig
  views_count?: number
  leads_count?: number
  clicks_count?: number
  owner?: string
  created: string
  updated: string
  expand?: {
    owner?: {
      id: string
      name: string
      email: string
    }
  }
}

export interface LandingLeadRecord {
  id: string
  landing: string
  nome: string
  email: string
  whatsapp?: string
  origem?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  metadata?: Record<string, unknown>
  created: string
  updated: string
}

export interface FollowupEmailItem {
  delay_days: number
  etapa: string
  assunto: string
  preview: string
  corpo: string
  cta_text: string
  cta_url?: string
  horario_sugerido?: string
}

export interface FollowupSequenceRecord {
  id: string
  landing: string
  segmento: string
  ativo: boolean
  emails: FollowupEmailItem[]
  stats?: {
    enviados?: number
    abertos?: number
    clicados?: number
  }
  created: string
  updated: string
}

export interface SeoAiResponse {
  success: boolean
  topic: string
  keywords: string[]
  metaTitle: string
  metaDescription: string
  ogImagePrompt: string
}
