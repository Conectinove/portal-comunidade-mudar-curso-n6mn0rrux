import pocketbase from '@/lib/pocketbase/client'
import type { StudyMaterialRecord } from '@/types/community'

/**
 * Admin service para study_materials (Admin Master / Professor).
 * CREATE/UPDATE/DELETE via collection API, upload nativo via FormData do PocketBase.
 * Rejeita id 'local-temp' (registros locais do fallback offline do studentPortal).
 */
export interface StudyMaterialAdminPayload {
  title: string
  description?: string
  track: string
  type: 'PDF' | 'Resumo' | 'Embed' | 'HTML'
  file?: File | null
  external_url?: string
  html_content?: string
  published?: boolean
  is_premium?: boolean
  premium_teaser?: string
}

export const isStudyMaterialAdmin = (role?: string | null): role is 'admin_master' | 'professor' =>
  role === 'admin_master' || role === 'professor'

const assertRealId = (id: string) => {
  if (!id || id === 'local-temp' || id.startsWith('local-')) {
    throw new Error('Registro local não sincronizado — recarregue a página e tente novamente.')
  }
}

const buildFormData = (
  payload: Partial<StudyMaterialAdminPayload>,
  existing?: StudyMaterialRecord,
): FormData => {
  const fd = new FormData()
  fd.append('title', payload.title ?? existing?.title ?? '')
  if (payload.description !== undefined) fd.append('description', payload.description ?? '')
  if (payload.track) fd.append('track', payload.track)
  if (payload.type) fd.append('type', payload.type)
  if (payload.external_url !== undefined) fd.append('external_url', payload.external_url ?? '')
  if (payload.html_content !== undefined) fd.append('html_content', payload.html_content ?? '')
  if (payload.published !== undefined) fd.append('published', String(payload.published))
  if (payload.is_premium !== undefined) fd.append('is_premium', String(payload.is_premium))
  if (payload.premium_teaser !== undefined)
    fd.append('premium_teaser', payload.premium_teaser ?? '')
  if (payload.file instanceof File) fd.append('file', payload.file)
  return fd
}

export const createStudyMaterial = async (
  payload: StudyMaterialAdminPayload,
): Promise<StudyMaterialRecord> => {
  const user = pocketbase.authStore.record
  const fd = buildFormData(payload)
  fd.append('downloads_count', '0')
  fd.append('file_size_bytes', payload.file ? String(payload.file.size) : '0')
  if (user?.id) fd.append('uploaded_by', user.id)
  return (await pocketbase.send('/api/collections/study_materials/records', {
    method: 'POST',
    body: fd,
  })) as StudyMaterialRecord
}

export const updateStudyMaterial = async (
  id: string,
  payload: Partial<StudyMaterialAdminPayload>,
): Promise<StudyMaterialRecord> => {
  assertRealId(id)
  const fd = buildFormData(payload)
  return (await pocketbase.send(`/api/collections/study_materials/records/${id}`, {
    method: 'PATCH',
    body: fd,
  })) as StudyMaterialRecord
}

export const deleteStudyMaterial = async (id: string): Promise<void> => {
  assertRealId(id)
  await pocketbase.send(`/api/collections/study_materials/records/${id}`, { method: 'DELETE' })
}

export const toggleStudyMaterialPublished = async (
  material: StudyMaterialRecord,
): Promise<StudyMaterialRecord> =>
  updateStudyMaterial(material.id, { published: material.published === false })

/** Conta todos os materiais publicados (para o gate do portal). */
export const fetchPublishedMaterialsCount = async (): Promise<number> => {
  const res = (await pocketbase.send('/api/collections/study_materials/records', {
    method: 'GET',
    query: { filter: 'published=true', count: '1' },
  })) as { totalItems?: number }
  return res?.totalItems ?? 0
}
