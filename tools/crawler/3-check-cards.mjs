// Bước 3: "node 3-check-cards.mjs prompt 18" in prompt soạn thẻ, "node 3-check-cards.mjs" kiểm các thẻ trong content/lessons.
import { isMain, pad, read } from './shared.mjs'

const normalize = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ')
/** Mọi câu ví dụ phải có nguyên văn trong bài gốc, và thẻ phải đủ mục. Trả về danh sách lỗi. */
export function checkCard(card, sourceText) {
    const source = normalize(sourceText)
    const problems = ['formula', 'usage', 'pitfall', 'focus'].filter((k) => !card[k]).map((k) => 'thiếu ' + k)
    if (card.examples?.length !== 4) problems.push('cần đúng 4 câu ví dụ')
    for (const [, en] of card.examples ?? []) if (!source.includes(normalize(en))) problems.push('không có trong bài gốc: ' + en)
    return problems
}
const sourceText = (id) =>
    (read('sources.json').lessons[id] ?? []).flatMap((l) => read(`work/lessons/${l.match(/(\d+)\.html$/)[1]}.json`, { paragraphs: [] }).paragraphs).join('\n')

if (isMain(import.meta.url)) {
    const [, , command, id] = process.argv
    if (command === 'prompt')
        console.log(`Using ONLY the article below, write a grammar card in simple Vietnamese for a beginner.

CONG THUC
(the pattern, 2 lines at most)
DUNG KHI
(when to use it, 2 lines at most)
HAY SAI
(one common mistake) => (correct version)
VI DU
(4 English example sentences copied word for word from the article) => (Vietnamese translation)

If the article does not cover a part, write KHONG CO. Do not add outside knowledge.

${sourceText(id)}`)
    else
        for (let n = 16; n <= 24; n++) {
            const card = read(`../../content/lessons/${pad(n)}.json`)
            if (!card) console.log(n, 'chưa có thẻ')
            else if (card.selfWritten) console.log(n, 'tự viết, không có bài gốc để đối chiếu')
            else console.log(n, checkCard(card, sourceText(n)).join('; ') || 'ok')
        }
}
