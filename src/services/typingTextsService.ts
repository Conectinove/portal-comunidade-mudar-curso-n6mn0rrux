// src/services/typingTextsService.ts
// Gestão de conteúdo de digitação do /typing-lab (coleção typing_texts).
// Aluno lê textos ativos (com fallback local se vazio/erro); Admin Master/Professor edita.
import pb from '@/lib/pocketbase/client'

export interface TypingTextRecord {
  id: string
  title: string
  content: string
  difficulty: 'iniciante' | 'intermediario' | 'avancado' | string
  language: string
  topic: string
  active: boolean
  order: number
  created?: string
  updated?: string
}

export const TYPING_TEXT_FALLBACKS: Omit<TypingTextRecord, 'id' | 'created' | 'updated'>[] = [
  {
    title: 'Manifesto MudarCurso',
    content:
      'Transformar paixao em negocio vivo. Menos promessa, mais pratica. Valor que aparece no mundo e volta como renda. Cada linha digitada aqui e um passo a mais na direcao do seu proprio caminho.',
    difficulty: 'iniciante',
    language: 'pt-BR',
    topic: 'Textos Inspirados',
    active: true,
    order: 1,
  },
  {
    title: 'Linha Guia ASDF JKLÇ',
    content:
      'asdf jklç asdf jklç sad flk dad jak fla sad jak flk asd asd jkl jkl casa sola sala falta dados dados flores flores salta pasta massa lata colar daso falha',
    difficulty: 'iniciante',
    language: 'pt-BR',
    topic: 'Fundamentos ABNT2',
    active: true,
    order: 2,
  },
  {
    title: 'Dicas de Ergonomia e Postura',
    content:
      'Mantenha os pulsos levemente apoiados e os cotovelos em angulo de noventa graus. Os dedos devem descansar na linha guia e retornar a ela apos cada toque. Olhe para a tela, nao para o teclado.',
    difficulty: 'intermediario',
    language: 'pt-BR',
    topic: 'Boas Práticas',
    active: true,
    order: 3,
  },
]

/** Lista textos de digitação. onlyActive=true para a prática do aluno. */
export async function listTypingTexts(
  onlyActive = false,
  onlyLanguage?: string,
): Promise<TypingTextRecord[]> {
  try {
    const filters: string[] = []
    if (onlyActive) filters.push('active = true')
    if (onlyLanguage) filters.push(`language = "${onlyLanguage}"`)
    return await pb.collection('typing_texts').getFullList<TypingTextRecord>({
      filter: filters.length > 0 ? filters.join(' && ') : undefined,
      sort: 'order,created',
      requestKey: null,
    })
  } catch (err) {
    console.warn('[typingTexts] Erro ao listar typing_texts, usando fallback local:', err)
    return TYPING_TEXT_FALLBACKS.map((t, i) => ({
      ...t,
      id: `fallback-typing-${i + 1}`,
    }))
  }
}

/** Salva (cria ou atualiza) um texto de digitação. */
export async function saveTypingText(
  data: Partial<TypingTextRecord> & { title: string; content: string },
): Promise<TypingTextRecord> {
  const payload = {
    title: data.title.trim(),
    content: data.content.trim(),
    difficulty: data.difficulty || 'iniciante',
    language: data.language?.trim() || 'pt-BR',
    topic: data.topic?.trim() || 'Textos Inspirados',
    active: data.active !== false,
    order: Number(data.order) || 1,
  }

  if (data.id && !data.id.startsWith('fallback-')) {
    return await pb.collection('typing_texts').update<TypingTextRecord>(data.id, payload)
  }
  return await pb.collection('typing_texts').create<TypingTextRecord>(payload)
}

/** Ativa/desativa um texto (soft-delete pedagógico). */
export async function toggleTypingTextActive(id: string, active: boolean): Promise<void> {
  if (id.startsWith('fallback-')) return
  await pb.collection('typing_texts').update(id, { active })
}

/** Remove definitivamente um texto. */
export async function deleteTypingText(id: string): Promise<void> {
  if (id.startsWith('fallback-')) return
  await pb.collection('typing_texts').delete(id)
}

/** Duplica um texto (copia com sufixo no título, inativo até ativar). */
export async function duplicateTypingText(id: string): Promise<TypingTextRecord> {
  const all = await listTypingTexts(false)
  const original = all.find((t) => t.id === id)
  if (!original || original.id.startsWith('fallback-')) {
    throw new Error('Texto original não encontrado no banco de dados')
  }
  const copies = all.filter((t) => t.title.startsWith(original.title)).length
  return await pb.collection('typing_texts').create<TypingTextRecord>({
    title: `${original.title} (cópia${copies > 0 ? ` ${copies + 1}` : ''})`,
    content: original.content,
    difficulty: original.difficulty,
    language: original.language,
    topic: original.topic,
    active: false,
    order: (original.order || 1) + 1,
  })
}

/** Estatística de uso real de cada texto via typing_sessions confiáveis. */
export interface TypingTextUsage {
  [textId: string]: { sessions: number; avgWpm: number; avgAccuracy: number }
}

export async function computeTypingTextUsage(
  sessions: {
    material_id?: string
    duration_seconds: number
    correct_chars: number
    wpm: number
    accuracy: number
  }[],
): Promise<TypingTextUsage> {
  const map = new Map<string, { n: number; wpmSum: number; accSum: number }>()
  for (const s of sessions) {
    if (!s.material_id) continue
    if (s.duration_seconds < 5 || s.correct_chars <= 0) continue // critério confiável
    const cur = map.get(s.material_id) || { n: 0, wpmSum: 0, accSum: 0 }
    cur.n++
    cur.wpmSum += s.wpm
    cur.accSum += s.accuracy
    map.set(s.material_id, cur)
  }
  const out: TypingTextUsage = {}
  for (const [id, d] of map.entries()) {
    out[id] = {
      sessions: d.n,
      avgWpm: Math.round((d.wpmSum / d.n) * 10) / 10,
      avgAccuracy: Math.round(d.accSum / d.n),
    }
  }
  return out
}
