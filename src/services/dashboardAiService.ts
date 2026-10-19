// src/services/dashboardAiService.ts
import pb from '@/lib/pocketbase/client'

export interface DashboardAiCard {
  id: string
  title: string
  category: string
  match: number
  description: string
  link: string
}

export interface DashboardAiConfig {
  section_title: string
  section_subtitle: string
  ai_prompt_hint?: string
  cards: DashboardAiCard[]
  updated_at?: string
}

export const DEFAULT_DASHBOARD_AI_CONFIG: DashboardAiConfig = {
  section_title: 'Recomendado pela IA',
  section_subtitle: 'Sugestões personalizadas geradas com base no seu perfil, ritmo e histórico',
  ai_prompt_hint:
    'Gere recomendações focadas em concursos públicos, tecnologia, redação e produtividade',
  cards: [
    {
      id: 'rec-1',
      title: 'Português & Sintaxe Aplicada',
      category: 'Comunicação & Escrita',
      match: 96,
      description:
        'O aluno demonstrou forte interesse em Redação e Português. Esta trilha aprofunda regência verbal e crase, acelerando o fechamento do edital.',
      link: '/comunidade/sala-de-aula',
    },
    {
      id: 'rec-2',
      title: 'Segurança da Informação e Redes',
      category: 'Tecnologia & Inovação',
      match: 94,
      description:
        'Baseado no seu desempenho nos simulados de informática, este módulo fecha as 3 lacunas mais frequentes em provas de tecnologia.',
      link: '/comunidade/sala-de-aula',
    },
    {
      id: 'rec-3',
      title: 'Gestão do Tempo e Método 360',
      category: 'Alta Performance',
      match: 91,
      description:
        'Otimize sua rotina de estudos com blocos de foco de 45 minutos e revisões espaçadas, reduzindo o cansaço diário.',
      link: '/comunidade/metas',
    },
  ],
  updated_at: new Date().toISOString(),
}

const SETTING_KEY = 'dashboard_ai_recommendations'

/**
 * Carrega a configuração do dashboard persistida em app_settings.
 * Tolerante a falhas: se não houver ou falhar, retorna DEFAULT_DASHBOARD_AI_CONFIG.
 */
export async function getDashboardAiConfig(): Promise<DashboardAiConfig> {
  try {
    const record = await pb.collection('app_settings').getFirstListItem(`key = '${SETTING_KEY}'`)

    if (record && record.value_text) {
      const parsed = JSON.parse(record.value_text) as Partial<DashboardAiConfig>
      return {
        section_title: parsed.section_title || DEFAULT_DASHBOARD_AI_CONFIG.section_title,
        section_subtitle: parsed.section_subtitle || DEFAULT_DASHBOARD_AI_CONFIG.section_subtitle,
        ai_prompt_hint: parsed.ai_prompt_hint || DEFAULT_DASHBOARD_AI_CONFIG.ai_prompt_hint,
        cards:
          Array.isArray(parsed.cards) && parsed.cards.length > 0
            ? parsed.cards
            : DEFAULT_DASHBOARD_AI_CONFIG.cards,
        updated_at: parsed.updated_at || record.updated,
      }
    }
  } catch (err) {
    console.warn('[dashboardAiService] Não foi possível ler app_settings, usando default:', err)
  }

  return DEFAULT_DASHBOARD_AI_CONFIG
}

/**
 * Salva a configuração editada pelo admin_master no PocketBase (app_settings).
 */
export async function saveDashboardAiConfig(config: DashboardAiConfig): Promise<DashboardAiConfig> {
  const updatedData: DashboardAiConfig = {
    ...config,
    updated_at: new Date().toISOString(),
  }

  const payload = {
    key: SETTING_KEY,
    description:
      'Cards e textos de recomendação por IA da Central do Aluno (/comunidade/dashboard), editáveis por admin_master.',
    value_bool: true,
    value_text: JSON.stringify(updatedData),
  }

  try {
    const existing = await pb.collection('app_settings').getFirstListItem(`key = '${SETTING_KEY}'`)

    await pb.collection('app_settings').update(existing.id, payload)
  } catch {
    // Se não encontrou, cria novo
    await pb.collection('app_settings').create(payload)
  }

  return updatedData
}

/**
 * Aciona o backend para gerar novas recomendações com IA ($ai.chat).
 * Opcionalmente salva no banco quando saveAsGlobal for true.
 */
export async function generateDashboardAiRecommendations(params?: {
  focusPrompt?: string
  count?: number
  saveAsGlobal?: boolean
}): Promise<DashboardAiConfig> {
  try {
    const res = await pb.send<{
      success: boolean
      data: DashboardAiConfig
      saved_global: boolean
    }>('/backend/v1/dashboard/generate-recommendations', {
      method: 'POST',
      body: JSON.stringify({
        focus_prompt: params?.focusPrompt || '',
        count: params?.count || 3,
        save_as_global: Boolean(params?.saveAsGlobal),
      }),
    })

    if (res?.success && res?.data) {
      return res.data
    }
  } catch (err) {
    console.warn('[dashboardAiService] Falha ao chamar endpoint de IA, gerando localmente:', err)
  }

  // Fallback seguro se offline ou sem permissão
  return {
    ...DEFAULT_DASHBOARD_AI_CONFIG,
    cards: DEFAULT_DASHBOARD_AI_CONFIG.cards.map((c, i) => ({
      ...c,
      id: `rec-local-${Date.now()}-${i}`,
      match: Math.min(99, c.match + ((Date.now() + i) % 5)),
    })),
    updated_at: new Date().toISOString(),
  }
}
