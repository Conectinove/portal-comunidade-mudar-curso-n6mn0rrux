import pb from '@/lib/pocketbase/client'

export interface DashboardBlockConfig {
  id: string
  label: string
  visible: boolean
  order: number
}

export const DEFAULT_DASHBOARD_BLOCKS: DashboardBlockConfig[] = [
  {
    id: 'ai_executive_summary',
    label: 'Resumo Estratégico com IA & Sugestões',
    visible: true,
    order: 1,
  },
  {
    id: 'audience_segmentation',
    label: 'Segmentação de Público & Audiência Real',
    visible: true,
    order: 2,
  },
  {
    id: 'visual_sales_funnel',
    label: 'Funil de Vendas Visual & Conversões',
    visible: true,
    order: 3,
  },
  {
    id: 'sales_report',
    label: 'Relatório Financeiro & Métodos de Pagamento',
    visible: true,
    order: 4,
  },
  {
    id: 'advanced_engagement',
    label: 'Métricas Avançadas de Engajamento & Retenção',
    visible: true,
    order: 5,
  },
  {
    id: 'community_reports',
    label: 'Relatórios da Comunidade (Gráficos & CSV)',
    visible: true,
    order: 6,
  },
  { id: 'google_analytics', label: 'Google Analytics 4 & Tráfego Web', visible: true, order: 7 },
  {
    id: 'ads_channels',
    label: 'Tráfego Pago & Redes de Anúncios (Google/TikTok/LinkedIn)',
    visible: true,
    order: 8,
  },
]

const STORAGE_KEY_PREFIX = 'mudarcurso_dashboard_layout_'

export async function getDashboardLayout(userId?: string): Promise<DashboardBlockConfig[]> {
  const effectiveUserId = userId || pb.authStore.model?.id

  // 1. Tentar ler do PocketBase user_settings
  if (effectiveUserId) {
    try {
      const records = await pb.collection('user_settings').getFullList({
        filter: `user = "${effectiveUserId}"`,
      })

      if (records.length > 0 && records[0].preferences) {
        let prefs = records[0].preferences
        if (typeof prefs === 'string') {
          try {
            prefs = JSON.parse(prefs)
          } catch {
            // ignore
          }
        }
        if (prefs && Array.isArray(prefs.dashboard_blocks) && prefs.dashboard_blocks.length > 0) {
          return mergeWithDefaults(prefs.dashboard_blocks)
        }
      }
    } catch {
      // Falha silenciosa de rede/permissão, segue para fallbacks
    }
  }

  // 2. Tentar ler de app_settings para layout global de admin_master
  try {
    const appSetting = await pb.collection('app_settings').getFullList({
      filter: 'key = "dashboard_master_layout"',
    })
    if (appSetting.length > 0 && appSetting[0].value) {
      let val = appSetting[0].value
      if (typeof val === 'string') {
        try {
          val = JSON.parse(val)
        } catch {
          // ignore
        }
      }
      if (Array.isArray(val) && val.length > 0) {
        return mergeWithDefaults(val)
      }
    }
  } catch {
    // segue para fallback local
  }

  // 3. Fallback LocalStorage
  if (typeof window !== 'undefined') {
    try {
      const local = localStorage.getItem(STORAGE_KEY_PREFIX + (effectiveUserId || 'guest'))
      if (local) {
        const parsed = JSON.parse(local)
        if (Array.isArray(parsed) && parsed.length > 0) {
          return mergeWithDefaults(parsed)
        }
      }
    } catch {
      // ignore
    }
  }

  return DEFAULT_DASHBOARD_BLOCKS
}

