/* Service worker mínimo do BarberGold — habilita instalação PWA. */
const CACHE = 'barbergold-shell-v1'
const PRECACHE = [
  '/para-barbearias',
  '/brand/barbergold-icon.png',
  '/brand/barbergold-icon-192.png',
  '/brand/barbergold-icon-maskable-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // API, ações e autenticação sempre na rede.
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/entrar') ||
    url.pathname.includes('/admin')
  ) {
    return
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && (request.mode === 'navigate' || url.pathname.startsWith('/brand/'))) {
          const clone = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, clone)).catch(() => {})
        }
        return response
      })
      .catch(async () => {
        const cached = await caches.match(request)
        if (cached) return cached
        if (request.mode === 'navigate') {
          const fallback = await caches.match('/para-barbearias')
          if (fallback) return fallback
        }
        throw new Error('offline')
      }),
  )
})
