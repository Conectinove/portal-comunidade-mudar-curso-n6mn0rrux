import pb from '@/lib/pocketbase/client'

export interface CentralNavTabItem {
  id: string
  label: string
  icon?: string
  visible: boolean
  order: number
}

export interface CentralSectionItem {
  id: string
  tabId: string
  title: string
  subtitle?: string
  visible: boolean
  order: number
}

export interface CentralCustomizationConfig {
  tabs: CentralNavTabItem[]
  sections: CentralSectionItem[]
  boletim_header_text: string
  boletim_opening_msg: string
  boletim_footer_text: string
  accentColor?: string
  heroStyle?: 'padrao' | 'gradiente' | 'minimalista'
  updated_at?: string
  pages?: Record<string, PageCustomizationEntry>
}

/* ------------------------------------------------------------------ */
/* Personalização por página do portal (banner, cor e seções ocultas)  */
/* ------------------------------------------------------------------ */

export interface PageCustomizationEntry {
  bannerTitle?: string
  bannerSubtitle?: string
  gradient?: 'padrao' | 'gradiente' | 'minimalista'
  accentColor?: string
  hiddenSections?: string[]
  /** ids dos cartões de métricas ocultos no Dashboard do Aluno (StudentMetricsCards) */
  hiddenMetricCards?: string[]
}

/** Cartões de métricas do Dashboard do Aluno ocultáveis no painel (ids do StudentMetricsCards). */
export const DASHBOARD_METRIC_CARDS: { id: string; label: string }[] = [
  { id: 'ofensiva', label: 'Ofensiva (streak)' },
  { id: 'xp', label: 'XP Total' },
  { id: 'digitacao', label: 'Digitação (WPM)' },
  { id: 'cursos', label: 'Progresso nos Cursos' },
  { id: 'comunidade', label: 'Comunidade (posts/curtidas)' },
  { id: 'medalhas', label: 'Medalhas' },
  { id: 'metas', label: 'Metas de Digitação' },
  { id: 'playbook', label: 'Plano de Ação' },
]

export const PORTAL_CUSTOMIZABLE_PAGES: { id: string; label: string }[] = [
  { id: 'central', label: 'Painel da Central (/central)' },
  { id: 'dashboard', label: 'Dashboard do Aluno (/dashboard)' },
]

export function getPageCustomization(
  config: CentralCustomizationConfig | null | undefined,
  pageId: string,
): PageCustomizationEntry | null {
  const entry = config?.pages?.[pageId]
  if (!entry) return null
  return {
    ...entry,
    gradient: entry.gradient || 'padrao',
  }
}

export function getAllPageCustomizations(
  config: CentralCustomizationConfig | null | undefined,
): Record<string, PageCustomizationEntry> {
  return config?.pages ?? {}
}

export async function savePageCustomization(
  pageId: string,
  entry: PageCustomizationEntry,
): Promise<CentralCustomizationConfig> {
  const current = await getCentralCustomizationConfig()
  const merged: CentralCustomizationConfig = {
    ...current,
    pages: { ...(current.pages || {}), [pageId]: entry },
    updated_at: new Date().toISOString(),
  }
  await saveCentralCustomizationConfig(merged)
  return merged
}

export const DEFAULT_CENTRAL_TABS: CentralNavTabItem[] = [
  { id: 'geral', label: 'Geral', icon: 'Settings', visible: true, order: 1 },
  { id: 'aparencia', label: 'Aparência', icon: 'Palette', visible: true, order: 2 },
  { id: 'boletim', label: 'Boletim Automático', icon: 'FileText', visible: true, order: 3 },
  { id: 'modulos', label: 'Módulos', icon: 'Layers', visible: true, order: 4 },
  { id: 'notificacoes', label: 'Notificações & WhatsApp', icon: 'Bell', visible: true, order: 5 },
  { id: 'pedagogico', label: 'Pedagógico', icon: 'GraduationCap', visible: true, order: 6 },
  { id: 'carreiras', label: 'Carreiras & Vagas', icon: 'Briefcase', visible: true, order: 7 },
]

