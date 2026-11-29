import pb from '@/lib/pocketbase/client'
import type { StudyMaterialRecord } from '@/types/community'

const COLLECTION = 'study_materials'

/** Registra o arquivo no FormData do PocketBase (upload nativo). */
export function appendMaterialFile(fd: FormData, file: File) {
  fd.append('file', file)
}

export type StudyMaterialDraft = {
  title: string
  description: string
  track: string
  type: string
  external_url: string
  html_content: string
  published: boolean
  file?: File | null
}

function draftToForm(draft: StudyMaterialDraft) {
  const fd = new FormData()
  fd.append('title', draft.title.trim())
  fd.append('description', draft.description?.trim() ?? '')
  fd.append('track', draft.track)
  fd.append('type', draft.type)
  fd.append('external_url', draft.external_url?.trim() ?? '')
  fd.append('html_content', draft.html_content ?? '')
  fd.append('published', String(draft.published ?? true))
  if (draft.file) appendMaterialFile(fd, draft.file)
  return fd
}

/** Criação real — nunca id 'local-temp' (o fallback silencioso causou 404 em produção). */
export async function createMaterial(draft: StudyMaterialDraft) {
  return pb.collection(COLLECTION).create<StudyMaterialRecord>(draftToForm(draft))
}

export async function updateMaterial(id: string, draft: StudyMaterialDraft) {
  if (!id || id === 'local-temp') {
    throw new Error('ID de material inválido — não é possível salvar um registro temporário.')
  }
  return pb.collection(COLLECTION).update<StudyMaterialRecord>(id, draftToForm(draft))
}

export async function deleteMaterial(id: string) {
  if (!id || id === 'local-temp') {
    throw new Error('ID de material inválido — não é possível excluir um registro temporário.')
  }
  return pb.collection(COLLECTION).delete(id)
}
