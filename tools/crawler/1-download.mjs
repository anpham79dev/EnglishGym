// Bước 1: tải HTML của VOA và file câu Anh Việt vào raw/. File có rồi thì không tải lại.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'

const sources = JSON.parse(readFileSync(new URL('sources.json', import.meta.url)))
const raw = new URL('raw/', import.meta.url)
mkdirSync(raw, { recursive: true })

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
// Muốn để email liên hệ thì đặt biến môi trường CONTACT.
const UA = `englishgym/1.0 (personal study, one-time fetch${process.env.CONTACT ? '; ' + process.env.CONTACT : ''})`
let requestCount = 0

async function download(url, name) {
    const file = new URL(name, raw)
    if (existsSync(file)) return readFileSync(file)
    for (let attempt = 0; ; attempt++) {
        if (requestCount++) await wait(3000)
        const r = await fetch(url, { headers: { 'User-Agent': UA } }).catch((error) => ({ status: 599, error }))
        if (r.ok) {
            const data = Buffer.from(await r.arrayBuffer())
            writeFileSync(file, data)
            console.log('Đã tải', name)
            return data
        }
        const canRetry = r.status === 429 || r.status >= 500
        if (!canRetry || attempt === 3) {
            console.warn(`BỎ QUA ${url}: lỗi ${r.status}`)
            return null
        }
        await wait(5000 * 2 ** attempt)
    }
}

/** Lấy một file trong zip, đọc theo mục lục ở cuối file. */
function unzip(zip, suffix) {
    let p = zip.readUInt32LE(zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')) + 16)
    while (zip.readUInt32LE(p) === 0x02014b50) {
        const [nameLength, extraLength, commentLength] = [28, 30, 32].map((o) => zip.readUInt16LE(p + o))
        const name = zip.toString('utf8', p + 46, p + 46 + nameLength)
        if (name.endsWith(suffix)) {
            const header = zip.readUInt32LE(p + 42)
            const start = header + 30 + zip.readUInt16LE(header + 26) + zip.readUInt16LE(header + 28)
            const data = zip.subarray(start, start + zip.readUInt32LE(p + 20))
            return zip.readUInt16LE(p + 10) ? inflateRawSync(data) : data
        }
        p += 46 + nameLength + extraLength + commentLength
    }
    throw new Error('Không thấy ' + suffix + ' trong file zip')
}

const zip = await download(sources.sentencePairs, 'vie-eng.zip')
if (zip && !existsSync(new URL('vie.txt', raw))) writeFileSync(new URL('vie.txt', raw), unzip(zip, 'vie.txt'))

const links = new Set(Object.values(sources.lessons).flat())
for (const id of sources.topicPages) {
    const html = await download(`${sources.baseUrl}/p/${id}.html`, `topic-${id}.html`)
    for (const m of String(html ?? '').matchAll(/href="(\/a\/[^"?#]*\/(\d+)\.html)"/g)) links.add(m[1])
}
const byId = new Map([...links].map((l) => [l.match(/(\d+)\.html$/)[1], l]))
console.log(`Có ${byId.size} bài`)
for (const [id, l] of byId) await download(sources.baseUrl + l, `${id}.html`)
console.log(`Xong. Gửi ${requestCount} request.`)
