// Bước 3: "node 3-kiem-the.mjs prompt 18" in prompt soạn thẻ, "node 3-kiem-the.mjs" kiểm các thẻ trong kho/bai.
import { chayThang, doc, hai } from './chung.mjs'

const gon = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ')
/** Mọi câu ví dụ phải có nguyên văn trong bài gốc, và thẻ phải đủ mục. Trả về danh sách lỗi. */
export function kiemThe(the, baiGoc) {
    const goc = gon(baiGoc)
    const loi = ['congThuc', 'dungKhi', 'haySai', 'focus'].filter((k) => !the[k]).map((k) => 'thiếu ' + k)
    if (the.cau?.length !== 4) loi.push('cần đúng 4 câu ví dụ')
    for (const [, en] of the.cau ?? []) if (!goc.includes(gon(en))) loi.push('không có trong bài gốc: ' + en)
    return loi
}
const baiGoc = (so) =>
    (doc('nguon.json').bai[so] ?? []).flatMap((l) => doc(`lam/bai/${l.match(/(\d+)\.html$/)[1]}.json`, { doan: [] }).doan).join('\n')

if (chayThang(import.meta.url)) {
    const [, , lenh, so] = process.argv
    if (lenh === 'prompt')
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

${baiGoc(so)}`)
    else
        for (let n = 16; n <= 24; n++) {
            const the = doc(`../../kho/bai/${hai(n)}.json`)
            if (!the) console.log(n, 'chưa có thẻ')
            else if (the.tuViet) console.log(n, 'tự viết, không có bài gốc để đối chiếu')
            else console.log(n, kiemThe(the, baiGoc(n)).join('; ') || 'ok')
        }
}
