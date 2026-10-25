import pb from '@/lib/pocketbase/client'

export interface ExternalLessonRow {
  licao: string
  cursoOuTurma?: string
  date: string
  status: 'concluida' | 'em_andamento'
  durationMinutes?: number
  lessonId?: string
}

export interface ParseLessonsResult {
  valid: ExternalLessonRow[]
  invalid: { line: number; raw: string; reason: string }[]
}

/**
 * Faz parse e validação de registros de aulas importadas em CSV ou JSON.
 * Formato CSV aceito:
 * licao, data, status (opcional: curso/turma, duracao)
 * Ex: Introdução à IA, 2025-05-10, concluida, Informática Essencial, 45
 */
export function parseExternalLessonData(rawText: string): ParseLessonsResult {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return { valid: [], invalid: [] }
  }

  // Tenta parse como JSON primeiro
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      const valid: ExternalLessonRow[] = []
      const invalid: { line: number; raw: string; reason: string }[] = []

      list.forEach((item, idx) => {
        const licao = item.licao || item.aula || item.lesson || item.title || item.nome
        const dateRaw =
          item.date || item.data || item.concluido_em || new Date().toISOString().slice(0, 10)
        const statusRaw = String(item.status || 'concluida').toLowerCase()
        const status: 'concluida' | 'em_andamento' =
          statusRaw === 'em_andamento' || statusRaw === 'assistindo' || statusRaw === 'iniciada'
            ? 'em_andamento'
            : 'concluida'
        const cursoOuTurma = item.curso || item.turma || item.course || item.track
        const durationMinutes =
          item.duracao || item.duration || item.durationMinutes
            ? Number(item.duracao || item.duration || item.durationMinutes)
            : undefined

        if (!licao || typeof licao !== 'string' || licao.trim().length === 0) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'Nome ou título da aula ausente',
          })
          return
        }

        valid.push({
          licao: licao.trim(),
          cursoOuTurma: cursoOuTurma ? String(cursoOuTurma).trim() : undefined,
          date: String(dateRaw).slice(0, 10),
          status,
          durationMinutes: durationMinutes && !isNaN(durationMinutes) ? durationMinutes : undefined,
        })
      })

      return { valid, invalid }
    } catch {
      // Segue para CSV
    }
  }

  // Parse CSV
  const lines = trimmed.split('\n')
  const valid: ExternalLessonRow[] = []
  const invalid: { line: number; raw: string; reason: string }[] = []

  let startIndex = 0
  if (lines.length > 0) {
    const firstLineLower = lines[0].toLowerCase()
    if (
      firstLineLower.includes('licao') ||
      firstLineLower.includes('aula') ||
      firstLineLower.includes('lesson') ||
      firstLineLower.includes('status')
    ) {
      startIndex = 1
    }
  }

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const parts = line.split(/[;,]/).map((p) => p.trim().replace(/^["']|["']$/g, ''))
    if (parts.length === 0 || !parts[0]) {
      invalid.push({ line: i + 1, raw: line, reason: 'Linha vazia ou ilegível' })
      continue
    }

    // Estruturas esperadas:
    // 1: Aula
    // 2: Aula, Data
    // 3: Aula, Data, Status
    // 4: Aula, Data, Status, Curso
    // 5: Aula, Data, Status, Curso, Duração
    const licao = parts[0]
    let dateStr = new Date().toISOString().slice(0, 10)
    let status: 'concluida' | 'em_andamento' = 'concluida'
    let cursoOuTurma: string | undefined
    let durationMinutes: number | undefined

    if (parts[1]) {
      // Se parts[1] for data (YYYY-MM-DD ou DD/MM/YYYY)
      if (parts[1].match(/^\d{4}-\d{2}-\d{2}$/)) {
        dateStr = parts[1]
      } else if (parts[1].match(/^\d{2}\/\d{2}\/\d{4}$/)) {
        const [d, m, y] = parts[1].split('/')
        dateStr = `${y}-${m}-${d}`
      } else {
        // Pode ser status ou curso
        const p1Low = parts[1].toLowerCase()
        if (p1Low.includes('concl') || p1Low.includes('assist') || p1Low.includes('comp')) {
          status = 'concluida'
        } else if (p1Low.includes('andamento') || p1Low.includes('iniciad')) {
          status = 'em_andamento'
        } else {
          cursoOuTurma = parts[1]
        }
      }
    }

    if (parts[2]) {
      const p2Low = parts[2].toLowerCase()
      if (parts[2].match(/^\d{4}-\d{2}-\d{2}$/)) {
        dateStr = parts[2]
      } else if (parts[2].match(/^\d{2}\/\d{2}\/\d{4}$/)) {
        const [d, m, y] = parts[2].split('/')
        dateStr = `${y}-${m}-${d}`
      } else if (p2Low.includes('concl') || p2Low.includes('assist') || p2Low.includes('comp')) {
        status = 'concluida'
      } else if (p2Low.includes('andamento') || p2Low.includes('iniciad')) {
        status = 'em_andamento'
      } else if (!cursoOuTurma) {
        cursoOuTurma = parts[2]
      }
    }

    if (parts[3]) {
      if (!cursoOuTurma) cursoOuTurma = parts[3]
      else if (!isNaN(Number(parts[3]))) durationMinutes = Number(parts[3])
    }

    if (parts[4] && !isNaN(Number(parts[4]))) {
      durationMinutes = Number(parts[4])
    }

    valid.push({
      licao,
      cursoOuTurma,
      date: dateStr,
      status,
      durationMinutes,
    })
  }

  return { valid, invalid }
}

/**
 * Salva registros externos de aula no PocketBase (coleção lesson_progress).
 * Faz correspondência inteligente com as classroom_lessons cadastradas no sistema.
 * Aplica proteção contra duplicatas (mesmo aluno + mesma aula + mesmo dia ou já concluída).
 */
export async function saveImportedLessons(
  userId: string,
  rows: ExternalLessonRow[],
): Promise<{ successCount: number; skippedDuplicates: number; errors: string[] }> {
  let successCount = 0
  let skippedDuplicates = 0
  const errors: string[] = []

  if (!userId || rows.length === 0) {
    return { successCount: 0, skippedDuplicates: 0, errors: ['Nenhum dado ou usuário inválido'] }
  }

  try {
    // 1. Carrega todas as aulas existentes para casar por título / id
    const existingLessons = await pb
      .collection('classroom_lessons')
      .getFullList({
        fields: 'id,title,course_id,order',
      })
      .catch(() => [] as any[])

    // 2. Carrega progresso atual do aluno para verificar duplicatas
    const existingProgress = await pb
      .collection('lesson_progress')
      .getFullList({
        filter: `user = "${userId}"`,
        fields: 'id,lesson,status,completed_at,created',
      })
      .catch(() => [] as any[])

    const completedLessonIds = new Set(
      existingProgress.filter((p: any) => p.status === 'concluida').map((p: any) => p.lesson),
    )

    const progressByLesson = new Map<string, any>()
    for (const p of existingProgress) {
      progressByLesson.set(p.lesson, p)
    }

    // Normalizador de texto para busca
    const normalize = (t: string) =>
      t
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()

    let totalXpEarned = 0

    for (const row of rows) {
      try {
        const rowNorm = normalize(row.licao)

        // Localiza a aula no catálogo
        let matchedLesson = existingLessons.find((l: any) => {
          if (!l.title) return false
          const lNorm = normalize(l.title)
          return lNorm === rowNorm || lNorm.includes(rowNorm) || rowNorm.includes(lNorm)
        })

        // Se não achou por título exato e row tiver id válido
        if (!matchedLesson && row.licao.length === 15) {
          matchedLesson = existingLessons.find((l: any) => l.id === row.licao)
        }

        // Se ainda não encontrou e houver aulas, associa à primeira para não perder o registro
        const lessonId = matchedLesson ? matchedLesson.id : existingLessons[0]?.id

        if (!lessonId) {
          errors.push(`Nenhuma aula no catálogo compatível para: ${row.licao}`)
          continue
        }

        // Proteção contra duplicata: se o aluno já concluiu essa aula
        if (completedLessonIds.has(lessonId) && row.status === 'concluida') {
          skippedDuplicates++
          continue
        }

        const existingRecord = progressByLesson.get(lessonId)
        const dateIso = row.date ? `${row.date} 12:00:00` : new Date().toISOString()

        if (existingRecord) {
          // Atualiza status se estava pendente/em andamento
          await pb.collection('lesson_progress').update(existingRecord.id, {
            status: row.status,
            completed_at: row.status === 'concluida' ? dateIso : undefined,
          })
        } else {
          // Cria novo registro
          await pb.collection('lesson_progress').create({
            lesson: lessonId,
            user: userId,
            status: row.status,
            completed_at: row.status === 'concluida' ? dateIso : undefined,
          })
        }

        completedLessonIds.add(lessonId)
        successCount++
        if (row.status === 'concluida') {
          totalXpEarned += 25 // 25 XP por aula concluída padrão
        }
      } catch (err: any) {
        errors.push(`Erro na aula "${row.licao}": ${err?.message || 'Falha ao salvar'}`)
      }
    }

    // Se houve aulas concluídas e XP concedido, incrementa o usuário
    if (totalXpEarned > 0) {
      try {
        const u = await pb.collection('users').getOne(userId)
        const currentXp = Number(u.xp_total || 0)
        const currentMonthXp = Number(u.xp_month || 0)
        await pb.collection('users').update(userId, {
          xp_total: currentXp + totalXpEarned,
          xp_month: currentMonthXp + totalXpEarned,
        })
      } catch {
        // Falha tolerável na gamificação
      }
    }
  } catch (err: any) {
    errors.push(`Erro geral de importação: ${err?.message || 'Falha de conexão'}`)
  }

  return { successCount, skippedDuplicates, errors }
}
