import pb from '@/lib/pocketbase/client'

export interface PortalEmbedCard {
  id: string
  title: string
  description: string
  category: 'vendas' | 'conteudo' | 'ferramentas' | 'parceiros' | 'externo'
  url: string // URL do iframe / embed
  iconName?: string // Ex: 'Globe', 'ExternalLink', 'Layout', 'Sparkles', 'Compass', 'BookOpen', 'Laptop', 'ShoppingCart'
  badge?: string // Ex: 'Embed', 'Novo', 'Parceiro', 'Integrado'
  tag?: string // Ex: 'Página Externa', 'App Web'
  accentColor?: string // Cor hex para o glow/card
  targetBlankFallback?: boolean // Se true, abre em nova aba opcionalmente
  active?: boolean
  order?: number
  created_at?: string
  updated_at?: string
}

export interface PortaisHubConfig {
  hero: {
    badge: string
    title: string
    subtitle: string
    searchPlaceholder: string
  }
  sections: {
    vendasTitle: string
    vendasSubtitle: string
    catalogoTitle: string
    catalogoSubtitle: string
    embedsTitle: string
    embedsSubtitle: string
  }
  embedCards: PortalEmbedCard[]
  updated_at?: string
}

export const DEFAULT_PORTAIS_HUB_CONFIG: PortaisHubConfig = {
  hero: {
    badge: 'Hub Oficial de Acesso Rápido',
    title: 'Portais & Ecossistema Mudar Curso',
    subtitle:
      'Acesse nossos portais oficiais de vendas, áreas temáticas integradas, catálogo completo e páginas externas incorporadas em um único ambiente.',
    searchPlaceholder: 'Buscar portal por nome, objetivo ou categoria...',
  },
  sections: {
    vendasTitle: 'Portais de Vendas & Campanhas Ativas',
    vendasSubtitle: 'Landing pages de alta conversão para programas de aceleração e carreiras',
    catalogoTitle: 'Explorar Catálogo & Comunidade',
    catalogoSubtitle: 'Catálogo de formações com certificação e sala de aula',
    embedsTitle: 'Páginas & Portais Incorporados (Embed)',
    embedsSubtitle: 'Ambientes externos e ferramentas incorporadas com navegação em tela cheia',
  },
  embedCards: [
    {
      id: 'embed-mudarcurso-site',
      title: 'Portal Mudar Curso Oficial',
      description:
        'Página institucional oficial com informações corporativas, contatos e notícias.',
      category: 'externo',
      url: 'https://mudarcurso.com.br',
      iconName: 'Globe',
      badge: 'Site Oficial',
      tag: 'Institucional',
      accentColor: '#8b5cf6',
      active: true,
      order: 1,
    },
  ],
  updated_at: new Date().toISOString(),
}

const SETTING_KEY = 'portais_hub_config'
const LOCAL_STORAGE_KEY = 'mc_portais_hub_config_v1'

let cachedConfig: PortaisHubConfig | null = null

/**
 * Sanitiza e valida URLs externas para embed
 */
export function sanitizeEmbedUrl(rawUrl: string): { valid: boolean; url: string; error?: string } {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, url: '', error: 'A URL não pode estar vazia.' }
  }

  const trimmed = rawUrl.trim()
  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      valid: false,
      url: trimmed,
      error: 'A URL deve iniciar obrigatoriamente com http:// ou https://',
    }
  }

  try {
    const parsed = new URL(trimmed)
    if (!parsed.hostname) {
      return { valid: false, url: trimmed, error: 'Domínio inválido na URL.' }
    }
    return { valid: true, url: trimmed }
  } catch {
    return { valid: false, url: trimmed, error: 'Formato de URL inválido.' }
  }
}

/**
 * Obtém as configurações do hub de portais, com cache local e fallback para PocketBase
 */
