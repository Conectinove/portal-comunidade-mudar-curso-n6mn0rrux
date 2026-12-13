/*
 * Service Worker do Portal Comunidade MudarCurso (app shell).
 * Estratégia:
 *  - Precache do shell (raiz + ícones + manifest) na instalação;
 *  - Navegações: network-first com fallback ao cache (abre offline depois de visitado);
 *  - Estáticos (JS/CSS/imagens/fontes): stale-while-revalidate;
 *  - API do PocketBase e chamadas externas: SEMPRE rede (nunca cacheadas).
 */
const CACHE_NAME = 'mudarcurso-shell-v3'
const SHELL_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/pwa-icon.svg',
  '/favicon.svg',
  '/logo-mudarcurso.svg',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(SHELL_ASSETS.map((url) => new Request(url, { cache: 'reload' }))),
      )
      .catch(() => {}),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  )
})

/* ============================== Web Push ============================== */
/* Exibe a notificação enviada pelo backend (payload JSON {title, body, url}).
   Sem payload (push simples), mostra um aviso padrão. */
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch (_) {
    data = { title: 'Comunidade MudarCurso', body: event.data ? event.data.text() : '' }
  }
  const title = data.title || 'Comunidade MudarCurso'
  const options = {
    body: data.body || 'Você tem uma novidade no portal.',
    icon: data.icon || '/pwa-icon.svg',
    badge: '/favicon.svg',
    tag: data.tag || 'push-' + Date.now(),
    data: { url: data.url || '/comunidade' },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

/* Clique na notificação: foca a aba aberta (ou abre a URL de destino). */
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = (event.notification.data && event.notification.data.url) || '/comunidade'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(target).catch(() => {})
          return client.focus()
        }
      }
      return self.clients.openWindow(target)
    }),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // Nunca interceptar API do backend nem chamadas para outros domínios
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.includes('/_/')) return

  // Navegação (HTML): network-first, cache como fallback offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put('/', copy))
            .catch(() => {})
          return response
        })
        .catch(() => caches.match('/').then((cached) => cached || Response.error())),
    )
    return
  }

  // Estáticos: stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone()
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => {})
          }
          return response
        })
        .catch(() => cached)
      return cached || network
    }),
  )
})
