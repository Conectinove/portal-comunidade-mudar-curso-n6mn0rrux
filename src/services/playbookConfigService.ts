import pb from '@/lib/pocketbase/client'

export interface PlaybookSectionBlockConfig {
  id: string
  title: string
  description?: string
  content?: string
  videoUrl?: string
  visible: boolean
  order: number
}

export interface PlaybookStepConfig {
  num: '1' | '2' | '3' | '4' | '5'
  label: string
  title: string
  description: string
  visible: boolean
}

export interface PlaybookPanelConfig {
  pageTitle: string
  pageSubtitle: string
  methodologyTitle: string
  methodologyDescription: string
  accentColor?: string
  allowStudentReordering?: boolean
  allowCustomModules?: boolean
  showAulasSublevel?: boolean
  steps: PlaybookStepConfig[]
  sections: PlaybookSectionBlockConfig[]
}

export const DEFAULT_PLAYBOOK_PANEL_CONFIG: PlaybookPanelConfig = {
  pageTitle: 'Playbook · Método MUDAR',
  pageSubtitle: 'Meu plano, minhas práticas e meus próximos passos.',
  methodologyTitle: 'Metodologia das 5 Etapas (MUDAR)',
  accentColor: '#6B03ED',
  allowStudentReordering: true,
  allowCustomModules: true,
  showAulasSublevel: true,
  methodologyDescription:
    'Mapear, Unir, Desenvolver, Apresentar e Realizar — a jornada estruturada para transformar aprendizado em resultado prático.',
  steps: [
    {
      num: '1',
      label: '1 Mapear',
      title: 'Mapear o Território e Oportunidades',
      description: 'Diagnosticar a situação atual, dores, público e proposta de valor.',
      visible: true,
    },
    {
      num: '2',
      label: '2 Unir',
      title: 'Unir Recursos e Conhecimento',
      description: 'Conectar competências, referências e ferramentas essenciais.',
      visible: true,
    },
    {
      num: '3',
      label: '3 Desenvolver',
      title: 'Desenvolver Habilidades e Prática',
      description: 'Aprofundar os módulos práticos, exercícios e rotinas diárias.',
      visible: true,
    },
    {
      num: '4',
      label: '4 Apresentar',
      title: 'Apresentar e Validar no Mundo Real',
      description: 'Construir portfólio visível, compartilhar e colher feedbacks.',
      visible: true,
    },
    {
      num: '5',
      label: '5 Realizar',
      title: 'Realizar e Consolidar Resultados',
      description: 'Executar o plano de 60 dias e estabelecer hábitos permanentes.',
      visible: true,
    },
  ],
  sections: [
    {
      id: 'dados-iniciais',
      title: '🧭 Dados Iniciais do Projeto',
      description: 'Informações do curso, metas pessoais, dores a resolver e proposta de valor.',
      content: 'Definição das premissas e contexto geral de estudo.',
      visible: true,
      order: 1,
    },
    {
      id: 'anotacoes-modulos',
      title: '🧠 Anotações por Módulo & Aulas',
      description: 'Conceitos-chave, insights práticos, aplicação em 7 dias e anotações livres.',
      content: 'Registro detalhado do progresso pedagógico e reflexões de cada módulo.',
      visible: true,
      order: 2,
    },
    {
      id: 'habilidades-ferramentas',
      title: '🔧 Habilidades & Ferramentas',
      description: 'Habilidades técnicas, comportamentais e repertório de ferramentas digitais.',
      content: 'Mapeamento do arsenal profissional adquirido no curso.',
      visible: true,
      order: 3,
    },
    {
      id: 'plano-acao',
      title: '🚀 Plano de Ação Imediato (60 dias)',
      description: 'Metas em fases de 15 dias com prazos objetivos e marcação de conclusão.',
      content: 'Cronograma tático para aplicação acelerada no mundo real.',
      visible: true,
      order: 4,
    },
    {
      id: 'micro-habitos',
      title: '🔄 Rotina de Micro-Hábitos (5–15 min/dia)',
      description: 'Gatilhos diários e ações curtas de alta consistência.',
      content: 'Pequenos comportamentos repetidos com disciplina contínua.',
      visible: true,
      order: 5,
    },
    {
      id: 'reflexao-final',
      title: '💬 Reflexão Final',
      description:
        'Visão antes e depois, maior aprendizado, conselho para o eu do passado e próximo passo.',
      content: 'Síntese transformacional da jornada de aprendizado.',
      visible: true,
      order: 6,
    },
    {
      id: 'nota-importa',
      title: '📌 Nota que Importa',
      description: 'Lembrete central de propósito e compromisso com o futuro.',
      content: 'O conhecimento só liberta quando constrói autonomia real.',
      visible: true,
      order: 7,
    },
  ],
}

