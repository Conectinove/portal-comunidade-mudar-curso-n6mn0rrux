import pb from '@/lib/pocketbase/client'

export interface TypingLabCustomizationConfig {
  hero_title: string
  hero_badge: string
  hero_description: string
  motivational_quote: string
  help_card_title: string
  help_card_text: string
  accent_color: string
  default_keyboard_layout: 'ABNT2' | 'US'
  default_session_duration: number
  show_keyboard_default: boolean
  highlight_next_key_default: boolean
  live_wpm_default: boolean
  backspace_penalty_default: boolean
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
}

export const DEFAULT_TYPING_LAB_CUSTOMIZATION: TypingLabCustomizationConfig = {
  hero_title: 'Lab de Digitação',
  hero_badge: 'CtLabs',
  hero_description:
    'Transforme fluência no teclado em rendimento real. Prática orientada, medição precisa de WPM em tempo real e evolução contínua da sua digitação profissional.',
  motivational_quote: 'Constância desenvolve maestria · +35 XP por sessão concluída',
  help_card_title: 'Precisa de ajuda?',
  help_card_text:
    'Posicione os dedos na Linha Guia (ASDF / JKLÇ), mantenha postura ereta e pratique 15 minutos ao dia. Se tiver dúvidas sobre os exercícios ou quiser apoio pedagógico, explore os canais da comunidade.',
  accent_color: '#8b5cf6',
  default_keyboard_layout: 'ABNT2',
  default_session_duration: 60,
  show_keyboard_default: true,
  highlight_next_key_default: true,
  live_wpm_default: true,
  backspace_penalty_default: true,
  lessons_override: [],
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
      }
    }
  } catch (err) {
    console.warn('[typingLabCustomizationService] Erro ao carregar de app_settings:', err)
  }

  try {
    const cached = localStorage.getItem(SETTING_KEY)
    if (cached) {
      return {
        ...DEFAULT_TYPING_LAB_CUSTOMIZATION,
        ...JSON.parse(cached),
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
      value_bool: true,
      value_text: JSON.stringify(config),
      description: 'Personalização Avançada do Typing Lab (Admin Master)',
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
