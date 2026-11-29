import pb from '@/lib/pocketbase/client'

export interface BoardAiCard {
  title: string
  content: string
}

export interface BoardAiResult {
  cards: BoardAiCard[]
}

/**
 * IA de layouts de quadro — espelha mindMapAi.ts.
 * SEMPRE via pb.send (nunca fetch com caminho relativo: bate no host estático e dá 405).
 */
export async function generateBoardLayout(prompt: string): Promise<BoardAiResult> {
  const resp = await pb.send('/backend/v1/typing-lab/canvas/generate', {
    method: 'POST',
    body: JSON.stringify({ type: 'board', prompt }),
  })

  // Normaliza {data:...} vs corpo direto
  const payload = (resp && typeof resp === 'object' && 'data' in resp ? resp.data : resp) as
    | { cards?: BoardAiCard[] }
    | undefined

  const cards = Array.isArray(payload?.cards) ? payload!.cards : []
  return {
    cards: cards
      .filter((c) => c && typeof c.title === 'string')
      .map((c) => ({ title: c.title, content: typeof c.content === 'string' ? c.content : '' })),
  }
}
