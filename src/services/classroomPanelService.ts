import pb from '@/lib/pocketbase/client'

export interface ClassroomQuickLink {
  id: string
  label: string
  href: string
  icon: string // lucide icon identifier
  description?: string
  badge?: string
  visible: boolean
  isExternal?: boolean
}

export interface ClassroomProgramItem {
  id: string
  title: string
  subtitle: string
  tag: string
  color: string
  href: string
  actionLabel: string
  icon: string
  visible: boolean
  order: number
}

export interface ClassroomMenuTab {
  id: string
  label: string
  icon: string
  viewMode: 'modern' | 'tracks' | 'excel' | 'all'
  visible: boolean
}

export interface ClassroomPanelConfig {
  headerTitle: string
  headerSubtitle: string
  quickTipTitle: string
  quickTipContent: string
  quickTipVisible: boolean
  tabs: ClassroomMenuTab[]
  quickLinks: ClassroomQuickLink[]
  programs: ClassroomProgramItem[]
  featuredSectionVisible: boolean
}

export const DEFAULT_CLASSROOM_PANEL_CONFIG: ClassroomPanelConfig = {
  headerTitle: 'Sala de Aula Virtual',
  headerSubtitle:
    'Acesse suas aulas interativas, simulados, materiais e certificações oficiais MudarCurso.',
  quickTipTitle: 'Dica do Professor',
  quickTipContent:
    'Assista às aulas práticas e teste seus conhecimentos com os simulados ao final de cada módulo para acumular mais XP!',
  quickTipVisible: true,
  tabs: [
    {
      id: 'tab-modern',
      label: 'Sala Interativa',
      icon: 'Sparkles',
      viewMode: 'modern',
      visible: true,
    },
    {
      id: 'tab-tracks',
      label: 'Trilhas de Aprendizagem',
      icon: 'Compass',
      viewMode: 'tracks',
      visible: true,
    },
    {
      id: 'tab-excel',
      label: 'Aulas & Módulos',
      icon: 'BookOpen',
      viewMode: 'excel',
      visible: true,
    },
    {
      id: 'tab-catalog',
      label: 'Catálogo de Cursos',
      icon: 'GraduationCap',
      viewMode: 'all',
      visible: true,
    },
  ],
  quickLinks: [
    {
      id: 'link-simulado',
      label: 'Simulados & Provas',
      href: '/comunidade/simulado',
      icon: 'FileQuestion',
      description: 'Teste seus conhecimentos em tempo real',
      badge: 'Treino',
      visible: true,
    },
    {
      id: 'link-materiais',
      label: 'Materiais de Apoio',
      href: '/comunidade/materiais',
      icon: 'FolderDown',
      description: 'Apostilas, PDFs, slides e códigos-fonte',
      badge: 'Download',
      visible: true,
    },
    {
      id: 'link-certificados',
      label: 'Meus Certificados',
      href: '/comunidade/certificados',
      icon: 'Award',
      description: 'Emita e valide seus certificados oficiais',
      badge: 'MEC',
      visible: true,
    },
    {
      id: 'link-playbook',
      label: 'Playbook do Aluno',
      href: '/aluno/playbook',
      icon: 'BookMarked',
      description: 'Guia definitivo de estudos e metodologia',
      badge: 'Novo',
      visible: true,
    },
    {
      id: 'link-portal-aluno',
      label: 'Portal do Aluno',
      href: '/aluno',
      icon: 'UserCheck',
      description: 'Frequência, notas, financeiro e rematrícula',
      visible: true,
    },
    {
      id: 'link-digitacao',
      label: 'Typing Lab',
      href: '/typing-lab',
      icon: 'Keyboard',
      description: 'Treine velocidade e precisão de digitação',
      badge: 'Lab',
      visible: true,
    },
  ],
  programs: [
    {
      id: 'prog-informatica',
      title: 'Informática Essencial',
      subtitle: 'Windows 11, Word, Excel, PowerPoint e Internet',
      tag: 'Trilha Principal',
      color: '#6366f1',
      href: '/comunidade/sala-de-aula',
      actionLabel: 'Continuar Aula',
      icon: 'Monitor',
      visible: true,
      order: 1,
    },
    {
      id: 'prog-redacao',
      title: 'Redação Nota 1000',
      subtitle: 'Método em 5 etapas para vestibulares e concursos',
      tag: 'Metodologia',
      color: '#f59e0b',
      href: '/comunidade/sala-de-aula',
      actionLabel: 'Ver Módulos',
      icon: 'PenTool',
      visible: true,
      order: 2,
    },
    {
      id: 'prog-serpro',
      title: 'Formação SERPRÓ Concursos',
      subtitle: 'Legislação, Raciocínio Lógico e Governança de TI',
      tag: 'Carreira Pública',
      color: '#0ea5e9',
      href: '/curso/serpro',
      actionLabel: 'Acessar Trilha',
      icon: 'ShieldCheck',
      visible: true,
      order: 3,
    },
    {
      id: 'prog-marketing',
      title: 'Marketing & Criação Digital',
      subtitle: 'Design, redes sociais, storytelling e IA',
      tag: 'Profissão Digital',
      color: '#ec4899',
      href: '/comunidade/carreiras',
      actionLabel: 'Explorar Carreira',
      icon: 'Sparkles',
      visible: true,
      order: 4,
    },
  ],
  featuredSectionVisible: true,
}