export const DEFAULT_CENTRAL_SECTIONS: CentralSectionItem[] = [
  {
    id: 'sec-geral-pub',
    tabId: 'geral',
    title: 'Informações Globais da Publicação',
    subtitle: 'Nome, descrição, idioma e fuso horário',
    visible: true,
    order: 1,
  },
  {
    id: 'sec-geral-acesso',
    tabId: 'geral',
    title: 'Acesso e Políticas de Conteúdo',
    subtitle: 'Publicação privada e aprovação de assinantes',
    visible: true,
    order: 2,
  },
  {
    id: 'sec-geral-utm',
    tabId: 'geral',
    title: 'Análise UTM & Rastreamento',
    subtitle: 'Parâmetros automáticos em links e e-mails',
    visible: true,
    order: 3,
  },
  {
    id: 'sec-aparencia-marca',
    tabId: 'aparencia',
    title: 'Identidade Visual & Cores',
    subtitle: 'Paleta violeta, logotipos e tema escuro',
    visible: true,
    order: 1,
  },
  {
    id: 'sec-boletim-auto',
    tabId: 'boletim',
    title: 'Automação de Desempenho Real',
    subtitle: 'Boletim Escolar Automático por Aluno',
    visible: true,
    order: 1,
  },
  {
    id: 'sec-boletim-reengajamento',
    tabId: 'boletim',
    title: 'Relatório Consolidado de Reengajamento',
    subtitle: 'Campanhas de resgate e evolução contínua',
    visible: true,
    order: 2,
  },
  {
    id: 'sec-boletim-campanha',
    tabId: 'boletim',
    title: 'Criar Campanha de Reengajamento',
    subtitle: 'Segmentação por curso e canal de envio',
    visible: true,
    order: 3,
  },
  {
    id: 'sec-modulos-ativos',
    tabId: 'modulos',
    title: 'Módulos da Plataforma',
    subtitle: 'Ligue e desligue recursos em tempo real',
    visible: true,
    order: 1,
  },
  {
    id: 'sec-notif-suri',
    tabId: 'notificacoes',
    title: 'WhatsApp & Integrações',
    subtitle: 'Disparo via Suri AI e E-mail transacional',
    visible: true,
    order: 1,
  },
  {
    id: 'sec-pedagogico-regras',
    tabId: 'pedagogico',
    title: 'Critérios Acadêmicos Globais',
    subtitle: 'Frequência mínima e notas de corte',
    visible: true,
    order: 1,
  },
  {
    id: 'sec-carreiras-painel',
    tabId: 'carreiras',
    title: 'Mural de Oportunidades & Quiz',
    subtitle: 'Visibilidade de vagas e testes vocacionais',
    visible: true,
    order: 1,
  },
]

export const DEFAULT_CENTRAL_CUSTOMIZATION: CentralCustomizationConfig = {
  tabs: DEFAULT_CENTRAL_TABS,
  sections: DEFAULT_CENTRAL_SECTIONS,
  boletim_header_text: 'Boletim Escolar Oficial · Portal MudarCurso',
  boletim_opening_msg:
    'Olá! Segue o relatório consolidado do seu desempenho acadêmico, horas de estudo e progresso no Portal.',
  boletim_footer_text: 'Portal MudarCurso · Educação que transforma e gera resultados práticos.',
  accentColor: '#6B03ED',
  heroStyle: 'padrao',
  updated_at: new Date().toISOString(),
}

const SETTING_KEY = 'central_customization_config'
const LOCAL_STORAGE_KEY = 'mc_central_customization_config'

export async function getCentralCustomizationConfig(): Promise<CentralCustomizationConfig> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY}'`, { requestKey: null })

    if (record && record.value_text) {
      const parsed = JSON.parse(record.value_text)
      const merged: CentralCustomizationConfig = {
        ...DEFAULT_CENTRAL_CUSTOMIZATION,
        ...parsed,
        tabs:
          Array.isArray(parsed.tabs) && parsed.tabs.length > 0 ? parsed.tabs : DEFAULT_CENTRAL_TABS,
        sections:
          Array.isArray(parsed.sections) && parsed.sections.length > 0
            ? parsed.sections
            : DEFAULT_CENTRAL_SECTIONS,
      }
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged))
      } catch {
        /* intentionally ignored */
      }
      return merged
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[centralCustomizationService] Erro ao buscar app_settings:', err)
    }
  }

  // Fallback local
  try {
    const local = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (local) {
      return {
        ...DEFAULT_CENTRAL_CUSTOMIZATION,
        ...JSON.parse(local),
      }
    }
  } catch {
    /* intentionally ignored */
  }

  return DEFAULT_CENTRAL_CUSTOMIZATION
}

export async function saveCentralCustomizationConfig(
  config: CentralCustomizationConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(config))
    window.dispatchEvent(new CustomEvent('centralCustomizationUpdated', { detail: config }))
  } catch {
    /* intentionally ignored */
  }

  const payload = {
    key: SETTING_KEY,
    value_text: JSON.stringify(config),
    description:
      'Personalização Avançada da /central (Admin Master): abas, seções e textos dos boletins',
  }

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY}'`, { requestKey: null })

    await pb.collection('app_settings').update(existing.id, payload, { requestKey: null })
    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create(payload, { requestKey: null })
        return { success: true, persistedInCloud: true }
      } catch (createErr) {
        console.warn('Erro ao criar central_customization_config:', createErr)
        return { success: true, persistedInCloud: false }
      }
    }
    console.warn('Erro ao salvar central_customization_config:', err)
    return { success: true, persistedInCloud: false }
  }
}
