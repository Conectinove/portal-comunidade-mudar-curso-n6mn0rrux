/**
 * Helper leve de cache em memória com TTL (Time-To-Live).
 * Evita refetches excessivos do PocketBase quando o usuário navega entre abas
 * ou quando múltiplos componentes acessam os mesmos agregados/KPIs.
 */

interface CacheEntry<T> {
  data: T
  expiresAt: number
}

const memoryCache = new Map<string, CacheEntry<any>>()
const pendingPromises = new Map<string, Promise<any>>()

export interface FetchWithCacheOptions {
  /** Tempo de vida do cache em milissegundos (padrão: 45.000ms = 45 segundos) */
  ttlMs?: number
  /** Força nova consulta ignorando cache prévio */
  force?: boolean
}

/**
 * Executa uma busca assíncrona com cache em memória e deduplicação de requisições em voo.
 *
 * @param key Chave única da consulta (ex: 'admin_overview', 'crm_leads_all')
 * @param fetcher Função assíncrona que obtém os dados do backend
 * @param options Opções de TTL e forçar atualização
 */
export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: FetchWithCacheOptions = {},
): Promise<T> {
  const { ttlMs = 45_000, force = false } = options
  const now = Date.now()

  if (!force) {
    const cached = memoryCache.get(key)
    if (cached && cached.expiresAt > now) {
      return cached.data as T
    }
  }

  // Deduplicação: se já existe uma busca em andamento para a mesma chave, reusa a promise
  const existingPromise = pendingPromises.get(key)
  if (existingPromise) {
    return existingPromise as Promise<T>
  }

  const promise = (async () => {
    try {
      const data = await fetcher()
      memoryCache.set(key, {
        data,
        expiresAt: Date.now() + ttlMs,
      })
      return data
    } finally {
      pendingPromises.delete(key)
    }
  })()

  pendingPromises.set(key, promise)
  return promise
}

/**
 * Alias com suporte a TTL numérico direto para compatibilidade de chamadas cachedFetch(key, fetcher, ttlMs)
 */
export async function cachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMsOrOptions?: number | FetchWithCacheOptions,
): Promise<T> {
  const options: FetchWithCacheOptions =
    typeof ttlMsOrOptions === 'number' ? { ttlMs: ttlMsOrOptions } : (ttlMsOrOptions ?? {})
  return fetchWithCache(key, fetcher, options)
}

/**
 * Invalida uma chave específica ou todas as chaves que começam com um prefixo.
 *
 * @param keyOrPrefix Nome exato ou prefixo da chave a invalidar (ex: 'crm_')
 */
export function invalidateCache(keyOrPrefix?: string): void {
  if (!keyOrPrefix) {
    memoryCache.clear()
    return
  }

  for (const k of memoryCache.keys()) {
    if (k === keyOrPrefix || k.startsWith(keyOrPrefix)) {
      memoryCache.delete(k)
    }
  }
}

/**
 * Lê o cache atual sem disparar busca (útil para dados pré-carregados).
 */
export function getCached<T>(key: string): T | null {
  const cached = memoryCache.get(key)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data as T
  }
  return null
}
