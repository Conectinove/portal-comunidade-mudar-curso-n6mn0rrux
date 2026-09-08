/**
 * Gerenciador de Notificações do Navegador (HTML5 Notifications API)
 * Dispara alertas visuais enquanto o portal estiver aberto.
 */

const PUSH_ENABLED_KEY = 'comunidade_push_enabled'

export function isPushSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getPushPermission(): NotificationPermission {
  if (!isPushSupported()) return 'denied'
  return Notification.permission
}

export function isPushEnabledByUser(): boolean {
  if (!isPushSupported()) return false
  const enabled = localStorage.getItem(PUSH_ENABLED_KEY)
  return enabled === 'true' && Notification.permission === 'granted'
}

export function setPushEnabledByUser(enabled: boolean): void {
  localStorage.setItem(PUSH_ENABLED_KEY, enabled ? 'true' : 'false')
}

export async function requestPushPermission(): Promise<boolean> {
  if (!isPushSupported()) return false
  try {
    const permission = await Notification.requestPermission()
    if (permission === 'granted') {
      setPushEnabledByUser(true)
      return true
    } else {
      setPushEnabledByUser(false)
      return false
    }
  } catch (err) {
    console.error('Erro ao pedir permissão de notificações:', err)
    return false
  }
}

export function showPushNotification(
  title: string,
  options?: {
    body?: string
    icon?: string
    tag?: string
    onClickUrl?: string
  },
): Notification | null {
  if (!isPushSupported()) return null
  if (Notification.permission !== 'granted') return null
  if (localStorage.getItem(PUSH_ENABLED_KEY) === 'false') return null

  try {
    const notif = new Notification(title, {
      body: options?.body || 'Novidade na Comunidade MudarCurso',
      icon: options?.icon || '/og-image.png',
      tag: options?.tag || `notif-${Date.now()}`,
    })

    notif.onclick = () => {
      window.focus()
      if (options?.onClickUrl) {
        window.location.href = options.onClickUrl
      }
      notif.close()
    }

    return notif
  } catch (err) {
    console.error('Falha ao disparar notificação push no navegador:', err)
    return null
  }
}
