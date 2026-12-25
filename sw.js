// Lấy từ mạng trước, mất mạng mới dùng bản đã lưu, để sửa web xong là điện thoại chạy bản mới.
const KHO = 'englishgym-3'
const so = (n) => String(n).padStart(2, '0')
const FILE = [
    './', 'style.css', 'app.js', 'core.js', 'store.js', 'recorder.js', 'voice.js', 'grammar.js', 'alpine.js',
    'lich.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icons.svg', 'tranh.svg', 'font/ap-phich.woff2', 'font/ap-phich-viet.woff2', 'font/latin.woff2', 'font/vietnamese.woff2',
    ...Array.from({ length: 24 }, (_, i) => `kho/cau/${so(i + 1)}.json`),
    ...Array.from({ length: 9 }, (_, i) => `kho/bai/${so(i + 16)}.json`),
]
self.addEventListener('install', (e) => {
    self.skipWaiting()
    // Thiếu một file cũng không làm hỏng cả lần cài.
    e.waitUntil(caches.open(KHO).then((k) => Promise.allSettled(FILE.map((f) => k.add(f)))))
})
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
    const { request: r } = e
    if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return
    e.respondWith(
        fetch(r)
            .then((tra) => {
                if (tra.ok) {
                    const ban = tra.clone()
                    e.waitUntil(caches.open(KHO).then((k) => k.put(r, ban)))
                }
                return tra
            })
            .catch(async () => (await caches.match(r, { ignoreSearch: true })) ?? Response.error()),
    )
})
