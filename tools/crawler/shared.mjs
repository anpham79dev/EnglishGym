import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export const resolve = (name) => new URL(name, import.meta.url)
export const read = (name, fallback) => (existsSync(resolve(name)) ? JSON.parse(readFileSync(resolve(name), 'utf8')) : fallback)
export const write = (name, data) => {
    mkdirSync(new URL('.', resolve(name)), { recursive: true })
    writeFileSync(resolve(name), typeof data === 'string' ? data : JSON.stringify(data, null, 1) + '\n')
}
export const pad = (n) => String(n).padStart(2, '0')
/** Đúng khi file được chạy trực tiếp, sai khi được test import. */
export const isMain = (url) => url === pathToFileURL(process.argv[1] ?? '').href