const SETTINGS_KEY = 'classroom_panel_config'
const LOCAL_CACHE_KEY = 'mc_classroom_panel_config'

const safeParseConfig = (raw: string): ClassroomPanelConfig | null => {
  try {
    return JSON.parse(raw) as ClassroomPanelConfig
  } catch {
    return null
  }
}

export async function getClassroomPanelConfig(): Promise<ClassroomPanelConfig> {
  // 1. Tenta carregar do PocketBase (app_settings — campos reais: key, value_text)
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem<{ id: string; key: string; value_text: string }>(
        `key = "${SETTINGS_KEY}"`,
        { requestKey: null },
      )
    const parsedValue: ClassroomPanelConfig | null = record?.value_text
      ? safeParseConfig(record.value_text)
      : null
    if (parsedValue && typeof parsedValue === 'object') {
      const merged: ClassroomPanelConfig = {
        ...DEFAULT_CLASSROOM_PANEL_CONFIG,
        ...parsedValue,
        tabs:
          Array.isArray(parsedValue.tabs) && parsedValue.tabs.length > 0
            ? parsedValue.tabs
            : DEFAULT_CLASSROOM_PANEL_CONFIG.tabs,
        quickLinks:
          Array.isArray(parsedValue.quickLinks) && parsedValue.quickLinks.length > 0
            ? parsedValue.quickLinks
            : DEFAULT_CLASSROOM_PANEL_CONFIG.quickLinks,
        programs:
          Array.isArray(parsedValue.programs) && parsedValue.programs.length > 0
            ? parsedValue.programs
            : DEFAULT_CLASSROOM_PANEL_CONFIG.programs,
      }
      try {
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(merged))
      } catch {
        // storage quota fallback
      }
      return merged
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('Erro ao carregar classroom_panel_config do app_settings:', err)
    }
  }

  // 2. Fallback para localStorage
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(LOCAL_CACHE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        return {
          ...DEFAULT_CLASSROOM_PANEL_CONFIG,
          ...parsed,
        }
      }
    } catch {
      // json error
    }
  }

  return DEFAULT_CLASSROOM_PANEL_CONFIG
}

export async function saveClassroomPanelConfig(
  config: ClassroomPanelConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  // Sempre atualiza o cache local imediatamente
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(config))
      window.dispatchEvent(new CustomEvent('classroomPanelConfigUpdated', { detail: config }))
    } catch {
      // storage quota fallback
    }
  }

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem<{ id: string }>(`key = "${SETTINGS_KEY}"`, { requestKey: null })

    await pb.collection('app_settings').update(existing.id, {
      value_text: JSON.stringify(config),
    })
    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create({
          key: SETTINGS_KEY,
          value_text: JSON.stringify(config),
          description: 'Configuração do painel da sala de aula virtual',
        })
        return { success: true, persistedInCloud: true }
      } catch (createErr) {
        console.warn('Erro ao criar registro classroom_panel_config:', createErr)
        return { success: true, persistedInCloud: false }
      }
    }
    console.warn('Erro ao atualizar classroom_panel_config no app_settings:', err)
    return { success: true, persistedInCloud: false }
  }
}

export async function resetClassroomPanelConfig(): Promise<ClassroomPanelConfig> {
  await saveClassroomPanelConfig(DEFAULT_CLASSROOM_PANEL_CONFIG)
  return DEFAULT_CLASSROOM_PANEL_CONFIG
}
