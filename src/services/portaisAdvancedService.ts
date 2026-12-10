import pb from '@/lib/pocketbase/client'

/**
 * Configurações avançadas de TODOS os portais (hub /portais), persistidas na
 * coleção app_settings (key = 'portais_advanced_config') — a mesma estratégia
 * do portaisHubService, reutilizando a coleção que já existe no live.
 */

export interface PortaisAdvancedGeral {
  portal_name: string
  portal_description: string
  hero_title: string
  hero_subtitle: string
  default_view: string
  show_stats_row: boolean
  show_custom_pages: boolean
  announcements_enabled: boolean
}

export interface PortaisAdvancedAparencia {
  accent_color: string
  logo_url: string
  card_radius: string
  dark_header: boolean
  background_style: string
}

export interface PortaisAdvancedModulos {
  show_vendas: boolean
  show_catalogo: boolean
  show_embeds: boolean
  show_noticias: boolean
  show_comunidade: boolean
  show_suporte: boolean
}

export interface PortaisAdvancedPedagogico {
  show_cursos_section: boolean
  show_simulados: boolean
  show_certificados: boolean
  show_materiais: boolean
  suporte_email: string
}

export interface PortaisAdvancedIntegracoes {
  ga_measurement_id: string
  google_tag_manager_id: string
  facebook_pixel_id: string
  whatsapp_number: string
  telegram_channel_url: string
}

export interface PortaisAdvancedSeo {
  seo_title: string
  seo_description: string
  og_image_url: string
  robots_directive: string
}

export interface PortaisAdvancedCompliance {
  lgpd_banner: boolean
  cookies_text: string
  privacy_policy_url: string
  terms_url: string
}

export interface PortaisAdvancedAvancado {
  maintenance_mode: boolean
  maintenance_message: string
  header_scripts: string
  footer_scripts: string
}

export interface PortaisAdvancedSubdominio {
  subdomain: string
  custom_domain: string
  force_https: boolean
}

export interface PortaisAdvancedConfig {
  geral: PortaisAdvancedGeral
  aparencia: PortaisAdvancedAparencia
  modulos: PortaisAdvancedModulos
  pedagogico: PortaisAdvancedPedagogico
  integracoes: PortaisAdvancedIntegracoes
  seo: PortaisAdvancedSeo
  compliance: PortaisAdvancedCompliance
  avancado: PortaisAdvancedAvancado
  subdominio: PortaisAdvancedSubdominio
  updated_at?: string
}

export const DEFAULT_PORTAIS_ADVANCED_CONFIG: PortaisAdvancedConfig = {
  geral: {
    portal_name: 'Portal Comunidade Mudar Curso',
    portal_description:
      'Hub oficial de portais: vendas, catálogo, comunidade e páginas incorporadas.',
    hero_title: '',
    hero_subtitle: '',
    default_view: 'portais',
    show_stats_row: true,
    show_custom_pages: true,
    announcements_enabled: false,
  },
  aparencia: {
    accent_color: '#8b5cf6',
    logo_url: '',
    card_radius: 'rounded-2xl',
    dark_header: false,
    background_style: 'claro',
  },
  modulos: {
    show_vendas: true,
    show_catalogo: true,
    show_embeds: true,
    show_noticias: true,
    show_comunidade: true,
    show_suporte: true,
  },
  pedagogico: {
    show_cursos_section: true,
    show_simulados: true,
    show_certificados: true,
    show_materiais: true,
    suporte_email: '',
  },
  integracoes: {
    ga_measurement_id: '',
    google_tag_manager_id: '',
    facebook_pixel_id: '',
    whatsapp_number: '',
    telegram_channel_url: '',
  },
  seo: {
    seo_title: '',
    seo_description: '',
    og_image_url: '',
    robots_directive: 'index',
  },
  compliance: {
    lgpd_banner: true,
    cookies_text: 'Usamos cookies para melhorar sua experiência nos portais.',
    privacy_policy_url: '',
    terms_url: '',
  },
  avancado: {
    maintenance_mode: false,
    maintenance_message: '',
    header_scripts: '',
    footer_scripts: '',
  },
  subdominio: {
    subdomain: '',
    custom_domain: '',
    force_https: true,
  },
}

