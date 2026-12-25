import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { tachBai } from '../2-tach.mjs'
import { kiemThe } from '../3-kiem-the.mjs'
import { taoCau } from '../4-tao-cau.mjs'
import { loc } from '../5-loc.mjs'
import { soLo, taoLo } from '../6-duyet.mjs'
import { xuat } from '../7-xuat.mjs'

const file = (t) => readFileSync(new URL(t, import.meta.url), 'utf8')
const tao = (en) => taoCau(en, 'dịch', 'nguồn')
const goc = (c) => c.cau.replace('[...]', c.chon[c.dung])

test('tách bài: đúng tiêu đề, không lẫn mục Related', () => {
    const b = tachBai(file('mau.html'))
    assert.deepEqual([b.tieuDe, b.ngay, b.cam], ['Bài mẫu', '2016-08-25', false])
    assert.deepEqual(b.doan.slice(0, 2), ['He works every day.', 'Where does he work?'])
    assert.doesNotMatch(b.doan.join(' '), /Related|Another|Forum|mistake/)
    assert.equal(b.tuMoi.length, 1)
})
test('thẻ phải lấy câu nguyên văn trong bài gốc', () => {
    const the = { congThuc: 'a', dungKhi: 'b', haySai: 'c', focus: 'd', cau: Array(4).fill(['x', 'He doesn’t work.']) }
    assert.deepEqual(kiemThe(the, "So he said: He doesn't work."), kiemThe(the, "He doesn't work."))
    assert.equal(kiemThe(the, 'khác').length, 4)
})
test('tạo câu: 20 cặp mẫu', () => {
    const ds = JSON.parse(file('cau.json')).map((en) => [en, tao(en)])
    assert.deepEqual(ds.filter(([, c]) => !c.length).map(([en]) => en), ['Tom can barely see.', 'I put it there yesterday.', 'Hello there, my friend.', 'The news is good.'])
    for (const [en, cs] of ds) for (const c of cs) {
        assert.equal(goc(c), en)
        assert.equal(new Set(c.chon).size, 4)
    }
})
test('chạy hai lần ra cùng id và cùng thứ tự', () => assert.deepEqual(tao('We met in April.'), tao('We met in April.')))
test('lọc: câu ngắn, từ cấm, lặp động từ', () => {
    const cau = ['He works.', 'He kills old birds.', 'He works at home.', 'He works at night.', 'He works at noon.', 'He works at school.']
    assert.equal(loc(cau.flatMap(tao).filter((c) => c.bai === 2))[2].length, 3)
})
test('duyệt: hai đáp án, sai đáp án, dòng thiếu đều bị loại', () => {
    const cau = ['He works here.', 'She likes tea.', 'Tom needs help.', 'She sings well.', 'He eats rice.'].flatMap(tao).filter((c) => c.bai === 2)
    const bay = ['I am learning French.', 'You can swim here.'].flatMap(tao)
    const { lo } = taoLo(cau, bay)
    const dung = (c) => 'ABCD'[c.chon.indexOf(goc(c).split(' ')[1])]
    const that = lo.filter((c) => !c.bay)
    const sua = new Map([[that[0], 'AB'], [that[1], 'ABCD'[(that[1].dung + 1) % 4]], [that[2], null], [that[3], dung(that[3]) + ' V']])
    const dong = (bat) => lo.map((c, i) => {
        const m = c.bay ? 'ABCD'[(c.dung + (bat ? 3 : 0)) % 4] : sua.has(c) ? sua.get(c) : dung(c)
        return m && `${i + 1} ${m}`
    }).filter(Boolean).join('\n')
    const giu = soLo(lo, dong(true))
    assert.deepEqual(giu.map((c) => c.id), that.slice(3).map((c) => c.id))
    assert.equal(giu[0].viet, undefined)
    assert.equal(soLo(lo, dong(false)), null)
    assert.equal('bay' in xuat(giu, 2)[0], false)
})
