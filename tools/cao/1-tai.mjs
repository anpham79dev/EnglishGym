// Bước 1: tải HTML của VOA và file câu Anh Việt vào raw/. File có rồi thì không tải lại.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'

const nguon = JSON.parse(readFileSync(new URL('nguon.json', import.meta.url)))
const raw = new URL('raw/', import.meta.url)
mkdirSync(raw, { recursive: true })

const cho = (ms) => new Promise((r) => setTimeout(r, ms))
// Muốn để email liên hệ thì đặt biến môi trường LIEN_HE.
const UA = `englishgym-lite/1.0 (personal study, one-time fetch${process.env.LIEN_HE ? '; ' + process.env.LIEN_HE : ''})`
let soLanTai = 0

async function tai(url, ten) {
    const file = new URL(ten, raw)
    if (existsSync(file)) return readFileSync(file)
    for (let lan = 0; ; lan++) {
        if (soLanTai++) await cho(3000)
        const r = await fetch(url, { headers: { 'User-Agent': UA } }).catch((e) => ({ status: 599, loi: e }))
        if (r.ok) {
            const data = Buffer.from(await r.arrayBuffer())
            writeFileSync(file, data)
            console.log('Đã tải', ten)
            return data
        }
        const thuLai = r.status === 429 || r.status >= 500
        if (!thuLai || lan === 3) {
            console.warn(`BỎ QUA ${url}: lỗi ${r.status}`)
            return null
        }
        await cho(5000 * 2 ** lan)
    }
}

/** Lấy một file trong zip, đọc theo mục lục ở cuối file. */
function giaiNen(zip, duoi) {
    let p = zip.readUInt32LE(zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')) + 16)
    while (zip.readUInt32LE(p) === 0x02014b50) {
        const [dai, them, ghiChu] = [28, 30, 32].map((o) => zip.readUInt16LE(p + o))
        const ten = zip.toString('utf8', p + 46, p + 46 + dai)
        if (ten.endsWith(duoi)) {
            const dau = zip.readUInt32LE(p + 42)
            const tu = dau + 30 + zip.readUInt16LE(dau + 26) + zip.readUInt16LE(dau + 28)
            const data = zip.subarray(tu, tu + zip.readUInt32LE(p + 20))
            return zip.readUInt16LE(p + 10) ? inflateRawSync(data) : data
        }
        p += 46 + dai + them + ghiChu
    }
    throw new Error('Không thấy ' + duoi + ' trong file zip')
}

const zip = await tai(nguon.cauAnhViet, 'vie-eng.zip')
if (zip && !existsSync(new URL('vie.txt', raw))) writeFileSync(new URL('vie.txt', raw), giaiNen(zip, 'vie.txt'))

const link = new Set(Object.values(nguon.bai).flat())
for (const so of nguon.chuDe) {
    const html = await tai(`${nguon.goc}/p/${so}.html`, `chu-de-${so}.html`)
    for (const m of String(html ?? '').matchAll(/href="(\/a\/[^"?#]*\/(\d+)\.html)"/g)) link.add(m[1])
}
const theoSo = new Map([...link].map((l) => [l.match(/(\d+)\.html$/)[1], l]))
console.log(`Có ${theoSo.size} bài`)
for (const [so, l] of theoSo) await tai(nguon.goc + l, `${so}.html`)
console.log(`Xong. Gửi ${soLanTai} request.`)
