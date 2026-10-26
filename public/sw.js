// Service Worker para Comunidade MudarCurso PWA
const CACHE_NAME = 'mudarcurso-pwa-v1'
const STATIC_ASSETS = [
  '/',
  '/comunidade',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/favicon.svg',
  '/pwa-icon.svg',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        // Tentar armazenar o app shell básico silenciosamente
        return cache.addAll(STATIC_ASSETS).catch((err) => {
          console.warn('[PWA SW] Falha ao pré-cachear alguns assets estáticos:', err)
        })
      })
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        return Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key)
            }
          }),
        )
      })
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)

  // Ignorar métodos não-GET e extensões de navegador
  if (req.method !== 'GET' || !url.protocol.startsWith('http')) {
    return
  }
})

// Suporte para Web Push Real no Service Worker
self.addEventListener('push', (event) => {
  let data = {
    title: 'Comunidade MudarCurso',
    body: 'Você tem uma nova notificação!',
    url: '/comunidade',
    icon: '/pwa-icon.svg',
    badge: '/favicon.svg',
  }

  if (event.data) {
    try {
      const parsed = event.data.json()
      data = { ...data, ...parsed }
    } catch (_) {
      data.body = event.data.text()
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/pwa-icon.svg',
    badge: data.badge || '/favicon.svg',
    data: { url: data.url || '/comunidade' },
    vibrate: [100, 50, 100],
  }

  event.waitUntil(self.registration.showNotification(data.title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetUrl = (event.notification.data && event.notification.data.url) || '/comunidade'

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.navigate(targetUrl)
            return client.focus()
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl)
        }
      }),
  )
})

  // NUNCA cachear chamadas de API do PocketBase ou requisições autenticadas
  if (
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('pocketbase') ||
    url.pathname.includes('/api/collections/')
  ) {
    return
  }

  // Modo de navegação HTML (páginas): Network-first com fallback de cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy))
          }
          return response
        })
        .catch(async () => {
          const cached = await caches.match(req)
          if (cached) return cached
          const fallback = await caches.match('/')
          if (fallback) return fallback
          return new Response('Você está offline. Conecte-se à internet para continuar.', {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
        }),
    )
    return
  }

  // Assets estáticos (JS, CSS, imagens, fontes): Stale-while-revalidate
  const isStatic =
    url.pathname.match(/\.(js|css|png|jpg|jpeg|svg|webp|woff2?|ico|json)$/i) ||
    url.pathname.startsWith('/assets/')

  if (isStatic) {
    event.respondWith(
      caches.match(req).then((cachedResponse) => {
        const fetchPromise = fetch(req)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const copy = networkResponse.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy))
            }
            return networkResponse
          })
          .catch(() => cachedResponse)

        return cachedResponse || fetchPromise
      }),
    )
  }
})
