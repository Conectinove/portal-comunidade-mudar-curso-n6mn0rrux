import pb from '@/lib/pocketbase/client'

export interface TypingLabCustomizationConfig {
  // Aba 1: Geral
  portal_name: string
  portal_description: string
  tagline: string
  welcome_message: string
  contact_email: string
  contact_whatsapp: string
  maintenance_mode: boolean

  // Aba 2: Pedagógico
  grading_system: 'percentual' | 'pontos_10' | 'conceito'
  min_grade_pass: number
  quiz_max_attempts: number
  attendance_required: boolean
  min_attendance_pct: number
  auto_certificate_enabled: boolean
  auto_certificate_min_progress: number
  sequential_modules_locked: boolean
  drip_content_enabled: boolean

  // Aba 3: Módulos do Portal
  modules_active: {
    typing_lab: boolean
    quizzes: boolean
    certificates: boolean
    gamification: boolean
    community: boolean
    forum: boolean
    reports: boolean
    ranking: boolean
    playbook: boolean
  }

  // Aba 4: Integrações (IDs persistidos)
  integration_whatsapp_suri_endpoint: string
  integration_whatsapp_suri_token: string
  integration_email_sender: string
  integration_ga4_id: string
  integration_meta_pixel_id: string

  // Aba 5: SEO
  seo_meta_title: string
  seo_meta_description: string
  seo_keywords: string
  seo_canonical_url: string
  seo_og_image: string
  seo_published: boolean
  seo_featured: boolean
  seo_noindex: boolean

  // Aba 6: Embed
  embed_allow_iframe: boolean
  embed_theme: 'dark' | 'light' | 'auto'

  // Aba 8: Subdomínio
  custom_subdomain: string

  // Aba 9: Aparência & Regras (existente)
  accent_color: string
  default_keyboard_layout: 'ABNT2' | 'US'
  default_session_duration: number
  show_keyboard_default: boolean
  highlight_next_key_default: boolean
  live_wpm_default: boolean
  backspace_penalty_default: boolean

  // Aba Mecânicos Avançados & Motor de Treino
  mechanics: {
    combo_multiplier_enabled: boolean
    accuracy_penalty_hearts_enabled: boolean
    hard_words_mode_enabled: boolean
    rhythm_metronome_enabled: boolean
    zombie_pressure_enabled: boolean
    speed_curve_enabled: boolean
    achilles_heel_keys_enabled: boolean
    base_xp_per_session: number
    target_wpm_default: number
    initial_hearts_count: number
    rhythm_target_bpm: number
  }

  // Aba 10: Lições & Conteúdo (existente)
  lessons_override: Array<{
    id: string
    title: string
    category: string
    program_name: string
    level: string
    min_wpm: number
    min_accuracy: number
    visible: boolean
    order: number
  }>

  // Aba 11: Textos & Identidade (existente)
  hero_title: string
  hero_badge: string
  hero_description: string
  motivational_quote: string
  help_card_title: string
  help_card_text: string
}

