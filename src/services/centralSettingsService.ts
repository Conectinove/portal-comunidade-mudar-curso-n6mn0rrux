import pb from '@/lib/pocketbase/client'

export interface CentralLinkParam {
  id: string
  key: string
  value: string
}

export interface CentralSettings {
  // 1. Informações gerais
  central_publication_name: string
  central_publication_description: string
  central_logo_url: string
  central_thumbnail_url: string
  central_tags: string[]
  central_language: string
  central_timezone: string

  // 2. Texto do botão de inscrição
  central_signup_button_text: string

  // 3. Login automático e leitura online
  central_magic_link_mode: 'auto_newsletter' | 'never_auto'
  central_expired_link_value: number
  central_expired_link_unit: 'horas' | 'dias'

  // 4. Acesso ao conteúdo
  central_private_publication: boolean
  central_require_approval: boolean
  central_retention_flow_enabled: boolean
  central_custom_branding_enabled: boolean // Recurso Plano Pro (visual/bloqueado)

  // 5. Análise UTM
  central_utm_source: string
  central_utm_medium: string
  central_utm_campaign: string
  central_utm_auto_tagging: boolean

  // 6. Parâmetros de link personalizados
  central_custom_link_params: CentralLinkParam[]

  // 7. Boletim Escolar Automático & Página de Sócios
  central_socio_page_active: boolean
  central_socio_token: string
  central_boletim_monthly_active: boolean
  central_boletim_100pct_active: boolean
  central_boletim_visual_model: 'colorido' | 'formal' | 'clean'
  central_boletim_header_text: string
  central_boletim_opening_msg: string
  central_boletim_footer_text: string

  // 8. Módulos do Sistema
  central_modulos_sala_aula: boolean
  central_modulos_comunidade: boolean
  central_modulos_typing_lab: boolean
  central_modulos_simulados: boolean
  central_modulos_carreiras: boolean

  // 9. Notificações & Canais
  central_whatsapp_enabled: boolean
  central_email_enabled: boolean

  // 10. Pedagógico
  central_pedagogico_presenca_minima: number
  central_pedagogico_nota_aprovacao: number

  // 11. Carreiras & Vagas
  central_carreiras_mural_publico: boolean
  central_carreiras_quiz_ativo: boolean

  updated_at?: string
}

export const DEFAULT_CENTRAL_SETTINGS: CentralSettings = {
  central_publication_name: 'MudarCurso.com.br',
  central_publication_description:
    'Descubra como viver uma vida com propósito, sendo pago para fazer o que ama e seguindo seu próprio caminho. Comece Agora!',
  central_logo_url: '',
  central_thumbnail_url: '',
  central_tags: ['Educação', 'Carreiras', 'Tecnologia'],
  central_language: 'Português',
  central_timezone: 'Brasília',

  central_signup_button_text: 'Inscreva-me Grátis',

  central_magic_link_mode: 'auto_newsletter',
  central_expired_link_value: 48,
  central_expired_link_unit: 'horas',

  central_private_publication: false,
  central_require_approval: false,
  central_retention_flow_enabled: false,
  central_custom_branding_enabled: false,

  central_utm_source: 'www.mudarcurso.com.br',
  central_utm_medium: 'boletim informativo',
  central_utm_campaign: 'título de exemplo',
  central_utm_auto_tagging: true,

  central_custom_link_params: [
    { id: 'param-1', key: 'subscriber_id', value: '{{subscriber.id}}' },
    { id: 'param-2', key: 'utm_content', value: 'footer_links' },
  ],

  // Boletim e Sócios
  central_socio_page_active: true,
  central_socio_token: 'mc_socio_8f93e2b17a',
  central_boletim_monthly_active: true,
  central_boletim_100pct_active: true,
  central_boletim_visual_model: 'colorido',
  central_boletim_header_text: 'Boletim Escolar Oficial · Portal MudarCurso',
  central_boletim_opening_msg:
    'Olá! Segue o relatório consolidado do seu desempenho acadêmico, horas de estudo e progresso no Portal.',
  central_boletim_footer_text:
    'Portal MudarCurso · Educação que transforma e gera resultados práticos.',

  // Módulos
  central_modulos_sala_aula: true,
  central_modulos_comunidade: true,
  central_modulos_typing_lab: true,
  central_modulos_simulados: true,
  central_modulos_carreiras: true,

  // Notificações
  central_whatsapp_enabled: true,
  central_email_enabled: true,

  // Pedagógico
  central_pedagogico_presenca_minima: 75,
  central_pedagogico_nota_aprovacao: 70,

  // Carreiras & Vagas
  central_carreiras_mural_publico: true,
  central_carreiras_quiz_ativo: true,

  updated_at: new Date().toISOString(),
}