const SETTINGS_KEY = 'playbook_admin_panel_config'
const LEGACY_SETTINGS_KEY = 'playbook_panel_config'
const LOCAL_CACHE_KEY = 'mc_playbook_panel_config'

export async function getPlaybookPanelConfig(): Promise<PlaybookPanelConfig> {
  // 1. Tentar ler de app_settings no PocketBase (suporta chave oficial e legado)
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem<{ id: string; name?: string; key?: string; value: PlaybookPanelConfig }>(
        `name = "${SETTINGS_KEY}" || key = "${SETTINGS_KEY}" || name = "${LEGACY_SETTINGS_KEY}" || key = "${LEGACY_SETTINGS_KEY}"`,
        { requestKey: null },
      )

    if (record && record.value && typeof record.value === 'object') {
      const merged: PlaybookPanelConfig = {
        ...DEFAULT_PLAYBOOK_PANEL_CONFIG,
        ...record.value,
        steps:
          Array.isArray(record.value.steps) && record.value.steps.length > 0
            ? record.value.steps
            : DEFAULT_PLAYBOOK_PANEL_CONFIG.steps,
        sections:
          Array.isArray(record.value.sections) && record.value.sections.length > 0
            ? record.value.sections
            : DEFAULT_PLAYBOOK_PANEL_CONFIG.sections,
      }

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(merged))
        } catch {
          // ignore quota error
        }
      }
      return merged
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[playbookConfigService] Erro ao buscar app_settings:', err)
    }
  }

  // 2. Fallback para localStorage
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(LOCAL_CACHE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        return {
          ...DEFAULT_PLAYBOOK_PANEL_CONFIG,
          ...parsed,
        }
      }
    } catch {
      // ignore JSON error
    }
  }

  return DEFAULT_PLAYBOOK_PANEL_CONFIG
}

export async function savePlaybookPanelConfig(
  config: PlaybookPanelConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  // Sempre atualiza cache local imediatamente
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(config))
      window.dispatchEvent(new CustomEvent('playbookPanelConfigUpdated', { detail: config }))
    } catch {
      // ignore
    }
  }

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem<{ id: string }>(
        `name = "${SETTINGS_KEY}" || key = "${SETTINGS_KEY}" || name = "${LEGACY_SETTINGS_KEY}" || key = "${LEGACY_SETTINGS_KEY}"`,
        { requestKey: null },
      )

    await pb.collection('app_settings').update(
      existing.id,
      {
        value: config,
        name: SETTINGS_KEY,
        key: SETTINGS_KEY,
      },
      { requestKey: null },
    )
    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create(
          {
            name: SETTINGS_KEY,
            key: SETTINGS_KEY,
            value: config,
          },
          { requestKey: null },
        )
        return { success: true, persistedInCloud: true }
      } catch (createErr) {
        console.warn('[playbookConfigService] Erro ao criar app_settings:', createErr)
        return { success: true, persistedInCloud: false }
      }
    }
    console.warn('[playbookConfigService] Erro ao atualizar app_settings:', err)
    return { success: true, persistedInCloud: false }
  }
}

export async function resetPlaybookPanelConfig(): Promise<PlaybookPanelConfig> {
  await savePlaybookPanelConfig(DEFAULT_PLAYBOOK_PANEL_CONFIG)
  return DEFAULT_PLAYBOOK_PANEL_CONFIG
}
