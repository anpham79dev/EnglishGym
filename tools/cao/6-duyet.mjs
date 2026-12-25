// Bước 6. "node 6-duyet.mjs xuat 2 4 8" ghi lam/duyet/<lô>.prompt.txt cho các bài 2, 4, 8.
// Dán prompt vào một đoạn chat Gemini mới, lưu câu trả lời thành <lô>.tra.txt, rồi chạy "node 6-duyet.mjs doc".
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { bam, docDuyet } from '../../core.js'
import { chayThang, doc, duong, ghi, hai } from './chung.mjs'

const MO = `Check these grammar questions. Solve each one yourself.
Reply with one line per question: number, then codes. No explanations.

- Write the letter of the correct option. If several options are possible, write all of them.
- Add X if the English sounds unnatural.
- Add V if the Vietnamese does not match the English.
- Add N if it is not suitable for a general learner.

Example: 1 B
Example: 2 AC
Example: 3 B V
`
/** 30 câu: 28 câu thật và 2 câu cài sẵn đáp án sai (bay: true). */
export function taoLo(cau, bay) {
    const sai = bay.map((c) => ({ ...c, dung: (c.dung + 1) % 4, bay: true }))
    const lo = [...cau, ...sai].sort((a, b) => (bam('lo' + a.id) < bam('lo' + b.id) ? -1 : 1))
    const dong = lo.map((c, i) => `${i + 1}. ${c.cau} ${c.chon.map((x, j) => 'ABCD'[j] + ' ' + x).join(' / ')} (${c.viet})`)
    return { lo, prompt: MO + '\n' + dong.join('\n') + '\n' }
}
/** Trả về null khi lượt duyệt không bắt được cả hai câu bẫy. */
export function soLo(lo, tra) {
    const ma = docDuyet(tra)
    const giu = []
    for (const [i, c] of lo.entries()) {
        const m = ma[i + 1] ?? ''
        const khop = m.replace(/[^A-D0]/g, '') === 'ABCD'[c.dung]
        if (c.bay) {
            if (khop || !m) return null
        } else if (khop && !/[XN]/.test(m)) giu.push(m.includes('V') ? { ...c, viet: undefined } : c)
    }
    return giu
}

if (chayThang(import.meta.url)) {
    const [, , lenh, ...bai] = process.argv
    if (lenh === 'xuat') {
        const loc = doc('lam/cau-loc.json')
        const chon = bai.flatMap((b) => (loc[b] ?? []).slice(0, 26))
        const du = Object.values(loc).flat().filter((c) => !chon.includes(c))
        const ten = 'bai-' + bai.map(hai).join('-')
        for (let i = 0, n = 1; i < chon.length; i += 28, n++) {
            const { lo, prompt } = taoLo(chon.slice(i, i + 28), du.splice(-2))
            ghi(`lam/duyet/${ten}-lo-${n}.json`, lo)
            ghi(`lam/duyet/${ten}-lo-${n}.prompt.txt`, prompt)
            console.log(`${ten}-lo-${n}: ${lo.length} câu`)
        }
    } else if (existsSync(duong('lam/duyet/'))) {
        const daDuyet = Object.fromEntries(doc('da-duyet.json', []).map((c) => [c.id, c]))
        for (const f of readdirSync(duong('lam/duyet/')).filter((f) => f.endsWith('.tra.txt'))) {
            const ten = f.replace('.tra.txt', '')
            const lo = doc(`lam/duyet/${ten}.json`)
            const giu = soLo(lo, readFileSync(duong('lam/duyet/' + f), 'utf8'))
            console.log(ten, giu ? `giữ ${giu.length}/${lo.length - 2}` : 'KHÔNG bắt được câu bẫy, duyệt lại ở đoạn chat mới')
            giu?.forEach((c) => (daDuyet[c.id] = c))
        }
        ghi('da-duyet.json', Object.values(daDuyet).sort((a, b) => (a.id < b.id ? -1 : 1)))
    }
}
