// Bước 6. "node 6-review.mjs export 2 4 8" ghi work/review/<lô>.prompt.txt cho các bài 2, 4, 8.
// Dán prompt vào một đoạn chat Gemini mới, lưu câu trả lời thành <lô>.answer.txt, rồi chạy "node 6-review.mjs import".
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { hash, parseAnswers } from '../../js/core.js'
import { isMain, pad, read, resolve, write } from './shared.mjs'

const INTRO = `Check these grammar questions. Solve each one yourself.
Reply with one line per question: number, then codes. No explanations.

- Write the letter of the correct option. If several options are possible, write all of them.
- Add X if the English sounds unnatural.
- Add V if the Vietnamese does not match the English.
- Add N if it is not suitable for a general learner.

Example: 1 B
Example: 2 AC
Example: 3 B V
`
/** 30 câu: 28 câu thật và 2 câu cài sẵn đáp án sai (trap: true). */
export function makeBatch(questions, traps) {
    const wrong = traps.map((c) => ({ ...c, answer: (c.answer + 1) % 4, trap: true }))
    const batch = [...questions, ...wrong].sort((a, b) => (hash('batch' + a.id) < hash('batch' + b.id) ? -1 : 1))
    const lines = batch.map((c, i) => `${i + 1}. ${c.text} ${c.options.map((x, j) => 'ABCD'[j] + ' ' + x).join(' / ')} (${c.translation})`)
    return { batch, prompt: INTRO + '\n' + lines.join('\n') + '\n' }
}
/** Trả về null khi lượt duyệt không bắt được cả hai câu bẫy. */
export function gradeBatch(batch, reply) {
    const codes = parseAnswers(reply)
    const kept = []
    for (const [i, c] of batch.entries()) {
        const m = codes[i + 1] ?? ''
        const matches = m.replace(/[^A-D0]/g, '') === 'ABCD'[c.answer]
        if (c.trap) {
            if (matches || !m) return null
        } else if (matches && !/[XN]/.test(m)) kept.push(m.includes('V') ? { ...c, translation: undefined } : c)
    }
    return kept
}

if (isMain(import.meta.url)) {
    const [, , command, ...lessons] = process.argv
    if (command === 'export') {
        const filtered = read('work/questions-filtered.json')
        const picked = lessons.flatMap((b) => (filtered[b] ?? []).slice(0, 26))
        const spare = Object.values(filtered).flat().filter((c) => !picked.includes(c))
        const name = 'lesson-' + lessons.map(pad).join('-')
        for (let i = 0, n = 1; i < picked.length; i += 28, n++) {
            const { batch, prompt } = makeBatch(picked.slice(i, i + 28), spare.splice(-2))
            write(`work/review/${name}-batch-${n}.json`, batch)
            write(`work/review/${name}-batch-${n}.prompt.txt`, prompt)
            console.log(`${name}-batch-${n}: ${batch.length} câu`)
        }
    } else if (existsSync(resolve('work/review/'))) {
        const approved = Object.fromEntries(read('approved.json', []).map((c) => [c.id, c]))
        for (const f of readdirSync(resolve('work/review/')).filter((f) => f.endsWith('.answer.txt'))) {
            const name = f.replace('.answer.txt', '')
            const batch = read(`work/review/${name}.json`)
            const kept = gradeBatch(batch, readFileSync(resolve('work/review/' + f), 'utf8'))
            console.log(name, kept ? `giữ ${kept.length}/${batch.length - 2}` : 'KHÔNG bắt được câu bẫy, duyệt lại ở đoạn chat mới')
            kept?.forEach((c) => (approved[c.id] = c))
        }
        write('approved.json', Object.values(approved).sort((a, b) => (a.id < b.id ? -1 : 1)))
    }
}