export const DEFAULT_TYPING_LAB_CUSTOMIZATION: TypingLabCustomizationConfig = {
  // Geral
  portal_name: 'Typing Lab · MudarCurso',
  portal_description:
    'Treinamento profissional de digitação, ritmo e precisão para estudantes e profissionais.',
  tagline: 'Fluência no teclado que se converte em velocidade real de trabalho',
  welcome_message:
    'Bem-vindo ao Laboratório de Digitação! Posicione os dedos na linha guia e inicie sua prática diária.',
  contact_email: 'contato@mudarcurso.com.br',
  contact_whatsapp: '5569992680811',
  maintenance_mode: false,

  // Pedagógico
  grading_system: 'percentual',
  min_grade_pass: 70,
  quiz_max_attempts: 3,
  attendance_required: true,
  min_attendance_pct: 75,
  auto_certificate_enabled: true,
  auto_certificate_min_progress: 100,
  sequential_modules_locked: true,
  drip_content_enabled: false,

  // Módulos
  modules_active: {
    typing_lab: true,
    quizzes: true,
    certificates: true,
    gamification: true,
    community: true,
    forum: true,
    reports: true,
    ranking: true,
    playbook: true,
  },

  // Integrações
  integration_whatsapp_suri_endpoint:
    'https://portal-comunidade-mudar-curso-93990.shrd03.internal.goskip.dev/backend/v1/suri/webhook',
  integration_whatsapp_suri_token: '',
  integration_email_sender: 'notificacoes@mudarcurso.com.br',
  integration_ga4_id: 'G-TYPINGLAB01',
  integration_meta_pixel_id: '',

  // SEO
  seo_meta_title: 'Typing Lab | Treinador Profissional de Digitação WPM',
  seo_meta_description:
    'Pratique digitação rápida e aumente seu WPM com métricas precisas em tempo real, teclado ABNT2 e certificação oficial.',
  seo_keywords:
    'digitacao, typing lab, wpm, teclado abnt2, velocidade de digitação, teste de digitação',
  seo_canonical_url: 'https://mudarcurso.com.br/typing-lab',
  seo_og_image: 'https://img.usecurling.com/p/1200/630?q=typing%20keyboard%20laptop',
  seo_published: true,
  seo_featured: true,
  seo_noindex: false,

  // Embed
  embed_allow_iframe: true,
  embed_theme: 'auto',

  // Subdomínio
  custom_subdomain: 'lab.mudarcurso.com.br',

  // Aparência & Regras
  accent_color: '#8b5cf6',
  default_keyboard_layout: 'ABNT2',
  default_session_duration: 60,
  show_keyboard_default: true,
  highlight_next_key_default: true,
  live_wpm_default: true,
  backspace_penalty_default: true,

  // Mecânicos Avançados & Motor de Treino
  mechanics: {
    combo_multiplier_enabled: true,
    accuracy_penalty_hearts_enabled: true,
    hard_words_mode_enabled: true,
    rhythm_metronome_enabled: true,
    zombie_pressure_enabled: true,
    speed_curve_enabled: true,
    achilles_heel_keys_enabled: true,
    base_xp_per_session: 35,
    target_wpm_default: 55,
    initial_hearts_count: 5,
    rhythm_target_bpm: 60,
  },

  // Lições
  lessons_override: [],

  // Textos & Identidade
  hero_title: 'Lab de Digitação',
  hero_badge: 'CtLabs',
  hero_description:
    'Transforme fluência no teclado em rendimento real. Prática orientada, medição precisa de WPM em tempo real e evolução contínua da sua digitação profissional.',
  motivational_quote: 'Constância desenvolve maestria · +35 XP por sessão concluída',
  help_card_title: 'Precisa de ajuda?',
  help_card_text:
    'Posicione os dedos na Linha Guia (ASDF / JKLÇ), mantenha postura ereta e pratique 15 minutos ao dia. Se tiver dúvidas sobre os exercícios ou quiser apoio pedagógico, explore os canais da comunidade.',
}

const SETTING_KEY = 'typing_lab_customization'

/**
 * Carrega a customização avançada do Typing Lab do app_settings ou localStorage.
 */
export async function getTypingLabCustomization(): Promise<TypingLabCustomizationConfig> {
  try {
    const rec = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })
      .catch(() => null)

    if (rec && rec.value_text) {
      const parsed = JSON.parse(rec.value_text)
      return {
        ...DEFAULT_TYPING_LAB_CUSTOMIZATION,
        ...parsed,
        modules_active: {
          ...DEFAULT_TYPING_LAB_CUSTOMIZATION.modules_active,
          ...(parsed.modules_active || {}),
        },
        mechanics: {
          ...DEFAULT_TYPING_LAB_CUSTOMIZATION.mechanics,
          ...(parsed.mechanics || {}),
        },
      }
    }
  } catch (err) {
    console.warn('[typingLabCustomizationService] Erro ao carregar de app_settings:', err)
  }

  try {
    const cached = localStorage.getItem(SETTING_KEY)
    if (cached) {
      const parsed = JSON.parse(cached)
      return {
        ...DEFAULT_TYPING_LAB_CUSTOMIZATION,
        ...parsed,
        modules_active: {
          ...DEFAULT_TYPING_LAB_CUSTOMIZATION.modules_active,
          ...(parsed.modules_active || {}),
        },
        mechanics: {
          ...DEFAULT_TYPING_LAB_CUSTOMIZATION.mechanics,
          ...(parsed.mechanics || {}),
        },
      }
    }
  } catch {
    /* ignore */
  }

  return { ...DEFAULT_TYPING_LAB_CUSTOMIZATION }
}

/**
 * Salva a customização avançada do Typing Lab em app_settings para toda a plataforma.
 */
export async function saveTypingLabCustomization(
  config: TypingLabCustomizationConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  try {
    localStorage.setItem(SETTING_KEY, JSON.stringify(config))
  } catch {
    /* ignore */
  }

  let persistedInCloud = false
  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })
      .catch(() => null)

    const payload = {
      key: SETTING_KEY,
      value_bool: !config.maintenance_mode,
      value_text: JSON.stringify(config),
      description: 'Personalização Avançada do Typing Lab 11 Abas (Admin Master)',
    }

    if (existing) {
      await pb.collection('app_settings').update(existing.id, payload)
    } else {
      await pb.collection('app_settings').create(payload)
    }
    persistedInCloud = true
  } catch (err) {
    console.warn('[typingLabCustomizationService] Erro ao persistir em app_settings:', err)
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('typing-lab:customization-updated', {
        detail: config,
      }),
    )
  }

  return { success: true, persistedInCloud }
}
