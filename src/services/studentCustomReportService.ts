import { pb } from '@/lib/pocketbase/client'

export interface SavedReportModel {
  id: string
  user: string
  title: string
  period_days: number
  included_sections: {
    digitacao: boolean
    aulas: boolean
    simulados: boolean
    metas: boolean
    xp: boolean
  }
  notes?: string
  created?: string
}

export async function listStudentSavedReports(userId: string): Promise<SavedReportModel[]> {
  try {
    const records = await pb.collection('student_saved_reports').getFullList({
      filter: `user = "${userId}"`,
      sort: '-created',
    })
    return records.map((r: any) => ({
      id: r.id,
      user: r.user,
      title: r.title,
      period_days: r.period_days || 30,
      included_sections: r.included_sections || {
        digitacao: true,
        aulas: true,
        simulados: true,
        metas: true,
        xp: true,
      },
      notes: r.notes || '',
      created: r.created,
    }))
  } catch (err) {
    console.warn('Erro ao listar relatórios salvos do aluno:', err)
    return []
  }
}

export async function saveStudentReportModel(
  userId: string,
  model: Omit<SavedReportModel, 'id' | 'user' | 'created'>,
): Promise<SavedReportModel> {
  const created = await pb.collection('student_saved_reports').create({
    user: userId,
    title: model.title,
    period_days: model.period_days,
    included_sections: model.included_sections,
    notes: model.notes || '',
  })

  return {
    id: created.id,
    user: created.user,
    title: created.title,
    period_days: created.period_days,
    included_sections: created.included_sections,
    notes: created.notes,
    created: created.created,
  }
}

export async function deleteStudentReportModel(id: string): Promise<boolean> {
  try {
    await pb.collection('student_saved_reports').delete(id)
    return true
  } catch {
    return false
  }
}
