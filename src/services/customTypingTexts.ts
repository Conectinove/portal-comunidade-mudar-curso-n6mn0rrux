// Textos personalizados salvos do Lab de Digitação: o aluno pode guardar um
// texto próprio (coleção custom_typing_texts, PocketBase) para reutilizar.
// Migração 1775000502 criou a coleção (dono-only); 1775000503 adicionou
// compartilhamento com a turma (campo shared_with_class → course_classes) e
// regras de leitura ampliadas (dono ou aluno matriculado na turma).
// 1775000504 adicionou o campo category (texto opcional) para organizar a lista.
import pb from '@/lib/pocketbase/client'

export interface CustomTypingText {
  id: string
  /** Id do dono do texto (para distinguir "meus" dos "da turma"). */
  userId: string
  title: string
  content: string
  /** Categoria livre (até 40 chars) definida pelo usuário; vazia = sem categoria. */
  category?: string
  /** Id da turma (course_classes) com a qual o texto foi compartilhado, se houver. */
  sharedWithClassId?: string
  /** Nome da turma resolvido via expand de shared_with_class. */
  sharedWithClassName?: string
  created: string
  updated: string
}

/** Estatísticas agregadas de treino de um texto salvo (sessões reais). */
export interface CustomTextStats {
  sessions: number
  bestWpm: number
  bestAccuracy: number
}

/** Limites de abuso: tamanho por texto e quantidade por usuário. */
export const CUSTOM_TEXT_MAX_CHARS = 10000
export const CUSTOM_TEXT_MAX_COUNT = 20
export const CUSTOM_TEXT_MIN_CHARS = 20

function mapItem(item: any): CustomTypingText {
  return {
    id: item.id,
    userId: item.user,
    title: item.title ?? 'Texto personalizado',
    content: item.content ?? '',
    category: (item.category || '').trim() || undefined,
    sharedWithClassId: item.shared_with_class || undefined,
    sharedWithClassName: item.expand?.shared_with_class?.name || undefined,
    created: item.created,
    updated: item.updated,
  }
}

/**
 * Lista os textos visíveis ao usuário logado: os próprios (dono) + os
 * compartilhados com uma turma em que ele está matriculado (regra da coleção
 * já filtra; aqui só pedimos sem filtro de dono e expandimos a turma).
 */
export async function listCustomTypingTexts(): Promise<CustomTypingText[]> {
  const userId = pb.authStore.record?.id
  if (!userId) return []
  try {
    const res = await pb.collection('custom_typing_texts').getFullList({
      filter: `user = "${userId}" || shared_with_class != ""`,
      sort: '-created',
      expand: 'shared_with_class',
      requestKey: null,
    })
    return res.items.map(mapItem)
  } catch (err) {
    console.error('Erro ao listar textos personalizados salvos:', err)
    return []
  }
}

/** Textos compartilhados com turmas em que o usuário está matriculado. */
export async function listSharedCustomTypingTexts(): Promise<CustomTypingText[]> {
  const userId = pb.authStore.record?.id
  if (!userId) return []
  try {
    const res = await pb.collection('enrollments').getFullList({
      filter: `student = "${userId}" && class != ""`,
      requestKey: null,
    })
    const classIds = Array.from(new Set(res.items.map((e: any) => e.class).filter(Boolean)))
    if (classIds.length === 0) return []
    const res2 = await pb.collection('custom_typing_texts').getFullList({
      filter: classIds.map((id) => `shared_with_class = "${id}"`).join(' || '),
      sort: '-created',
      expand: 'shared_with_class',
      requestKey: null,
    })
    return res2.items.map(mapItem)
  } catch (err) {
    console.error('Erro ao listar textos compartilhados com a turma:', err)
    return []
  }
}

/** Quantos textos salvos o usuário já tem (para o limite de quantidade). */
export async function countCustomTypingTexts(): Promise<number> {
  const userId = pb.authStore.record?.id
  if (!userId) return 0
  try {
    const res = await pb.collection('custom_typing_texts').getList(1, 1, {
      filter: `user = "${userId}"`,
      requestKey: null,
    })
    return res.totalItems
  } catch (err) {
    console.error('Erro ao contar textos personalizados salvos:', err)
    return 0
  }
}

