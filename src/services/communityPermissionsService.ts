import pb from '@/lib/pocketbase/client'

export type UserRoleType = 'admin_master' | 'professor' | 'estudante'

export interface CommunityPermissionsConfig {
  central: {
    canCreate: {
      admin_master: boolean // sempre true
      professor: boolean
      estudante: boolean
    }
  }
  feed: {
    canCreate: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    canComment: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    canLike: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
  }
  sections: {
    feed: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    eventos: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    webinars?: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    forum?: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    gamificacao?: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    grupos: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    ranking: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
    recompensas: {
      admin_master: boolean
      professor: boolean
      estudante: boolean
    }
  }
}
export const DEFAULT_COMMUNITY_PERMISSIONS: CommunityPermissionsConfig = {
  central: {
    canCreate: {
      admin_master: true,
      professor: true,
      estudante: false,
    },
  },
  feed: {
    canCreate: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    canComment: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    canLike: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
  },
  sections: {
    feed: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    webinars: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    forum: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    gamificacao: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    eventos: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    grupos: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    ranking: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
    recompensas: {
      admin_master: true,
      professor: true,
      estudante: true,
    },
  },
}

const SETTING_KEY = 'community_permissions_config'
let memoryCache: CommunityPermissionsConfig | null = null

export async function getCommunityPermissions(): Promise<CommunityPermissionsConfig> {
  if (memoryCache) return memoryCache

  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text)
      const merged: CommunityPermissionsConfig = {
        central: {
          canCreate: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.central.canCreate,
            ...(parsed.central?.canCreate || {}),
            admin_master: true,
          },
        },
        feed: {
          canCreate: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.feed.canCreate,
            ...(parsed.feed?.canCreate || {}),
            admin_master: true,
          },
          canComment: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.feed.canComment,
            ...(parsed.feed?.canComment || {}),
            admin_master: true,
          },
          canLike: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.feed.canLike,
            ...(parsed.feed?.canLike || {}),
            admin_master: true,
          },
        },
        sections: {
          feed: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.sections.feed,
            ...(parsed.sections?.feed || {}),
            admin_master: true,
          },
          eventos: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.sections.eventos,
            ...(parsed.sections?.eventos || {}),
            admin_master: true,
          },
          webinars: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.sections.webinars!,
            ...(parsed.sections?.webinars || {}),
            admin_master: true,
          },
          forum: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.sections.forum!,
            ...(parsed.sections?.forum || {}),
            admin_master: true,
          },
          gamificacao: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.sections.gamificacao!,
            ...(parsed.sections?.gamificacao || {}),
            admin_master: true,
          },
          grupos: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.sections.grupos,
            ...(parsed.sections?.grupos || {}),
            admin_master: true,
          },
          ranking: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.sections.ranking,
            ...(parsed.sections?.ranking || {}),
            admin_master: true,
          },
          recompensas: {
            ...DEFAULT_COMMUNITY_PERMISSIONS.sections.recompensas,
            ...(parsed.sections?.recompensas || {}),
            admin_master: true,
          },
        },
      }
      memoryCache = merged
      return merged
    }
  } catch (err) {
    // Configuração ainda não salva, retorna padrão
  }

  memoryCache = DEFAULT_COMMUNITY_PERMISSIONS
  return DEFAULT_COMMUNITY_PERMISSIONS
}

export async function saveCommunityPermissions(
  config: CommunityPermissionsConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  // Garantir que admin_master nunca perde acesso essencial
  const sanitized: CommunityPermissionsConfig = {
    ...config,
    central: {
      ...config.central,
      canCreate: {
        ...config.central.canCreate,
        admin_master: true,
      },
    },
    feed: {
      ...config.feed,
      canCreate: {
        ...config.feed.canCreate,
        admin_master: true,
      },
      canComment: {
        ...config.feed.canComment,
        admin_master: true,
      },
      canLike: {
        ...config.feed.canLike,
        admin_master: true,
      },
    },
    sections: {
      feed: { ...config.sections.feed, admin_master: true },
      eventos: { ...config.sections.eventos, admin_master: true },
      webinars: {
        ...(config.sections.webinars || { admin_master: true, professor: true, estudante: true }),
        admin_master: true,
      },
      forum: {
        ...(config.sections.forum || { admin_master: true, professor: true, estudante: true }),
        admin_master: true,
      },
      gamificacao: {
        ...(config.sections.gamificacao || {
          admin_master: true,
          professor: true,
          estudante: true,
        }),
        admin_master: true,
      },
      grupos: { ...config.sections.grupos, admin_master: true },
      ranking: { ...config.sections.ranking, admin_master: true },
      recompensas: { ...config.sections.recompensas, admin_master: true },
    },
  }

  memoryCache = sanitized
  const valueJson = JSON.stringify(sanitized)

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    if (existing?.id) {
      await pb.collection('app_settings').update(
        existing.id,
        {
          value_text: valueJson,
          description: 'Permissões de Acesso e Seções da Comunidade (Admin Master)',
        },
        { requestKey: null },
      )
    } else {
      await pb.collection('app_settings').create(
        {
          key: SETTING_KEY,
          value_text: valueJson,
          description: 'Permissões de Acesso e Seções da Comunidade (Admin Master)',
        },
        { requestKey: null },
      )
    }
    return { success: true, persistedInCloud: true }
  } catch (err) {
    console.warn('[communityPermissionsService] Falha ao persistir no cloud, usando memória:', err)
    return { success: true, persistedInCloud: false }
  }
}
