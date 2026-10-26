export type PopupTriggerType = 'exit_intent' | 'delay' | 'scroll'
export type PopupFrequencyType = 'once_per_visitor' | 'every_visit'
export type LeadChannelType = 'email' | 'whatsapp'
export type LeadSourceType = 'faixa' | 'popup' | 'checkout' | 'rodape' | 'outros'

export interface LeadCaptureSettingsRecord {
  id: string
  created?: string
  updated?: string

  // Faixa de Newsletter
  band_enabled: boolean
  band_routes: string[]
  band_title: string
  band_subtitle: string
  band_button_text: string

  // Popup Modal
  popup_enabled: boolean
  popup_routes: string[]
  popup_trigger: PopupTriggerType
  popup_delay_seconds: number
  popup_scroll_percent: number
  popup_frequency: PopupFrequencyType
  popup_badge: string
  popup_title: string
  popup_subtitle: string
  popup_card_label: string
  popup_card_title: string
  popup_button_text: string
}

export interface NewsletterLeadRecord {
  id: string
  created: string
  updated: string
  name?: string
  email: string
  whatsapp?: string
  channel?: LeadChannelType
  area_interesse?: string
  source: LeadSourceType
  page?: string
  referrer?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  utm_term?: string
  utm_content?: string
}

export interface CreateLeadPayload {
  name?: string
  email: string
  whatsapp?: string
  channel?: LeadChannelType
  area_interesse?: string
  source: LeadSourceType
  page?: string
}

export const AVAILABLE_PUBLIC_ROUTES = [
  { path: '/catalogo', label: 'Catálogo de Cursos (/catalogo)' },
  { path: '/comunidade', label: 'Home Comunidade (/comunidade)' },
  { path: '/comunidade/feed', label: 'Feed da Comunidade (/comunidade/feed)' },
  { path: '/cursos/:slug', label: 'Landing Pages de Cursos (/cursos/:slug)' },
  { path: '/curso/serpro', label: 'Formação SERPRÓ Planner 360 (/curso/serpro)' },
  { path: '/lp/:slug', label: 'Landing Pages Promocionais (/lp/:slug)' },
  { path: '/portfolio/:username', label: 'Portfólios Públicos de Alunos (/portfolio/:username)' },
  { path: '/comunidade/carreiras', label: 'Profissões e Carreiras (/comunidade/carreiras)' },
  { path: '/comunidade/simulado', label: 'Simulados & Quizzes (/comunidade/simulado)' },
  { path: '/comunidade/materiais', label: 'Materiais de Apoio (/comunidade/materiais)' },
  { path: '/p/:slug', label: 'Posts Públicos do Blog (/p/:slug)' },
]