/**
 * Salva um texto personalizado. Valida os limites ANTES de gravar para dar
 * mensagem amigável em vez de erro genérico do backend.
 */
export async function saveCustomTypingText(
  title: string,
  content: string,
  category?: string,
): Promise<{ ok: boolean; error?: string }> {
  const userId = pb.authStore.record?.id
  if (!userId) return { ok: false, error: 'Faça login para salvar textos personalizados.' }

  const trimmed = content.trim()
  if (trimmed.length < CUSTOM_TEXT_MIN_CHARS) {
    return {
      ok: false,
      error: `O texto precisa de pelo menos ${CUSTOM_TEXT_MIN_CHARS} caracteres.`,
    }
  }
  if (trimmed.length > CUSTOM_TEXT_MAX_CHARS) {
    return {
      ok: false,
      error: `O texto passou do limite de ${CUSTOM_TEXT_MAX_CHARS.toLocaleString('pt-BR')} caracteres.`,
    }
  }

  try {
    const total = await countCustomTypingTexts()
    if (total >= CUSTOM_TEXT_MAX_COUNT) {
      return {
        ok: false,
        error: `Você já tem ${CUSTOM_TEXT_MAX_COUNT} textos salvos (o limite). Exclua um para salvar outro.`,
      }
    }
    await pb.collection('custom_typing_texts').create(
      {
        user: userId,
        title: (title.trim() || 'Texto personalizado').slice(0, 80),
        content: trimmed,
        category: (category ?? '').trim().slice(0, 40),
      },
      { requestKey: null },
    )
    return { ok: true }
  } catch (err) {
    console.error('Erro ao salvar texto personalizado:', err)
    return { ok: false, error: 'Não foi possível salvar o texto. Tente novamente.' }
  }
}

/**
 * Atualiza um texto salvo do próprio usuário (editor): troca nome, categoria
 * e/ou conteúdo por cima do MESMO registro — nada de duplicar.
 */
export async function updateCustomTypingText(
  id: string,
  title: string,
  content: string,
  category?: string,
): Promise<{ ok: boolean; error?: string }> {
  const userId = pb.authStore.record?.id
  if (!userId) return { ok: false, error: 'Faça login para editar seus textos.' }

  const trimmed = content.trim()
  if (trimmed.length < CUSTOM_TEXT_MIN_CHARS) {
    return {
      ok: false,
      error: `O texto precisa de pelo menos ${CUSTOM_TEXT_MIN_CHARS} caracteres.`,
    }
  }
  if (trimmed.length > CUSTOM_TEXT_MAX_CHARS) {
    return {
      ok: false,
      error: `O texto passou do limite de ${CUSTOM_TEXT_MAX_CHARS.toLocaleString('pt-BR')} caracteres.`,
    }
  }

  try {
    const record = await pb.collection('custom_typing_texts').getOne(id, { requestKey: null })
    if (!record || record.user !== userId) {
      return { ok: false, error: 'Você só pode editar os seus próprios textos.' }
    }
    await pb.collection('custom_typing_texts').update(
      id,
      {
        title: (title.trim() || 'Texto personalizado').slice(0, 80),
        content: trimmed,
        category: (category ?? '').trim().slice(0, 40),
      },
      { requestKey: null },
    )
    return { ok: true }
  } catch (err) {
    console.error('Erro ao editar texto personalizado:', err)
    return { ok: false, error: 'Não foi possível salvar as alterações. Tente novamente.' }
  }
}

/** Marca/desmarca um texto salvo como compartilhado com uma turma. */
export async function setCustomTypingTextShare(
  id: string,
  classId: string | null,
): Promise<boolean> {
  const userId = pb.authStore.record?.id
  if (!userId) return false
  try {
    const record = await pb.collection('custom_typing_texts').getOne(id, { requestKey: null })
    if (!record || record.user !== userId) return false
    await pb
      .collection('custom_typing_texts')
      .update(id, { shared_with_class: classId }, { requestKey: null })
    return true
  } catch (err) {
    console.error('Erro ao compartilhar texto com a turma:', err)
    return false
  }
}

