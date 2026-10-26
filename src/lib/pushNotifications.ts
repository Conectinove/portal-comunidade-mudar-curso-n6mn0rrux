/**
 * Utilitário completo para gerenciamento de notificações Push do navegador (Web Push).
 * Suporta Notification API local (fallback instantâneo) e registro de subscription no Service Worker (Web Push real).
 * Persiste na coleção 'push_subscriptions' e nas preferências de usuário.
 */
import pb from '@/lib/pocketbase/client'

const PUSH_ENABLED_KEY = 'mc_push_notifications_enabled'
const VAPID_PUBLIC_KEY =
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZ_WJJHYb52YDz309vuHGxCo04n7ZXFi99GdCYE'

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function isPushSupported(): boolean {
  if (typeof window === 'undefined') return false
  return 'Notification' in window
}

export function getPushPermission(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported'
  return Notification.permission
}

/**
 * Registra a assinatura Web Push no Service Worker e persiste no backend
 */
export async function syncPushSubscriptionWithBackend(): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== 'granted') return false
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false

  try {
    const reg = await navigator.serviceWorker.ready
    let sub = await reg.pushManager.getSubscription()

    if (!sub && VAPID_PUBLIC_KEY) {
      try {
        const convertedVapidKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: convertedVapidKey,
        })
      } catch (subErr) {
        console.warn('[pushNotifications] Subscrição VAPID no Service Worker falhou:', subErr)
      }
    }

    if (sub && pb.authStore.record?.id) {
      const subJson = sub.toJSON()
      const userId = pb.authStore.record.id
      const endpoint = sub.endpoint
      const p256dh = subJson.keys?.p256dh || ''
      const auth = subJson.keys?.auth || ''

      // Verificar se já existe cadastrado
      try {
        const existing = await pb
          .collection('push_subscriptions')
          .getFirstListItem(`user = "${userId}" && endpoint = "${endpoint}"`, { requestKey: null })
        if (existing) {
          await pb.collection('push_subscriptions').update(
            existing.id,
            {
              active: true,
              p256dh,
              auth,
              user_agent: navigator.userAgent.slice(0, 200),
            },
            { requestKey: null },
          )
        }
      } catch (findErr: any) {
        if (findErr?.status === 404) {
          await pb.collection('push_subscriptions').create(
            {
              user: userId,
              endpoint,
              p256dh,
              auth,
              active: true,
              user_agent: navigator.userAgent.slice(0, 200),
            },
            { requestKey: null },
          )
        }
      }
    }
    return true
  } catch (err) {
    console.warn('[pushNotifications] Erro ao sincronizar subscription com backend:', err)
    return false
  }
}

export async function requestPushPermission(): Promise<boolean> {
  if (!isPushSupported()) return false

  try {
    const permission = await Notification.requestPermission()
    const granted = permission === 'granted'
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PUSH_ENABLED_KEY, granted ? 'true' : 'false')
    }

    if (granted) {
      void syncPushSubscriptionWithBackend()
    }

    return granted
  } catch {
    return false
  }
}

export function showPushNotification(
  title: string,
  options?: NotificationOptions & { url?: string },
): Notification | null {
  if (typeof window === 'undefined') return null
  if (!isPushSupported()) return null
  if (Notification.permission !== 'granted') return null
  if (window.localStorage.getItem(PUSH_ENABLED_KEY) === 'false') return null

  // Tenta via Service Worker primeiro (Web Push / PWA background)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => {
        registration.showNotification(title, {
          body: options?.body || 'Novidade na Comunidade MudarCurso',
          icon: options?.icon || '/pwa-icon.svg',
          badge: '/favicon.svg',
          tag: options?.tag || `notif-${Date.now()}`,
          data: { url: options?.url || '/comunidade' },
        })
      })
      .catch(() => {
        // Fallback local
        try {
          const notif = new Notification(title, {
            body: options?.body || 'Novidade na Comunidade MudarCurso',
            icon: options?.icon || '/og-image.png',
            tag: options?.tag || `notif-${Date.now()}`,
          })
          if (options?.url) {
            notif.onclick = () => {
              window.focus()
              window.location.href = options.url || '/'
            }
          }
        } catch {
          /* no-op */
        }
      })
    return null
  }

  // Fallback Notification API direta
  try {
    const notif = new Notification(title, {
      body: options?.body || 'Novidade na Comunidade MudarCurso',
      icon: options?.icon || '/og-image.png',
      tag: options?.tag || `notif-${Date.now()}`,
    })

    if (options?.url) {
      notif.onclick = () => {
        window.focus()
        window.location.href = options.url || '/'
      }
    }

    return notif
  } catch {
    return null
  }
}

export function isPushEnabledByUser(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(PUSH_ENABLED_KEY) === 'true'
}

export function setPushEnabledByUser(enabled: boolean) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(PUSH_ENABLED_KEY, enabled ? 'true' : 'false')
}
