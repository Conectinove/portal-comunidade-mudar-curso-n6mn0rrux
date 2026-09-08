import PocketBase, { ClientResponseError } from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

// Monkey-patch ou robustez no RealtimeService do SDK PocketBase
// para tratar "Invalid realtime client." (400) em finalizePendingSubscriptions
if (typeof window !== 'undefined' && pb.realtime) {
  const realtime = pb.realtime as unknown as {
    finalizePendingSubscriptions?: () => Promise<void>
    isProcessingPendingSubmits?: boolean
    pendingSubmits?: Array<{
      resolve: (value?: unknown) => void
      reject: (reason?: unknown) => void
    }>
    sendSubscriptions?: () => Promise<void>
    disconnect?: (fromReconnect?: boolean) => void
    connect?: () => Promise<void>
    clientId?: string
  }

  const originalFinalize = realtime.finalizePendingSubscriptions
  if (typeof originalFinalize === 'function') {
    realtime.finalizePendingSubscriptions = async function () {
      if (realtime.isProcessingPendingSubmits || !realtime.pendingSubmits?.length) {
        return
      }

      const pending = realtime.pendingSubmits.slice()
      realtime.pendingSubmits = []
      realtime.isProcessingPendingSubmits = true

      try {
        if (typeof realtime.sendSubscriptions === 'function') {
          await realtime.sendSubscriptions()
        }
        for (const p of pending) {
          p.resolve()
        }
      } catch (err: unknown) {
        const error = err as
          | ClientResponseError
          | { status?: number; response?: { message?: string }; message?: string }
        const isInvalidClient =
          error?.status === 400 &&
          (error?.response?.message?.includes('Invalid realtime client') ||
            error?.message?.includes('Invalid realtime client') ||
            String(error).includes('Invalid realtime client'))

        if (isInvalidClient) {
          // Reestabelecer conexão realtime e reenviar subscrições pendentes sem quebrar a UI
          try {
            if (typeof realtime.disconnect === 'function') {
              realtime.disconnect(true)
            }
            if (typeof realtime.connect === 'function') {
              await realtime.connect()
            }
            // Sucesso ao recuperar a conexão
            for (const p of pending) {
              p.resolve()
            }
          } catch {
            // Em caso de falha de reconexão imediata, resolver as promessas silenciosamente para não estourar na UI
            for (const p of pending) {
              p.resolve()
            }
          }
        } else {
          for (const p of pending) {
            if (err) p.reject(err)
            else p.resolve()
          }
        }
      } finally {
        realtime.isProcessingPendingSubmits = false

        if (realtime.pendingSubmits && realtime.pendingSubmits.length > 0) {
          await realtime.finalizePendingSubscriptions()
        }
      }
    }
  }
}

export default pb
