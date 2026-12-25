// IndexedDB: 4 loại dữ liệu và một kho ghi âm riêng, khoá là id của take.
import { STORES, mergeBackup } from './core.js'

const request = (r) => new Promise((ok, fail) => ((r.onsuccess = () => ok(r.result)), (r.onerror = () => fail(r.error))))
let db
const open = () =>
    (db ??= new Promise((ok, fail) => {
        const r = indexedDB.open('englishgym', 1)
        r.onupgradeneeded = () => {
            STORES.forEach((k) => r.result.createObjectStore(k, { keyPath: 'id' }))
            r.result.createObjectStore('audio')
        }
        r.onsuccess = () => ok(r.result)
        r.onerror = () => fail(r.error)
    }))

/** Ghi nhiều kho trong một transaction: hoặc vào hết, hoặc không vào gì. */
async function write(byStore) {
    const names = Object.keys(byStore).filter((k) => byStore[k].length)
    if (!names.length) return
    const tx = (await open()).transaction(names, 'readwrite')
    // Alpine bọc dữ liệu bằng Proxy, IndexedDB không nhận nên phải chép ra object thường.
    for (const k of names) for (const m of JSON.parse(JSON.stringify(byStore[k]))) tx.objectStore(k).put(m)
    await new Promise((ok, fail) => ((tx.oncomplete = ok), (tx.onerror = tx.onabort = () => fail(tx.error))))
}
export const save = (byStore) => {
    const updatedAt = Date.now()
    for (const items of Object.values(byStore)) items.forEach((m) => (m.updatedAt = updatedAt))
    return write(byStore)
}
export async function readAll() {
    const d = await open()
    const items = await Promise.all(STORES.map((k) => request(d.transaction(k).objectStore(k).getAll())))
    return Object.fromEntries(STORES.map((k, i) => [k, items[i]]))
}

const audio = async (mode, action) => request(action((await open()).transaction('audio', mode).objectStore('audio')))
export const saveAudio = (id, o) => audio('readwrite', (s) => s.put(o, id)) // o: { blob, seconds, ... }
export const getAudio = (id) => audio('readonly', (s) => s.get(id))
export const deleteAudio = (id) => audio('readwrite', (s) => s.delete(id))

export async function createBackup() {
    const text = JSON.stringify({ app: 'englishgym', createdAt: new Date().toISOString(), ...(await readAll()) })
    return new File([text], `englishgym-${new Date().toLocaleDateString('sv')}.txt`, { type: 'text/plain' })
}
export async function openBackup(file) {
    const incoming = mergeBackup(await readAll(), await file.text())
    await write(incoming)
    return STORES.reduce((s, k) => s + incoming[k].length, 0)
}

export function download(file) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
/** Gọi thẳng trong lúc bấm nút. Trả về 'shared', 'downloaded' hoặc 'cancelled'. */
export async function share(file) {
    if (navigator.canShare?.({ files: [file] })) {
        try {
            await navigator.share({ files: [file] })
            return 'shared'
        } catch (e) {
            if (e.name === 'AbortError') return 'cancelled'
        }
    }
    download(file)
    return 'downloaded'
}
