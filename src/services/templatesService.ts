import pb from '@/lib/pocketbase/client'
import type { MagicAuthorBlock } from '@/types/community'

export interface LessonTemplateRecord {
  id: string
  name: string
  description?: string
  category?: string
  duration_minutes?: number
  tags?: string[]
  blocks?: MagicAuthorBlock[]
  content?: string
  lab_config?: any
  quiz_config?: any
  embeds?: any[]
  materials?: any[]
  is_official?: boolean
  created_by?: string
  created?: string
  updated?: string
}

export interface ModuleTemplateRecord {
  id: string
  name: string
  description?: string
  category?: string
  icon?: string
  badge_label?: string
  blocks?: MagicAuthorBlock[]
  lessons?: Array<{
    title: string
    description?: string
    duration_minutes?: number
    track?: string
  }>
  tecnica_text?: string
  mercado_text?: string
  portfolio_text?: string
  is_official?: boolean
  created_by?: string
  created?: string
  updated?: string
}

export async function listLessonTemplates(): Promise<LessonTemplateRecord[]> {
  try {
    return await pb.collection('lesson_templates').getFullList<LessonTemplateRecord>({
      sort: '-is_official,-created',
    })
  } catch (err) {
    console.warn('Erro ao listar templates de aula do backend:', err)
    return []
  }
}

export async function createLessonTemplate(
  data: Partial<LessonTemplateRecord>,
): Promise<LessonTemplateRecord> {
  const currentUserId = pb.authStore.record?.id || undefined
  return await pb.collection('lesson_templates').create<LessonTemplateRecord>({
    ...data,
    created_by: currentUserId,
  })
}

export async function updateLessonTemplate(
  id: string,
  data: Partial<LessonTemplateRecord>,
): Promise<LessonTemplateRecord> {
  return await pb.collection('lesson_templates').update<LessonTemplateRecord>(id, data)
}

export async function deleteLessonTemplate(id: string): Promise<boolean> {
  await pb.collection('lesson_templates').delete(id)
  return true
}

export async function listModuleTemplates(): Promise<ModuleTemplateRecord[]> {
  try {
    return await pb.collection('module_templates').getFullList<ModuleTemplateRecord>({
      sort: '-is_official,-created',
    })
  } catch (err) {
    console.warn('Erro ao listar templates de módulo do backend:', err)
    return []
  }
}

export async function createModuleTemplate(
  data: Partial<ModuleTemplateRecord>,
): Promise<ModuleTemplateRecord> {
  const currentUserId = pb.authStore.record?.id || undefined
  return await pb.collection('module_templates').create<ModuleTemplateRecord>({
    ...data,
    created_by: currentUserId,
  })
}

export async function updateModuleTemplate(
  id: string,
  data: Partial<ModuleTemplateRecord>,
): Promise<ModuleTemplateRecord> {
  return await pb.collection('module_templates').update<ModuleTemplateRecord>(id, data)
}

export async function deleteModuleTemplate(id: string): Promise<boolean> {
  await pb.collection('module_templates').delete(id)
  return true
}
