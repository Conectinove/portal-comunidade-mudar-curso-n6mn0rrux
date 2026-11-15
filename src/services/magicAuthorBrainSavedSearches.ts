// Serviço de buscas favoritas do Segundo Cérebro (MagicAuthor).
// Persistência POR USUÁRIO na coleção brain_saved_searches (PocketBase),
// com fallback honesto para localStorage caso a coleção não exista
// (ex.: cópia sem a migração aplicada) — nunca finge backend.
import pb from '@/lib/pocketbase/client'
import type { BrainSearchPeriod, BrainSearchSort } from './magicAuthorBrainSearch'

export interface BrainSavedSearch {
  id: string
  name: string
  query: string
  source: string | null
  period: BrainSearchPeriod
  sort: BrainSearchSort
  created: string
}

// Estado do painel de busca que pode ser salvo como favorito
export interface BrainSavedSearchState {
  query: string
  source: string | null
  period: BrainSearchPeriod
  sort: BrainSearchSort
}

const COLLECTION = 'brain_saved_searches'
const LS_PREFIX = 'mudarcurso:brain_saved_searches'

function lsKey(): string {
  const uid = pb.authStore.model?.id || 'anon'
  return `${LS_PREFIX}:${uid}`
}

function readLocalStorage(): BrainSavedSearch[] {
  try {
    const raw = localStorage.getItem(lsKey())
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (s): s is BrainSavedSearch =>
        typeof s === 'object' && s !== null && typeof (s as BrainSavedSearch).id === 'string',
    )
  } catch {
    return []
  }
}

function writeLocalStorage(list: BrainSavedSearch[]) {
  try {
    localStorage.setItem(lsKey(), JSON.stringify(list))
  } catch {
    // quota/privacidade: falha silenciosa, estado segue em memória
  }
}

let backendAvailable: boolean | null = null

async function detectBackend(): Promise<boolean> {
  if (backendAvailable !== null) return backendAvailable
  try {
    await pb.collection(COLLECTION).getList(1, 1, { requestKey: null })
    backendAvailable = true
  } catch {
    backendAvailable = false
  }
  return backendAvailable
}

function toSavedSearch(record: Record<string, unknown>): BrainSavedSearch {
  return {
    id: String(record.id || ''),
    name: String(record.name || 'Sem nome'),
    query: String(record.query || ''),
    source: typeof record.source === 'string' && record.source ? record.source : null,
    period: (record.period as BrainSearchPeriod) || 'all',
    sort: (record.sort as BrainSearchSort) || 'relevancia',
    created: String(record.created || ''),
  }
}

/** Lista as buscas salvas do usuário logado (backend, com fallback localStorage). */
export async function listSavedSearches(): Promise<BrainSavedSearch[]> {
  const useBackend = await detectBackend()
  if (useBackend) {
    try {
      const records = await pb.collection(COLLECTION).getFullList({
        filter: `user = "${pb.authStore.model?.id || ''}"`,
        sort: '-created',
        requestKey: null,
      })
      return records.map(toSavedSearch)
    } catch {
      return []
    }
  }
  return readLocalStorage()
}

/** Salva a busca atual com um nome. Duplicado pelo nome é rejeitado com aviso. */
export async function saveSearch(
  name: string,
  state: BrainSavedSearchState,
): Promise<{ ok: boolean; reason?: string }> {
  const trimmed = name.trim()
  if (!trimmed) return { ok: false, reason: 'Nome obrigatório' }

  const existing = await listSavedSearches()
  if (existing.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
    return { ok: false, reason: 'Já existe uma busca salva com este nome' }
  }

  const payload = {
    user: pb.authStore.model?.id,
    name: trimmed,
    query: state.query.trim(),
    source: state.source || '',
    period: state.period || 'all',
    sort: state.sort || 'relevancia',
  }

  const useBackend = await detectBackend()
  if (useBackend) {
    try {
      await pb.collection(COLLECTION).create(payload, { requestKey: null })
      return { ok: true }
    } catch {
      return { ok: false, reason: 'Não foi possível salvar a busca no servidor' }
    }
  }

  // Fallback localStorage POR USUÁRIO (backend indisponível)
  const list = readLocalStorage()
  list.push({
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: trimmed,
    query: payload.query,
    source: state.source,
    period: payload.period,
    sort: payload.sort,
    created: new Date().toISOString(),
  })
  writeLocalStorage(list)
  return { ok: true }
}

/** Exclui uma busca salva pelo id (backend ou localStorage, conforme a origem). */
export async function deleteSavedSearch(id: string): Promise<boolean> {
  if (!id) return false
  const useBackend = await detectBackend()
  if (useBackend) {
    // ids locais (fallback anterior) continuam funcionando no localStorage
    if (id.startsWith('local-')) {
      writeLocalStorage(readLocalStorage().filter((s) => s.id !== id))
      return true
    }
    try {
      await pb.collection(COLLECTION).delete(id, { requestKey: null })
      return true
    } catch {
      return false
    }
  }
  writeLocalStorage(readLocalStorage().filter((s) => s.id !== id))
  return true
}
