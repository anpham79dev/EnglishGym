import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export const duong = (ten) => new URL(ten, import.meta.url)
export const doc = (ten, macDinh) => (existsSync(duong(ten)) ? JSON.parse(readFileSync(duong(ten), 'utf8')) : macDinh)
export const ghi = (ten, data) => {
    mkdirSync(new URL('.', duong(ten)), { recursive: true })
    writeFileSync(duong(ten), typeof data === 'string' ? data : JSON.stringify(data, null, 1) + '\n')
}
export const hai = (n) => String(n).padStart(2, '0')
/** Đúng khi file được chạy trực tiếp, sai khi được test import. */
export const chayThang = (url) => url === pathToFileURL(process.argv[1] ?? '').href
