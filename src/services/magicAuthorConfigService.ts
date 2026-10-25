import pb from '@/lib/pocketbase/client'

export interface MagicAuthorAiPreset {
  id: string
  title: string
  prompt: string
  type: 'text' | 'topics'
  description?: string
}

export interface MagicAuthorAdvancedConfig {
  accentColor: string
  headerTitle: string
  headerSubtitle: string
  badgeLabel: string
  // Parâmetros avançados de geração de IA
  aiTone: 'didatico' | 'direto' | 'inspirador' | 'tecnico' | 'descontraido'
  aiAudienceLevel: 'iniciante' | 'intermediario' | 'avancado' | 'todos'
  aiLanguage: string
  aiContentLength: 'curto' | 'medio' | 'detalhado'
  aiSystemInstructions: string
  aiDefaultPromptPlaceholder: string
  aiPresets: MagicAuthorAiPreset[]
  // Visibilidade de ferramentas/seções da barra inferior
  visibleTools: {
    ai: boolean
    text: boolean
    dividers: boolean
    medias: boolean
    interactions: boolean
    evaluations: boolean
    documentImport: boolean
    turboCourseHome: boolean
  }
}

export const DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG: MagicAuthorAdvancedConfig = {
  accentColor: '#6B03ED',
  headerTitle: 'MagicAuthor',
  headerSubtitle: 'Estúdio Visual de Criação e Enriquecimento Pedagógico com IA',
  badgeLabel: 'Estúdio Visual',
  aiTone: 'didatico',
  aiAudienceLevel: 'iniciante',
  aiLanguage: 'pt-BR',
  aiContentLength: 'medio',
  aiSystemInstructions:
    'Você é o assistente pedagógico oficial do Portal Comunidade MudarCurso e Conectinove. Estruture aulas práticas, orientadas à aplicação real no mercado, com linguagem acessível, checklists objetivos e clareza didática.',
  aiDefaultPromptPlaceholder:
    'Ex: Explique este tópico com passo a passo prático, analogia simples e checklist de execução...',
  aiPresets: [
    {
      id: 'preset-explicacao',
      title: 'Explicação Prática com Exemplo',
      prompt:
        'Explique detalhadamente este conceito com analogia didática e exemplo passo a passo da rotina de trabalho.',
      type: 'text',
      description: 'Ideal para conceitos técnicos e fundamentação',
    },
    {
      id: 'preset-roteiro',
      title: 'Roteiro de Ação em Tópicos',
      prompt:
        'Crie uma sequência numerada com 5 etapas práticas para executar esta tarefa sem erros.',
      type: 'topics',
      description: 'Ideal para checklists e passo a passo operacional',
    },
    {
      id: 'preset-erros-comuns',
      title: 'Top 3 Erros Comuns e Soluções',
      prompt:
        'Aponte os 3 erros mais cometidos pelos alunos neste tema e explique como prevenir cada um.',
      type: 'topics',
      description: 'Prevenção de dúvidas recorrentes',
    },
  ],
  visibleTools: {
    ai: true,
    text: true,
    dividers: true,
    medias: true,
    interactions: true,
    evaluations: true,
    documentImport: true,
    turboCourseHome: true,
  },
}

const SETTINGS_KEY = 'magicauthor_advanced_config'
const LOCAL_CACHE_KEY = 'mc_magicauthor_advanced_config'

export async function getMagicAuthorAdvancedConfig(): Promise<MagicAuthorAdvancedConfig> {
  // 1. Tentar ler de app_settings no PocketBase
  try {
    const record = await pb.collection('app_settings').getFirstListItem<{
      id: string
      key?: string
      value_text?: string
      value?: any
    }>(`key = "${SETTINGS_KEY}"`, { requestKey: null })

    let rawVal: any = record.value
    if (!rawVal && record.value_text) {
      try {
        rawVal = JSON.parse(record.value_text)
      } catch {
        rawVal = null
      }
    }

    if (rawVal && typeof rawVal === 'object') {
      const merged: MagicAuthorAdvancedConfig = {
        ...DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG,
        ...rawVal,
        visibleTools: {
          ...DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG.visibleTools,
          ...(rawVal.visibleTools || {}),
        },
        aiPresets:
          Array.isArray(rawVal.aiPresets) && rawVal.aiPresets.length > 0
            ? rawVal.aiPresets
            : DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG.aiPresets,
      }

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(merged))
        } catch {
          // ignore quota
        }
      }
      return merged
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[magicAuthorConfigService] Erro ao buscar app_settings:', err)
    }
  }

  // 2. Fallback para localStorage
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(LOCAL_CACHE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        return {
          ...DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG,
          ...parsed,
          visibleTools: {
            ...DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG.visibleTools,
            ...(parsed.visibleTools || {}),
          },
        }
      }
    } catch {
      // ignore
    }
  }

  return DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG
}

export async function saveMagicAuthorAdvancedConfig(
  config: MagicAuthorAdvancedConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(config))
      window.dispatchEvent(new CustomEvent('magicAuthorAdvancedConfigUpdated', { detail: config }))
    } catch {
      // ignore
    }
  }

  try {
    const serialized = JSON.stringify(config)
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem<{ id: string }>(`key = "${SETTINGS_KEY}"`, {
        requestKey: null,
      })

    await pb.collection('app_settings').update(
      existing.id,
      {
        key: SETTINGS_KEY,
        value_text: serialized,
        value_bool: true,
        description: 'Configurações avançadas do MagicAuthor: IA, aparência e ferramentas visíveis',
      },
      { requestKey: null },
    )
    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        const serialized = JSON.stringify(config)
        await pb.collection('app_settings').create(
          {
            key: SETTINGS_KEY,
            value_text: serialized,
            value_bool: true,
            description:
              'Configurações avançadas do MagicAuthor: IA, aparência e ferramentas visíveis',
          },
          { requestKey: null },
        )
        return { success: true, persistedInCloud: true }
      } catch (createErr) {
        console.warn('[magicAuthorConfigService] Erro ao criar app_settings:', createErr)
        return { success: true, persistedInCloud: false }
      }
    }
    console.warn('[magicAuthorConfigService] Erro ao salvar app_settings:', err)
    return { success: true, persistedInCloud: false }
  }
}

export async function resetMagicAuthorAdvancedConfig(): Promise<MagicAuthorAdvancedConfig> {
  await saveMagicAuthorAdvancedConfig(DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG)
  return DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG
}
