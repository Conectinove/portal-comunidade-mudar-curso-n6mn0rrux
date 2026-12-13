// Configurações > Notificações Push — Frente 1
// Botão "Ativar notificações": pede permissão do navegador, registra o SW e
// salva a subscription (endpoint + chaves) na coleção push_subscriptions.
import { useEffect, useState } from 'react'
import { Bell, BellRing, BellOff, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'

interface PushSubscriptionRecord {
  id: string
  active: boolean
  endpoint: string
  created: string
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i)
  return outputArray
}

/** Chave pública VAPID do servidor — definida via Configurações (set_env). */
const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string) || ''

async function ensureSwRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  } catch (err) {
    console.warn('[push-config] falha ao registrar o service worker:', err)
    return null
  }
}

export default function PushNotificationsPanel() {
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [supported, setSupported] = useState(true)
  const [busy, setBusy] = useState(false)
  const [subs, setSubs] = useState<PushSubscriptionRecord[] | null>(null)

  useEffect(() => {
    setSupported(
      'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window,
    )
    if ('Notification' in window) setPermission(Notification.permission)
    // Lista assinaturas ativas do próprio usuário
    try {
      const uid = pb.authStore.record?.id
      if (uid) {
        pb.collection('push_subscriptions')
          .getFullList({ filter: `user = "${uid}" && active = true`, requestKey: null })
          .then((items) => setSubs(items as unknown as PushSubscriptionRecord[]))
          .catch(() => setSubs([]))
      } else {
        setSubs([])
      }
    } catch {
      setSubs([])
    }
  }, [])

  async function ativar() {
    if (!supported) {
      toast.error('Este navegador não suporta notificações push.')
      return
    }
    setBusy(true)
    try {
      const perm = await Notification.requestPermission()
      setPermission(perm)
      if (perm !== 'granted') {
        toast.warning('Permissão de notificações não concedida.')
        return
      }
      const reg = await ensureSwRegistration()
      if (!reg) {
        toast.error('Não foi possível registrar o service worker.')
        return
      }
      let sub = await reg.pushManager.getSubscription()
      if (!sub && VAPID_PUBLIC_KEY) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        })
      }
      if (!sub) {
        // Sem VAPID configurada: permissão concedida + notificações locais
        toast.success(
          'Notificações ativadas! Você receberá avisos enquanto o portal estiver aberto.',
        )
        return
      }
      const json = sub.toJSON()
      const endpoint = json.endpoint || ''
      const p256dh = json.keys?.p256dh || ''
      const auth = json.keys?.auth || ''
      const uid = pb.authStore.record?.id
      if (!uid || !endpoint) return
      // Upsert por endpoint (idempotente)
      let existing: PushSubscriptionRecord | null = null
      try {
        existing = (await pb
          .collection('push_subscriptions')
          .getFirstListItem(`user = "${uid}" && endpoint = "${endpoint}"`, {
            requestKey: null,
          })) as unknown as PushSubscriptionRecord
      } catch {
        existing = null
      }
      if (existing) {
        await pb.collection('push_subscriptions').update(existing.id, {
          p256dh,
          auth,
          active: true,
          user_agent: navigator.userAgent.slice(0, 200),
        })
      } else {
        await pb.collection('push_subscriptions').create({
          user: uid,
          endpoint,
          p256dh,
          auth,
          active: true,
          user_agent: navigator.userAgent.slice(0, 200),
        })
      }
      // Notificação local de confirmação (funciona sem VAPID)
      try {
        await reg.showNotification('Notificações ativadas! 🎉', {
          body: 'Você receberá avisos da Comunidade MudarCurso.',
          icon: '/pwa-icon.svg',
          badge: '/favicon.svg',
        })
      } catch {
        /* alguns navegadores exigem user gesture — já estamos num clique */
      }
      toast.success('Notificações push ativadas neste dispositivo.')
      setSubs(await pb.collection('push_subscriptions').getFullList({ requestKey: null }))
    } catch (err) {
      console.error('[push-config] erro ao ativar push:', err)
      toast.error('Falha ao ativar as notificações. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  async function desativar(id: string) {
    try {
      await pb.collection('push_subscriptions').update(id, { active: false })
      setSubs((prev) => (prev || []).map((s) => (s.id === id ? { ...s, active: false } : s)))
      toast.success('Assinatura desativada neste dispositivo.')
    } catch {
      toast.error('Não foi possível desativar a assinatura.')
    }
  }

  const granted = permission === 'granted'

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Bell className="h-4 w-4" aria-hidden="true" />
          Notificações push
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Receba avisos do portal (resposta do instrutor nas suas avaliações, novidades da
          comunidade) mesmo com a aba em segundo plano.
        </p>

        {!supported && (
          <p className="text-sm text-amber-600 dark:text-amber-400">
            Este navegador não suporta notificações push da web.
          </p>
        )}

        {supported && (
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => void ativar()} disabled={busy} className="min-h-[44px]">
              {busy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : granted ? (
                <BellRing className="mr-2 h-4 w-4" aria-hidden="true" />
              ) : (
                <Bell className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {granted ? 'Reativar notificações' : 'Ativar notificações'}
            </Button>
            <Badge
              variant="outline"
              className={
                granted
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                  : permission === 'denied'
                    ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'
                    : ''
              }
            >
              {granted
                ? 'Permissão concedida'
                : permission === 'denied'
                  ? 'Bloqueado pelo navegador'
                  : 'Permissão pendente'}
            </Badge>
          </div>
        )}

        {permission === 'denied' && (
          <p className="text-xs text-muted-foreground">
            Para reativar, clique no ícone de cadeado/ajustes ao lado da URL e altere
            &ldquo;Notificações&rdquo; para &ldquo;Permitir&rdquo;.
          </p>
        )}

        {subs && subs.length > 0 && (
          <div className="rounded-xl border p-3">
            <p className="mb-2 text-xs font-bold">Dispositivos ativos</p>
            <ul className="space-y-1.5">
              {subs.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {s.endpoint.replace(/^https?:\/\/[^/]+\//, '').slice(0, 42)}…
                  </span>
                  {s.active ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void desativar(s.id)}
                      className="h-7 px-2 text-[11px] text-rose-600"
                    >
                      <BellOff className="mr-1 h-3 w-3" aria-hidden="true" /> Desativar
                    </Button>
                  ) : (
                    <Badge variant="outline" className="text-[10px]">
                      Inativo
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
