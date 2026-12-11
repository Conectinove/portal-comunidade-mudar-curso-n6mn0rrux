// Textos personalizados salvos do Lab de Digitação: o aluno pode guardar um
// texto próprio (coleção custom_typing_texts, PocketBase) para reutilizar.
// Coleção criada pela migração 1775000502, com regras restritas ao dono.
import pb from '@/lib/pocketbase/client'

export interface CustomTypingText {
  id: string
  title: string
  content: string
  created: string
  updated: string
}

/** Limites de abuso: tamanho por texto e quantidade por usuário. */
export const CUSTOM_TEXT_MAX_CHARS = 10000
export const CUSTOM_TEXT_MAX_COUNT = 20
export const CUSTOM_TEXT_MIN_CHARS = 20

/** Lista os textos salvos do usuário logado (dono — regra da coleção). */
export async function listCustomTypingTexts(): Promise<CustomTypingText[]> {
  const userId = pb.authStore.record?.id
  if (!userId) return []
  try {
    const res = await pb.collection('custom_typing_texts').getFullList({
      filter: `user = "${userId}"`,
      sort: '-created',
      requestKey: null,
    })
    return res.items.map((item) => ({
      id: item.id,
      title: item.title ?? 'Texto personalizado',
      content: item.content ?? '',
      created: item.created,
      updated: item.updated,
    }))
  } catch (err) {
    console.error('Erro ao listar textos personalizados salvos:', err)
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
      },
      { requestKey: null },
    )
    return { ok: true }
  } catch (err) {
    console.error('Erro ao salvar texto personalizado:', err)
    return { ok: false, error: 'Não foi possível salvar o texto. Tente novamente.' }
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
