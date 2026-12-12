// Serviço do RANKING GLOBAL POR CATEGORIA do Lab de Digitação.
// Deriva 100% de dados reais: o campo `category` dos custom_typing_texts (a
// categoria gravada no texto salvo) + as sessões de typing_sessions, usando o
// MESMO critério isReliableSession dos demais rankings (duration>=5s,
// correct_chars>0 e wpm>0). A ligação é licao = título do texto (o save grava
// assim). Sem sessões para uma categoria: lista vazia — nunca números
// inventados.
import pb from '@/lib/pocketbase/client'
import type { CustomTypingText } from './customTypingTexts'
import { listCustomTypingTexts } from './customTypingTexts'
import type { TypingSessionRecord } from './labTypingSessions'

export interface CategoryRankingItem {
  userId: string
  userName: string
  userEmail: string
  /** Melhor WPM confiável dentro da categoria. */
  bestWpm: number
  avgAccuracy: number
  sessionsCount: number
  rank: number
  isCurrentUser: boolean
}

export interface CategoryRankingData {
  categories: string[]
  selected: string
  items: CategoryRankingItem[]
  /** Sessões confiáveis consideradas na categoria selecionada. */
  totalSessions: number
  loadError: boolean
}

const MIN_RELIABLE_DURATION_SECONDS = 5

function isReliableSession(rec: TypingSessionRecord): boolean {
  if ((rec.duration_seconds || 0) < MIN_RELIABLE_DURATION_SECONDS) return false
  if ((rec.correct_chars || 0) <= 0) return false
  if (Math.max(0, Math.round(rec.wpm || 0)) <= 0) return false
  return true
}

/** Categorias distintas (normalizadas, sem vazias) dos textos visíveis ao usuário. */
function extractCategories(texts: CustomTypingText[]): string[] {
  const set = new Set<string>()
  for (const t of texts) {
    const cat = (t.category || '').trim()
    if (cat) set.add(cat)
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

/**
 * Ranking global por categoria: pega os textos da categoria (os do usuário +
 * compartilhados com a turma), junta os títulos e agrega as sessões confiáveis
 * de QUALQUER aluno cuja `licao` bate com um desses títulos.
 */
export async function getTypingCategoryRanking(
  category: string,
  currentUserId?: string,
  limit = 10,
): Promise<CategoryRankingData> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  const empty: CategoryRankingData = {
    categories: [],
    selected: category,
    items: [],
    totalSessions: 0,
    loadError: false,
  }
  if (!uid || !category.trim()) return empty

  let texts: CustomTypingText[] = []
  let loadError = false
  try {
    texts = await listCustomTypingTexts()
  } catch {
    loadError = true
  }

  const categories = extractCategories(texts)
  if (!categories.includes(category)) {
    return { ...empty, categories, loadError }
  }

  // Títulos dos textos da categoria (o save grava licao = título do texto).
  const titles = Array.from(
    new Set(
      texts
        .filter((t) => (t.category || '').trim() === category)
        .map((t) => t.title.trim())
        .filter(Boolean),
    ),
  )
  if (titles.length === 0) {
    return { categories, selected: category, items: [], totalSessions: 0, loadError }
  }

  // PocketBase não tem "IN": monta OR de igualdades (mesmo padrão de
  // fetchCustomTextStatsBatch). Títulos têm no máx. 80 chars e ~20 textos.
  const escaped = titles.map((t) => t.replace(/"/g, '\\"'))
  const licaoFilter = `(${escaped.map((t) => `licao = "${t}"`).join(' || ')})`

  let sessions: TypingSessionRecord[] = []
  try {
    const res = await pb.collection('typing_sessions').getList<TypingSessionRecord>(1, 500, {
      filter: licaoFilter,
      sort: '-created',
      fields:
        'id,user,user_email,user_name,turma,wpm,accuracy,duration_seconds,completed,correct_chars,licao,created',
      requestKey: null,
    })
    sessions = (res.items || []).filter(isReliableSession)
  } catch (err) {
    console.warn('[typingCategoryRanking] Erro ao buscar sessões da categoria:', err)
    return { categories, selected: category, items: [], totalSessions: 0, loadError: true }
  }

  const map = new Map<
    string,
    {
      userId: string
      userName: string
      userEmail: string
      bestWpm: number
      accSum: number
      sessionsCount: number
    }
  >()
  for (const rec of sessions) {
    const rUid = rec.user || rec.user_email || 'anonimo'
    const wpm = Math.max(0, Math.round(rec.wpm || 0))
    const existing = map.get(rUid)
    if (!existing) {
      map.set(rUid, {
        userId: rUid,
        userName: rec.user_name || 'Aluno(a)',
        userEmail: rec.user_email || '',
        bestWpm: wpm,
        accSum: rec.accuracy || 0,
        sessionsCount: 1,
      })
    } else {
      existing.bestWpm = Math.max(existing.bestWpm, wpm)
      existing.accSum += rec.accuracy || 0
      existing.sessionsCount += 1
    }
  }

  const sorted = Array.from(map.values()).sort(
    (a, b) => b.bestWpm - a.bestWpm || b.accSum / b.sessionsCount - a.accSum / a.sessionsCount,
  )

  const items: CategoryRankingItem[] = sorted.map((row, idx) => ({
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    bestWpm: row.bestWpm,
    avgAccuracy: Math.round(row.accSum / Math.max(1, row.sessionsCount)),
    sessionsCount: row.sessionsCount,
    rank: idx + 1,
    isCurrentUser: !!uid && (row.userId === uid || row.userEmail === pb.authStore.record?.email),
  }))

  return {
    categories,
    selected: category,
    items: items.slice(0, limit),
    totalSessions: sessions.length,
    loadError,
  }
}
