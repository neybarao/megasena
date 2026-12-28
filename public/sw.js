const CACHE = 'megasena-v6'
const ROOT = self.location.pathname.replace(/sw\.js$/, '')
const CORE = [
  `${ROOT}manifest.webmanifest`,
  `${ROOT}data/results.json`,
  `${ROOT}data/metadata.json`,
  `${ROOT}icons/icon-192-v4.png`,
  `${ROOT}icons/icon-512-v4.png`,
]

// The bundled JS and CSS have hashed names, so read them from the published page.
async function precache() {
  const cache = await caches.open(CACHE)
  const page = await fetch(ROOT, { cache: 'reload' })
  if (!page.ok) throw new Error('Página inicial indisponível.')
  const html = await page.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((match) => match[1])
  await cache.put(ROOT, page)
  await cache.addAll([...CORE, ...assets])
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache())
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return

  if (event.request.headers.get('X-App-Refresh') === 'true') {
    event.respondWith(fetch(event.request, { cache: 'no-store' }))
    return
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          // Clone before returning: afterwards the page may already have consumed the body.
          const copy = response.clone()
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)))
        }
        return response
      })
      .catch(async () => {
        const cached = await caches.match(event.request)
        if (cached) return cached
        const page = event.request.mode === 'navigate' ? await caches.match(ROOT) : undefined
        return page ?? Response.error()
      }),
  )
})
