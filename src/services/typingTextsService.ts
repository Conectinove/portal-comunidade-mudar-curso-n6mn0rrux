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
