import pb from '@/lib/pocketbase/client'

export type StudyGroupStatus = 'active' | 'archived'

export interface StudyGroupRecord {
  id: string
  name: string
  description?: string
  topic?: string
  cover_url?: string
  created_by?: string
  member_ids?: string[]
  is_public?: boolean
  max_members?: number
  status?: StudyGroupStatus
  created: string
  updated: string
  expand?: {
    created_by?: {
      id: string
      name?: string
      avatar?: string
      email?: string
    }
  }
}

export interface CreateStudyGroupInput {
  name: string
  description?: string
  topic?: string
  cover_url?: string
  is_public?: boolean
  max_members?: number
  status?: StudyGroupStatus
}

export async function listStudyGroups(): Promise<StudyGroupRecord[]> {
  try {
    const list = await pb.collection<StudyGroupRecord>('study_groups').getFullList({
      sort: '-created',
      expand: 'created_by',
      requestKey: null,
    })
    return list.map((item) => ({
      ...item,
      member_ids: Array.isArray(item.member_ids) ? item.member_ids : [],
    }))
  } catch (err) {
    console.warn('[studyGroupsService] Erro ao listar grupos:', err)
    return []
  }
}

export async function createStudyGroup(input: CreateStudyGroupInput): Promise<StudyGroupRecord> {
  const currentUserId = pb.authStore?.record?.id
  const payload = {
    ...input,
    created_by: currentUserId,
    member_ids: currentUserId ? [currentUserId] : [],
    is_public: input.is_public ?? true,
    status: input.status || 'active',
  }

  return pb.collection<StudyGroupRecord>('study_groups').create(payload, {
    expand: 'created_by',
    requestKey: null,
  })
}

export async function updateStudyGroup(
  id: string,
  input: Partial<CreateStudyGroupInput>,
): Promise<StudyGroupRecord> {
  return pb.collection<StudyGroupRecord>('study_groups').update(id, input, {
    expand: 'created_by',
    requestKey: null,
  })
}

export async function deleteStudyGroup(id: string): Promise<boolean> {
  return pb.collection('study_groups').delete(id, { requestKey: null })
}

/**
 * Alterna participação no grupo (adiciona ou remove userId de member_ids)
 */
export async function toggleGroupMembership(
  groupId: string,
  userId?: string,
): Promise<{ joined: boolean; member_ids: string[] }> {
  const targetUser = userId || pb.authStore?.record?.id
  if (!targetUser) throw new Error('Usuário não autenticado.')

  const group = await pb.collection<StudyGroupRecord>('study_groups').getOne(groupId, {
    requestKey: null,
  })

  const currentMembers: string[] = Array.isArray(group.member_ids) ? group.member_ids : []
  const isMember = currentMembers.includes(targetUser)

  let updatedMembers: string[]
  if (isMember) {
    updatedMembers = currentMembers.filter((id) => id !== targetUser)
  } else {
    if (group.max_members && currentMembers.length >= group.max_members) {
      throw new Error('Este grupo de estudos já atingiu a capacidade máxima de membros.')
    }
    updatedMembers = [...currentMembers, targetUser]
  }

  const updated = await pb
    .collection<StudyGroupRecord>('study_groups')
    .update(groupId, { member_ids: updatedMembers }, { requestKey: null })

  const finalMembers = Array.isArray(updated.member_ids) ? updated.member_ids : []
  return {
    joined: !isMember,
    member_ids: finalMembers,
  }
}