export async function saveDashboardLayout(
  blocks: DashboardBlockConfig[],
  userId?: string,
): Promise<boolean> {
  const effectiveUserId = userId || pb.authStore.model?.id

  // 1. Salvar no LocalStorage para resposta imediata offline
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(
        STORAGE_KEY_PREFIX + (effectiveUserId || 'guest'),
        JSON.stringify(blocks),
      )
    } catch {
      // ignore
    }
  }

  // 2. Salvar no PocketBase user_settings
  let savedUser = false
  if (effectiveUserId) {
    try {
      const existing = await pb.collection('user_settings').getFullList({
        filter: `user = "${effectiveUserId}"`,
      })

      if (existing.length > 0) {
        let currentPrefs = existing[0].preferences || {}
        if (typeof currentPrefs === 'string') {
          try {
            currentPrefs = JSON.parse(currentPrefs)
          } catch {
            currentPrefs = {}
          }
        }
        await pb.collection('user_settings').update(existing[0].id, {
          preferences: {
            ...currentPrefs,
            dashboard_blocks: blocks,
          },
        })
        savedUser = true
      } else {
        await pb.collection('user_settings').create({
          user: effectiveUserId,
          theme: 'system',
          notifications_email: true,
          notifications_whatsapp: true,
          preferences: {
            dashboard_blocks: blocks,
          },
        })
        savedUser = true
      }
    } catch (err) {
      console.warn('[dashboardCustomizationService] Não foi possível salvar em user_settings:', err)
    }
  }

  // 3. Se for admin master, salva também em app_settings (backup global)
  try {
    const isMaster =
      pb.authStore.model?.role === 'admin_master' || pb.authStore.model?.role === 'admin'

    if (isMaster) {
      const appRecord = await pb.collection('app_settings').getFullList({
        filter: 'key = "dashboard_master_layout"',
      })
      if (appRecord.length > 0) {
        await pb.collection('app_settings').update(appRecord[0].id, {
          value: JSON.stringify(blocks),
        })
      } else {
        await pb.collection('app_settings').create({
          key: 'dashboard_master_layout',
          value: JSON.stringify(blocks),
          description: 'Layout padrão dos blocos do dashboard de analytics',
        })
      }
    }
  } catch (e) {
    console.warn('[dashboardCustomizationService] app_settings global update failed:', e)
  }

  return savedUser
}

export async function resetDashboardLayout(userId?: string): Promise<DashboardBlockConfig[]> {
  const effectiveUserId = userId || pb.authStore.model?.id
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(STORAGE_KEY_PREFIX + (effectiveUserId || 'guest'))
    } catch {
      // ignore
    }
  }

  if (effectiveUserId) {
    try {
      const existing = await pb.collection('user_settings').getFullList({
        filter: `user = "${effectiveUserId}"`,
      })
      if (existing.length > 0) {
        let currentPrefs = existing[0].preferences || {}
        if (typeof currentPrefs === 'string') {
          try {
            currentPrefs = JSON.parse(currentPrefs)
          } catch {
            currentPrefs = {}
          }
        }
        delete currentPrefs.dashboard_blocks
        await pb.collection('user_settings').update(existing[0].id, {
          preferences: currentPrefs,
        })
      }
    } catch {
      // ignore
    }
  }

  return DEFAULT_DASHBOARD_BLOCKS
}

function mergeWithDefaults(saved: any[]): DashboardBlockConfig[] {
  const cleanSaved: DashboardBlockConfig[] = saved
    .filter((s) => s && typeof s.id === 'string')
    .map((s, idx) => ({
      id: s.id,
      label: s.label || s.id,
      visible: typeof s.visible === 'boolean' ? s.visible : true,
      order: typeof s.order === 'number' ? s.order : idx + 1,
    }))

  const savedIds = new Set(cleanSaved.map((s) => s.id))
  let maxOrder = cleanSaved.length > 0 ? Math.max(...cleanSaved.map((s) => s.order)) : 0

  for (const def of DEFAULT_DASHBOARD_BLOCKS) {
    if (!savedIds.has(def.id)) {
      maxOrder += 1
      cleanSaved.push({
        ...def,
        order: maxOrder,
      })
    }
  }

  return cleanSaved.sort((a, b) => a.order - b.order)
}