/**
 * Estatísticas de treino por texto: agrega as sessões reais gravadas em
 * typing_sessions (o save grava licao = título do texto). Duas chamadas
 * baratas por lote de textos: contagem e melhor WPM/precisão.
 */
export async function fetchCustomTextStatsBatch(
  titles: string[],
): Promise<Record<string, CustomTextStats>> {
  const stats: Record<string, CustomTextStats> = {}
  const userId = pb.authStore.record?.id
  if (!userId || titles.length === 0) return stats

  const unique = Array.from(new Set(titles.filter(Boolean))).slice(0, CUSTOM_TEXT_MAX_COUNT)
  for (const title of unique) {
    stats[title] = { sessions: 0, bestWpm: 0, bestAccuracy: 0 }
  }

  try {
    const res = await pb.collection('typing_sessions').getList(1, 1, {
      filter: `user = "${userId}" && (${unique.map((t) => `licao = "${t.replace(/"/g, '\\"')}"`).join(' || ')})`,
      requestKey: null,
    })
    const total = res.totalItems
    if (total === 0) return stats

    // Busca apenas as sessões destes títulos (não todas as do usuário).
    const pageSize = 200
    const pages = Math.ceil(total / pageSize)
    for (let page = 1; page <= pages; page++) {
      const pageRes = await pb.collection('typing_sessions').getList(page, pageSize, {
        filter: `user = "${userId}" && (${unique.map((t) => `licao = "${t.replace(/"/g, '\\"')}"`).join(' || ')})`,
        requestKey: null,
      })
      for (const s of pageRes.items) {
        const key = s.licao
        if (!stats[key]) stats[key] = { sessions: 0, bestWpm: 0, bestAccuracy: 0 }
        stats[key].sessions += 1
        stats[key].bestWpm = Math.max(stats[key].bestWpm, s.wpm || 0)
        stats[key].bestAccuracy = Math.max(stats[key].bestAccuracy, s.accuracy || 0)
      }
    }
  } catch (err) {
    console.error('Erro ao carregar estatísticas de treino dos textos:', err)
  }
  return stats
}

/**
 * Turmas disponíveis para compartilhar um texto: as em que o usuário está
 * matriculado (aluno) + as em que ele é professor/admin da turma.
 */
export interface ShareableClass {
  id: string
  name: string
  courseTitle?: string
}

export async function listShareableClasses(): Promise<ShareableClass[]> {
  const userId = pb.authStore.record?.id
  if (!userId) return []
  try {
    const [enrollRes, teacherRes] = await Promise.all([
      pb.collection('enrollments').getFullList({
        filter: `student = "${userId}" && class != ""`,
        expand: 'class, class.course',
        requestKey: null,
      }),
      pb.collection('course_classes').getFullList({
        filter: `teacher = "${userId}"`,
        expand: 'course',
        requestKey: null,
      }),
    ])
    const map = new Map<string, ShareableClass>()
    for (const e of enrollRes.items as any[]) {
      const c = e.expand?.class
      if (!c) continue
      map.set(c.id, { id: c.id, name: c.name, courseTitle: c.expand?.course?.title })
    }
    for (const c of teacherRes.items as any[]) {
      if (!map.has(c.id)) {
        map.set(c.id, { id: c.id, name: c.name, courseTitle: c.expand?.course?.title })
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  } catch (err) {
    console.error('Erro ao listar turmas para compartilhar:', err)
    return []
  }
}

/** Exclui um texto salvo do próprio usuário. */
export async function deleteCustomTypingText(id: string): Promise<boolean> {
  try {
    await pb.collection('custom_typing_texts').delete(id, { requestKey: null })
    return true
  } catch (err) {
    console.error('Erro ao excluir texto personalizado:', err)
    return false
  }
}