export const CENTRAL_SETTING_KEYS: (keyof CentralSettings)[] = [
  'central_publication_name',
  'central_publication_description',
  'central_logo_url',
  'central_thumbnail_url',
  'central_tags',
  'central_language',
  'central_timezone',
  'central_signup_button_text',
  'central_magic_link_mode',
  'central_expired_link_value',
  'central_expired_link_unit',
  'central_private_publication',
  'central_require_approval',
  'central_retention_flow_enabled',
  'central_custom_branding_enabled',
  'central_utm_source',
  'central_utm_medium',
  'central_utm_campaign',
  'central_utm_auto_tagging',
  'central_custom_link_params',
  'central_socio_page_active',
  'central_socio_token',
  'central_boletim_monthly_active',
  'central_boletim_100pct_active',
  'central_boletim_visual_model',
  'central_boletim_header_text',
  'central_boletim_opening_msg',
  'central_boletim_footer_text',
  'central_modulos_sala_aula',
  'central_modulos_comunidade',
  'central_modulos_typing_lab',
  'central_modulos_simulados',
  'central_modulos_carreiras',
  'central_whatsapp_enabled',
  'central_email_enabled',
  'central_pedagogico_presenca_minima',
  'central_pedagogico_nota_aprovacao',
  'central_carreiras_mural_publico',
  'central_carreiras_quiz_ativo',
]

/**
 * Salva ou atualiza uma chave individual na coleção app_settings
 */
export async function saveAppSetting(key: string, value: any, description?: string): Promise<void> {
  let value_bool: boolean | undefined = undefined
  let value_text = ''

  if (typeof value === 'boolean') {
    value_bool = value
    value_text = String(value)
  } else if (typeof value === 'string') {
    value_text = value
  } else if (typeof value === 'number') {
    value_text = String(value)
  } else {
    value_text = JSON.stringify(value)
  }

  const payload: Record<string, any> = {
    key,
    value_text,
    ...(value_bool !== undefined ? { value_bool } : {}),
    ...(description ? { description } : {}),
  }

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${key}'`, { requestKey: null })
    await pb.collection('app_settings').update(existing.id, payload, { requestKey: null })
  } catch {
    await pb.collection('app_settings').create(payload, { requestKey: null })
  }
}

/**
 * Lê todas as chaves de central_* de app_settings e mescla com os defaults
 */
export async function getCentralSettings(): Promise<CentralSettings> {
  const settings: CentralSettings = { ...DEFAULT_CENTRAL_SETTINGS }

  try {
    // Buscar todos os registros da app_settings com prefixo central_
    const records = await pb.collection('app_settings').getFullList({
      filter: `key ~ "central_"`,
      requestKey: null,
    })

    records.forEach((rec) => {
      const k = rec.key as keyof CentralSettings
      if (!(k in settings)) return

      const text = rec.value_text || ''

      switch (k) {
        case 'central_private_publication':
        case 'central_require_approval':
        case 'central_retention_flow_enabled':
        case 'central_custom_branding_enabled':
        case 'central_utm_auto_tagging':
        case 'central_socio_page_active':
        case 'central_boletim_monthly_active':
        case 'central_boletim_100pct_active':
        case 'central_modulos_sala_aula':
        case 'central_modulos_comunidade':
        case 'central_modulos_typing_lab':
        case 'central_modulos_simulados':
        case 'central_modulos_carreiras':
        case 'central_whatsapp_enabled':
        case 'central_email_enabled':
        case 'central_carreiras_mural_publico':
        case 'central_carreiras_quiz_ativo':
          if (typeof rec.value_bool === 'boolean') {
            ;(settings[k] as boolean) = rec.value_bool
          } else {
            ;(settings[k] as boolean) = text === 'true'
          }
          break

        case 'central_expired_link_value':
        case 'central_pedagogico_presenca_minima':
        case 'central_pedagogico_nota_aprovacao':
          ;(settings[k] as number) = Number(text) || (DEFAULT_CENTRAL_SETTINGS[k] as number)
          break

        case 'central_boletim_visual_model':
          if (text === 'colorido' || text === 'formal' || text === 'clean') {
            settings.central_boletim_visual_model = text
          }
          break

        case 'central_tags':
          try {
            const parsed = JSON.parse(text)
            if (Array.isArray(parsed)) {
              settings.central_tags = parsed
            }
          } catch {
            if (text)
              settings.central_tags = text
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
          }
          break

        case 'central_custom_link_params':
          try {
            const parsed = JSON.parse(text)
            if (Array.isArray(parsed)) {
              settings.central_custom_link_params = parsed
            }
          } catch {
            // mantém default
          }
          break

        case 'central_magic_link_mode':
          if (text === 'never_auto' || text === 'auto_newsletter') {
            settings.central_magic_link_mode = text
          }
          break

        case 'central_expired_link_unit':
          if (text === 'dias' || text === 'horas') {
            settings.central_expired_link_unit = text
          }
          break

        default:
          if (typeof settings[k] === 'string') {
            ;(settings[k] as string) = text
          }
          break
      }
    })

    if (records.length > 0) {
      settings.updated_at = records[0].updated
    }
  } catch (err) {
    console.warn('[centralSettingsService] Erro ao carregar app_settings, usando padrões:', err)
  }

  return settings
}