export async function getPortaisHubConfig(): Promise<PortaisHubConfig> {
  if (cachedConfig) {
    return cachedConfig
  }

  // 1. Tentar ler do localStorage para render inicial instantâneo
  if (typeof window !== 'undefined') {
    try {
      const local = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (local) {
        const parsed = JSON.parse(local)
        cachedConfig = {
          ...DEFAULT_PORTAIS_HUB_CONFIG,
          ...parsed,
          hero: { ...DEFAULT_PORTAIS_HUB_CONFIG.hero, ...(parsed.hero || {}) },
          sections: { ...DEFAULT_PORTAIS_HUB_CONFIG.sections, ...(parsed.sections || {}) },
          embedCards: Array.isArray(parsed.embedCards)
            ? parsed.embedCards
            : DEFAULT_PORTAIS_HUB_CONFIG.embedCards,
        }
      }
    } catch {
      /* ignore */
    }
  }

  // 2. Buscar da coleção app_settings no PocketBase
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    if (record?.value_text) {
      const remoteData = JSON.parse(record.value_text)
      cachedConfig = {
        ...DEFAULT_PORTAIS_HUB_CONFIG,
        ...remoteData,
        hero: { ...DEFAULT_PORTAIS_HUB_CONFIG.hero, ...(remoteData.hero || {}) },
        sections: { ...DEFAULT_PORTAIS_HUB_CONFIG.sections, ...(remoteData.sections || {}) },
        embedCards: Array.isArray(remoteData.embedCards)
          ? remoteData.embedCards
          : DEFAULT_PORTAIS_HUB_CONFIG.embedCards,
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cachedConfig))
      }
      return cachedConfig
    }
  } catch (err: any) {
    // Se não encontrou registro (404), usa os padrões
    if (err?.status !== 404) {
      console.warn('[portaisHubService] Erro ao carregar portais_hub_config do PocketBase:', err)
    }
  }

  if (!cachedConfig) {
    cachedConfig = DEFAULT_PORTAIS_HUB_CONFIG
  }

  return cachedConfig
}

/**
 * Salva as configurações completas do hub de portais na coleção app_settings
 */
export async function savePortaisHubConfig(newConfig: PortaisHubConfig): Promise<boolean> {
  const payloadToSave: PortaisHubConfig = {
    ...newConfig,
    updated_at: new Date().toISOString(),
  }

  // Atualiza cache em memória e localStorage imediatamente
  cachedConfig = payloadToSave
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payloadToSave))
    } catch {
      /* ignore */
    }
  }

  const jsonString = JSON.stringify(payloadToSave)

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    await pb.collection('app_settings').update(
      existing.id,
      {
        value_text: jsonString,
        description:
          'Configurações de layout, textos e cards de embed do Hub de Portais (/portais)',
      },
      { requestKey: null },
    )
    return true
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create(
          {
            key: SETTING_KEY,
            value_text: jsonString,
            description:
              'Configurações de layout, textos e cards de embed do Hub de Portais (/portais)',
          },
          { requestKey: null },
        )
        return true
      } catch (createErr) {
        console.error('[portaisHubService] Erro ao criar portais_hub_config:', createErr)
        throw createErr
      }
    }
    console.error('[portaisHubService] Erro ao atualizar portais_hub_config:', err)
    throw err
  }
}

/**
 * Adiciona ou atualiza um card de embed individual
 */
export async function upsertPortalEmbedCard(card: PortalEmbedCard): Promise<PortaisHubConfig> {
  const current = await getPortaisHubConfig()
  const existingIndex = current.embedCards.findIndex((c) => c.id === card.id)

  let updatedCards: PortalEmbedCard[]
  if (existingIndex >= 0) {
    updatedCards = current.embedCards.map((c, i) =>
      i === existingIndex ? { ...card, updated_at: new Date().toISOString() } : c,
    )
  } else {
    updatedCards = [
      ...current.embedCards,
      {
        ...card,
        id: card.id || `embed-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]
  }

  const newConfig: PortaisHubConfig = {
    ...current,
    embedCards: updatedCards,
  }

  await savePortaisHubConfig(newConfig)
  return newConfig
}

/**
 * Remove um card de embed pelo ID
 */
export async function deletePortalEmbedCard(cardId: string): Promise<PortaisHubConfig> {
  const current = await getPortaisHubConfig()
  const updatedCards = current.embedCards.filter((c) => c.id !== cardId)
  const newConfig: PortaisHubConfig = {
    ...current,
    embedCards: updatedCards,
  }

  await savePortaisHubConfig(newConfig)
  return newConfig
}
