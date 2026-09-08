import PocketBase from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

/**
 * Patch PocketBase RealtimeService to handle stale SSE clientId errors gracefully:
 * "ClientResponseError 400: Invalid realtime client."
 *
 * When PocketBase backend restarts or closes an SSE connection while the client still
 * holds the old clientId, POST /api/realtime fails with 400 "Invalid realtime client".
 *
 * Here we intercept both:
 * 1. pb.realtime.finalizePendingSubscriptions (and prototype) to catch 400 errors,
 *    reconnect the SSE stream, re-submit subscriptions with retry limit, and degrade
 *    silently if retries are exhausted without letting an unhandled rejection bubble up.
 * 2. pb.send or fetch to transparently handle POST /api/realtime 400 errors.
 */
function patchRealtimeService(realtime: any) {
  if (!realtime) return

  // 1. Intercept finalizePendingSubscriptions
  const originalFinalize = realtime.finalizePendingSubscriptions
  if (typeof originalFinalize === 'function') {
    let isRetrying = false
    let retryCount = 0
    const MAX_RETRIES = 3

    realtime.finalizePendingSubscriptions = async function (this: any) {
      try {
        await originalFinalize.call(this)
        retryCount = 0 // reset on success
      } catch (err: any) {
        const errMsg = String(err?.message || err || '')
        const isInvalidClient =
          err?.status === 400 ||
          errMsg.includes('Invalid realtime client') ||
          errMsg.includes('Missing or invalid client id')

        if (isInvalidClient) {
          console.warn('[RealtimeService] Detected invalid realtime client session:', errMsg)

          // Disconnect stale session immediately so subsequent calls don't reuse stale clientId
          if (typeof this.disconnect === 'function') {
            this.disconnect(true)
          } else {
            this.clientId = ''
          }

          if (!isRetrying && retryCount < MAX_RETRIES) {
            isRetrying = true
            retryCount++
            try {
              // Re-init connection and submit subscriptions
              if (typeof this.connect === 'function') {
                await this.connect()
              }
              if (typeof this.submitSubscriptions === 'function') {
                await this.submitSubscriptions()
              }
            } catch (reconnectErr) {
              console.warn('[RealtimeService] Reconnection attempt failed:', reconnectErr)
            } finally {
              isRetrying = false
            }
            return
          } else {
            console.warn(
              '[RealtimeService] Max reconnect retries reached for invalid client, degrading gracefully.',
            )
            // Degrade silently without throwing an unhandled rejection
            return
          }
        }

        // For any other unexpected errors in finalizePendingSubscriptions, log warning instead of crashing
        console.warn('[RealtimeService.finalizePendingSubscriptions] Unhandled error caught:', err)
      }
    }
  }

  // 2. Also patch sendSubscriptions if present
  const originalSendSubscriptions = realtime.sendSubscriptions
  if (typeof originalSendSubscriptions === 'function') {
    let sendRetryCount = 0
    realtime.sendSubscriptions = async function (this: any) {
      try {
        const res = await originalSendSubscriptions.call(this)
        sendRetryCount = 0
        return res
      } catch (err: any) {
        const errMsg = String(err?.message || err || '')
        const isInvalidClient =
          err?.status === 400 ||
          errMsg.includes('Invalid realtime client') ||
          errMsg.includes('Missing or invalid client id')

        if (isInvalidClient) {
          console.warn(
            '[RealtimeService.sendSubscriptions] Caught invalid realtime client 400:',
            errMsg,
          )
          this.clientId = ''
          if (sendRetryCount < 3) {
            sendRetryCount++
            try {
              if (typeof this.disconnect === 'function') {
                this.disconnect(true)
              }
              if (typeof this.connect === 'function') {
                await this.connect()
              }
            } catch (reconErr) {
              console.warn(
                '[RealtimeService.sendSubscriptions] Reconnect attempt failed:',
                reconErr,
              )
            }
          }
          // Do not rethrow 400 invalid client
          return
        }
        throw err
      }
    }
  }
}

// 3. Intercept pb.send to catch POST /api/realtime 400 Invalid realtime client
const originalSend = pb.send.bind(pb)
pb.send = async function (path: string, options: any) {
  try {
    return await originalSend(path, options)
  } catch (err: any) {
    const isRealtimePost =
      (typeof path === 'string' && path.includes('/api/realtime')) ||
      (options?.method === 'POST' && typeof options?.body?.clientId === 'string')

    const errMsg = String(err?.message || err || '')
    const isInvalidClient =
      err?.status === 400 &&
      (errMsg.includes('Invalid realtime client') ||
        errMsg.includes('Missing or invalid client id'))

    if (isRealtimePost && isInvalidClient) {
      console.warn('[pb.send] Caught 400 Invalid realtime client on', path)
      // Disconnect stale realtime client
      try {
        const rt = pb.realtime as any
        if (typeof rt?.disconnect === 'function') {
          rt.disconnect(true)
        } else if (rt) {
          rt.clientId = ''
        }
      } catch {
        /* intentionally ignored */
      }
      // Degrade gracefully with a dummy response instead of rejecting
      return { ok: false, error: 'Invalid realtime client handled' }
    }
    throw err
  }
}

// Apply patch to instance and class prototype
try {
  patchRealtimeService(pb.realtime)
  const RealtimeProto = Object.getPrototypeOf(pb.realtime)
  if (RealtimeProto && RealtimeProto !== Object.prototype) {
    patchRealtimeService(RealtimeProto)
  }
} catch (e) {
  console.warn('[RealtimeService] Failed to patch realtime service:', e)
}

// Global unhandledrejection listener to prevent "Invalid realtime client" from surfacing in error boundaries
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason
    const message = String(reason?.message || reason || '')
    if (
      message.includes('Invalid realtime client') ||
      message.includes('Missing or invalid client id') ||
      (reason?.status === 400 && reason?.url?.includes('/api/realtime'))
    ) {
      // Prevent browser default error banner / crash
      event.preventDefault()
      console.warn('[Global] Suppressed unhandled rejection for stale realtime client:', message)
    }
  })
}

export default pb
