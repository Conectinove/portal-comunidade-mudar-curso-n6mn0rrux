// src/services/labPracticeMaterialsService.ts
// Salvamento de materiais de prática do Typing Lab na Gestão de Textos
// (coleção lab_practice_materials — leitura/CRUD liberado para autenticados).
import pb from '@/lib/pocketbase/client'

export interface LabPracticeMaterialPayload {
  title: string
  content: string
  category?: string
  level?: string
  program_name?: string
  min_wpm?: number
  min_accuracy?: number
}

/** Cria um material de prática na Gestão de Textos do Typing Lab. */
export async function saveLabPracticeMaterial(
  data: LabPracticeMaterialPayload,
  labSlug = 'digitacao',
): Promise<Record<string, unknown>> {
  const content = data.content.trim()
  if (!content) {
    throw new Error('O conteúdo do exercício está vazio.')
  }
  return await pb.collection('lab_practice_materials').create({
    lab_slug: labSlug,
    title: data.title.trim() || 'Exercício IA',
    content,
    category: data.category?.trim() || 'Exercício IA',
    program_name: data.program_name?.trim() || 'Typing Lab',
    level: data.level || 'intermediario',
    min_wpm: Number(data.min_wpm) || 0,
    min_accuracy: Number(data.min_accuracy) || 0,
    active: true,
  })
}
