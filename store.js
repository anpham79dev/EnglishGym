// IndexedDB: 4 loại dữ liệu và một kho ghi âm riêng, khoá là id của take.
import { KHO, ghepBanSao } from './core.js'

const cho = (r) => new Promise((ok, loi) => ((r.onsuccess = () => ok(r.result)), (r.onerror = () => loi(r.error))))
let db
const mo = () =>
    (db ??= new Promise((ok, loi) => {
        const r = indexedDB.open('englishgym-lite', 1)
        r.onupgradeneeded = () => {
            KHO.forEach((k) => r.result.createObjectStore(k, { keyPath: 'id' }))
            r.result.createObjectStore('audio')
        }
        r.onsuccess = () => ok(r.result)
        r.onerror = () => loi(r.error)
    }))

/** Ghi nhiều kho trong một transaction: hoặc vào hết, hoặc không vào gì. */
async function ghi(theoKho) {
    const ten = Object.keys(theoKho).filter((k) => theoKho[k].length)
    if (!ten.length) return
    const tx = (await mo()).transaction(ten, 'readwrite')
    // Alpine bọc dữ liệu bằng Proxy, IndexedDB không nhận nên phải chép ra object thường.
    for (const k of ten) for (const m of JSON.parse(JSON.stringify(theoKho[k]))) tx.objectStore(k).put(m)
    await new Promise((ok, loi) => ((tx.oncomplete = ok), (tx.onerror = tx.onabort = () => loi(tx.error))))
}
export const luu = (theoKho) => {
    const sua = Date.now()
    for (const ds of Object.values(theoKho)) ds.forEach((m) => (m.sua = sua))
    return ghi(theoKho)
}
export async function docHet() {
    const d = await mo()
    const ds = await Promise.all(KHO.map((k) => cho(d.transaction(k).objectStore(k).getAll())))
    return Object.fromEntries(KHO.map((k, i) => [k, ds[i]]))
}

const am = async (kieu, viec) => cho(viec((await mo()).transaction('audio', kieu).objectStore('audio')))
export const luuAm = (id, o) => am('readwrite', (s) => s.put(o, id)) // o: { blob, giay, ... }
export const layAm = (id) => am('readonly', (s) => s.get(id))
export const xoaAm = (id) => am('readwrite', (s) => s.delete(id))

export async function taoBanSao() {
    const chu = JSON.stringify({ app: 'englishgym-lite', luc: new Date().toISOString(), ...(await docHet()) })
    return new File([chu], `englishgym-${new Date().toLocaleDateString('sv')}.txt`, { type: 'text/plain' })
}
export async function moBanSao(file) {
    const moi = ghepBanSao(await docHet(), await file.text())
    await ghi(moi)
    return KHO.reduce((s, k) => s + moi[k].length, 0)
}

export function taiVe(file) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
/** Gọi thẳng trong lúc bấm nút. Trả về 'chiaSe', 'taiVe' hoặc 'huy'. */
export async function chiaSe(file) {
    if (navigator.canShare?.({ files: [file] })) {
        try {
            await navigator.share({ files: [file] })
            return 'chiaSe'
        } catch (e) {
            if (e.name === 'AbortError') return 'huy'
        }
    }
    taiVe(file)
    return 'taiVe'
}
