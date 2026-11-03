/**
 * Reexporta o serviço de cache em memória para compatibilidade retroativa
 * Mantém centralizado em `@/lib/queryCache`
 */
export {
  fetchWithCache,
  cachedFetch,
  invalidateCache,
  getCached,
  type FetchWithCacheOptions,
} from '@/lib/queryCache'