const SETTING_KEY = 'portais_advanced_config'
const LOCAL_STORAGE_KEY = 'mc_portais_advanced_config_v1'

let cache: PortaisAdvancedConfig | null = null

type Section = Record<string, unknown>

/** Mescla profunda (por seção) do JSON salvo com os defaults. */
function mergeConfig(raw: unknown): PortaisAdvancedConfig {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, Section>
  const merged = {} as Record<string, Section>
  for (const [key, defaults] of Object.entries(DEFAULT_PORTAIS_ADVANCED_CONFIG)) {
    if (key === 'updated_at') continue
    merged[key] = { ...defaults, ...(source[key] || {}) }
  }
  return merged as unknown as PortaisAdvancedConfig
}

/** Carrega a configuração avançada (cache → localStorage → app_settings). */
export async function getPortaisAdvancedConfig(): Promise<PortaisAdvancedConfig> {
  if (cache) return cache

  if (typeof window !== 'undefined') {
    try {
      const local = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (local) cache = mergeConfig(JSON.parse(local))
    } catch {
      /* ignore */
    }
  }

  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })
    if (record?.value_text) {
      const remote = mergeConfig(JSON.parse(record.value_text))
      cache = remote
      if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(remote))
      }
      return remote
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[portaisAdvancedService] Falha ao carregar configuração:', err)
    }
  }

  return cache || DEFAULT_PORTAIS_ADVANCED_CONFIG
}

/**
 * Salva um patch por seção (ex.: { aparencia: { accent_color: '#22c55e' } }).
 * Faz upsert do registro em app_settings, com retry após authRefresh.
 */
export async function savePortaisAdvancedConfig(
  patch: Partial<{
    [K in keyof Omit<PortaisAdvancedConfig, 'updated_at'>]: Partial<PortaisAdvancedConfig[K]>
  }>,
): Promise<PortaisAdvancedConfig> {
  const current = await getPortaisAdvancedConfig()
  const merged: PortaisAdvancedConfig = { ...current, updated_at: new Date().toISOString() }
  for (const [key, value] of Object.entries(patch)) {
    if (!value || typeof value !== 'object') continue
    ;(merged as any)[key] = { ...(current as any)[key], ...value }
  }

  cache = merged
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged))
    } catch {
      /* ignore */
    }
  }

  const jsonString = JSON.stringify(merged)
  const description = 'Configurações avançadas da Edição Avançada de Portais (/portais)'

  const doUpdate = (id: string) =>
    pb
      .collection('app_settings')
      .update(id, { value_text: jsonString, description }, { requestKey: null })
  const doCreate = () =>
    pb
      .collection('app_settings')
      .create({ key: SETTING_KEY, value_text: jsonString, description }, { requestKey: null })

  let existingId: string | null = null
  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })
    existingId = existing?.id ?? null
  } catch (lookupErr: any) {
    if (lookupErr?.status !== 404) {
      console.warn('[portaisAdvancedService] Lookup falhou:', lookupErr)
    }
  }

  try {
    if (existingId) {
      await doUpdate(existingId)
    } else {
      await doCreate()
    }
    return merged
  } catch (err: any) {
    if (err?.status === 400 || err?.status === 401) {
      try {
        await pb.collection('users').authRefresh()
        if (existingId) {
          await doUpdate(existingId)
        } else {
          try {
            await doCreate()
          } catch (conflictErr: any) {
            const rec = await pb
              .collection('app_settings')
              .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })
            await doUpdate(rec.id)
          }
        }
        return merged
      } catch (retryErr) {
        console.error('[portaisAdvancedService] Save falhou após renovar sessão:', retryErr)
        throw retryErr
      }
    }
    throw err
  }
}