/**
 * Salva todas as configurações de Central na coleção app_settings
 */
export async function saveAllCentralSettings(
  settings: Partial<CentralSettings>,
): Promise<CentralSettings> {
  const current = await getCentralSettings()
  const merged: CentralSettings = {
    ...current,
    ...settings,
    updated_at: new Date().toISOString(),
  }

  const descriptions: Record<keyof CentralSettings, string> = {
    central_publication_name: 'Nome oficial da publicação exibido na Central e Portal',
    central_publication_description:
      'Descrição resumida da publicação para leitores e motores de busca',
    central_logo_url: 'Logotipo oficial da publicação (Central)',
    central_thumbnail_url: 'Pré-visualização de miniaturas padrão da publicação',
    central_tags: 'Etiquetas da publicação (até 3 tags descritivas)',
    central_language: 'Idioma padrão da publicação',
    central_timezone: 'Fuso horário padrão da publicação',
    central_signup_button_text: 'Texto do botão de inscrição nos formulários e newsletter',
    central_magic_link_mode: 'Modo de login automático para links nos e-mails',
    central_expired_link_value: 'Valor do prazo de expiração de links de leitura online',
    central_expired_link_unit: 'Unidade do prazo de expiração (horas/dias)',
    central_private_publication:
      'Publicação privada com restrição de acesso a leitores autorizados',
    central_require_approval: 'Exigir aprovação do assinante para visualização de conteúdo',
    central_retention_flow_enabled: 'Fluxo de retenção de assinaturas ativo',
    central_custom_branding_enabled: 'Marca própria sem selos Powered by (Recurso Pro)',
    central_utm_source: 'Fonte UTM padrão dos links',
    central_utm_medium: 'Meio UTM padrão dos links',
    central_utm_campaign: 'Campanha UTM padrão dos links',
    central_utm_auto_tagging: 'Etiquetagem UTM automática ativa',
    central_custom_link_params:
      'Parâmetros de link personalizados para repassar dados a sistemas externos',
    central_socio_page_active:
      'Página de resultados em tempo real para sócios e investidores ativa',
    central_socio_token: 'Token de segurança para visualização da página de sócios e investidores',
    central_boletim_monthly_active:
      'Disparo automático de boletim escolar consolidado no início de cada mês',
    central_boletim_100pct_active:
      'Disparo automático de boletim de conclusão ao atingir 100% de um curso',
    central_boletim_visual_model: 'Modelo visual padrão do boletim (colorido, formal ou clean)',
    central_boletim_header_text: 'Cabeçalho oficial exibido nos disparos de boletim',
    central_boletim_opening_msg: 'Mensagem de abertura personalizada nos boletins',
    central_boletim_footer_text: 'Rodapé institucional exibido nos boletins escolares',
    central_modulos_sala_aula: 'Módulo Sala de Aula EAD ativo no portal',
    central_modulos_comunidade: 'Módulo Comunidade e Feed social ativo',
    central_modulos_typing_lab: 'Módulo TypingLab (Digitação Profissional) ativo',
    central_modulos_simulados: 'Módulo de Simulados e Provas ativo',
    central_modulos_carreiras: 'Módulo de Carreiras e Vagas ativo',
    central_whatsapp_enabled: 'Notificações automáticas via WhatsApp (Suri AI)',
    central_email_enabled: 'Notificações automáticas via E-mail transacional',
    central_pedagogico_presenca_minima: 'Percentual mínimo de frequência/presença para aprovação',
    central_pedagogico_nota_aprovacao: 'Nota mínima nos simulados/provas para certificação',
    central_carreiras_mural_publico: 'Mural de vagas acessível para alunos e visitantes',
    central_carreiras_quiz_ativo: 'Teste Vocacional e Quiz de Carreiras ativo',
    updated_at: 'Data da última alteração das configurações da Central',
  }

  // Executar updates em paralelo
  const promises = Object.keys(settings).map((key) => {
    const k = key as keyof CentralSettings
    if (k === 'updated_at') return Promise.resolve()
    const val = merged[k]
    return saveAppSetting(k, val, descriptions[k] || `Configuração ${k} da Central`)
  })

  await Promise.all(promises)

  return merged
}
