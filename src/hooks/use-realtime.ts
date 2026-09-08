import { useEffect, useRef } from 'react'
import type { RecordModel, RecordSubscription } from 'pocketbase'

import pb from '@/lib/pocketbase/client'

/**
 * Hook for real-time subscriptions to a PocketBase collection.
 * ALWAYS use this hook instead of subscribing inline.
 * Uses the per-listener UnsubscribeFunc so multiple components
 * can safely subscribe to the same collection without conflicts.
 *
 * Generic over the record type: pass your collection's interface as
 * `useRealtime<MyRecord>(...)` to get a typed subscription payload
 * instead of `unknown`.
 */
export function useRealtime<TRecord extends RecordModel = RecordModel>(
  collectionName: string,
  callback: (data: RecordSubscription<TRecord>) => void,
  enabled: boolean = true,
) {
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    if (!enabled) return

    let unsubscribeFn: (() => Promise<void>) | undefined
    let cancelled = false

    const listener = (e: RecordSubscription<TRecord>) => {
      callbackRef.current(e)
    }

    const startSubscribe = async () => {
      try {
        const fn = await pb.collection<TRecord>(collectionName).subscribe('*', listener)
        if (cancelled) {
          fn().catch(() => {})
        } else {
          unsubscribeFn = fn
        }
      } catch (err: unknown) {
        if (cancelled) return
        const isClientResponseError = Boolean(
          err && typeof err === 'object' && ('status' in err || 'message' in err),
        )
        const errorMsg =
          err instanceof Error ? err.message : String((err as { message?: string })?.message || '')
        const isInvalidClient =
          (err as { status?: number })?.status === 400 ||
          errorMsg.toLowerCase().includes('invalid realtime client') ||
          errorMsg.toLowerCase().includes('client id')

        if (isInvalidClient) {
          try {
            await pb.realtime.unsubscribe()
          } catch {
            // ignore
          }
          if (cancelled) return
          try {
            const retryFn = await pb.collection<TRecord>(collectionName).subscribe('*', listener)
            if (cancelled) {
              retryFn().catch(() => {})
            } else {
              unsubscribeFn = retryFn
            }
          } catch {
            // Silently suppress so UI is never crashed
          }
        }
      }
    }

    void startSubscribe()

    return () => {
      cancelled = true
      if (unsubscribeFn) {
        unsubscribeFn().catch(() => {})
      }
    }
  }, [collectionName, enabled])
}

export default useRealtime
