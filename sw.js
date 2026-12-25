// Lấy từ mạng trước, mất mạng mới dùng bản đã lưu, để sửa web xong là điện thoại chạy bản mới.
const CACHE = 'englishgym-6'
const pad = (n) => String(n).padStart(2, '0')
const FILES = [
    './', 'manifest.webmanifest', 'css/style.css', 'content/schedule.json',
    ...['app', 'core', 'store', 'recorder', 'voice', 'grammar', 'vendor/alpine'].map((f) => `js/${f}.js`),
    ...['icon-192.png', 'icon-512.png', 'icons.svg', 'posters.svg'].map((f) => `assets/${f}`),
    ...['dela-latin', 'dela-vietnamese', 'lexend-latin', 'lexend-vietnamese'].map((f) => `assets/fonts/${f}.woff2`),
    ...Array.from({ length: 24 }, (_, i) => `content/questions/${pad(i + 1)}.json`),
    ...Array.from({ length: 9 }, (_, i) => `content/lessons/${pad(i + 16)}.json`),
]
self.addEventListener('install', (e) => {
    self.skipWaiting()
    // Thiếu một file cũng không làm hỏng cả lần cài.
    e.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(FILES.map((f) => cache.add(f)))))
})
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
    const { request } = e
    if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
    e.respondWith(
        fetch(request)
            .then((response) => {
                if (response.ok) {
                    const copy = response.clone()
                    e.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)))
                }
                return response
            })
            .catch(async () => (await caches.match(request, { ignoreSearch: true })) ?? Response.error()),
    )
})
