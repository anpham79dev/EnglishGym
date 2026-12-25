import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as c from './core.js'

const lich = JSON.parse(readFileSync(new URL('lich.json', import.meta.url)))
const noi = (de, loai, ngay, o = {}) => ({ de, loai, ngay, ...o })
const hocDen = (ngay) => lich.buoi.filter((b) => b.duKien < ngay).map((b) => noi(b.de, b.ngay, b.duKien))
const la = (r, de, ngay) => assert.deepEqual([r.kieu, r.buoi?.de, r.buoi?.ngay], ['buoi', de, ngay])

test('lịch: các tình huống trong plan', () => {
    la(c.homNay(lich, [], '2027-01-04'), 1, 1)
    const r = c.homNay(lich, [noi(1, 1, '2027-01-04')], '2027-01-06')
    la(r, 1, 2)
    assert.equal(r.tre, 1)
    const den8 = lich.buoi.slice(0, 4).map((b, i) => noi(b.de, b.ngay, ['2027-01-04', '2027-01-06', '2027-01-07', '2027-01-08'][i]))
    const bu = c.homNay(lich, den8, '2027-01-09')
    la(bu, 2, 2)
    assert.equal(bu.bu, true)
    assert.equal(c.homNay(lich, hocDen('2027-01-15'), '2027-01-15').kieu, 'duPhong')
    const tet = c.homNay(lich, hocDen('2027-02-02'), '2027-02-06')
    assert.deepEqual([tet.kieu, tet.tre], ['nghi', 2])
    const xong = c.homNay(lich, [noi(1, 1, '2027-01-04')], '2027-01-04')
    la(xong, 1, 1)
    assert.equal(xong.xong, true)
})

test('lịch: học đúng hẹn thì khớp cả 84 ngày', () => {
    const o = c.caLich(lich, [], '2027-01-04')
    assert.equal(o.length, 84)
    for (const b of lich.buoi) assert.equal(o.find((x) => x.ngay === b.duKien).nhan, `${b.de}.${b.ngay}`)
})

test('lịch: học luôn buổi kế và học lại', () => {
    la(c.buoiNay(lich, [], '2027-01-02', true), 1, 1)
    assert.equal(c.buoiNay(lich, [], '2027-01-02').kieu, 'chuaBatDau')
    const r = c.buoiNay(lich, [noi(1, 1, '2027-01-02')], '2027-01-02')
    assert.equal(r.xong, true)
    la(c.buoiNay(lich, hocDen('2027-01-15'), '2027-01-15', { de: 2, ngay: 3 }), 2, 3)
})

test('kiểm lại sau 14 ngày, mỗi đề một lần', () => {
    assert.equal(c.deCanKiemLai([], { 1: '2027-01-06' }, '2027-01-19'), undefined)
    assert.equal(c.deCanKiemLai([], { 1: '2027-01-06' }, '2027-01-20'), 1)
    assert.equal(c.deCanKiemLai([noi(1, 'kiemLai', '2027-01-20')], { 1: '2027-01-06' }, '2027-01-21'), undefined)
})

test('tiến độ: đạt phải đủ giờ và nhiều nhất 1 chỗ bí', () => {
    const d1 = noi(1, 1, '2027-01-04', { soBi: 6, giay: 60 })
    const d3 = noi(1, 3, '2027-01-06', { soBi: 1, giay: 60 })
    assert.equal(c.tienDo([], 1).trangThai, 'chuaLuyen')
    assert.equal(c.tienDo([d1, { ...d3, soBi: null }], 1).trangThai, 'dangLuyen')
    assert.deepEqual(c.tienDo([d1, d3], 1), { trangThai: 'dat', ngayDat: '2027-01-06', dau: 6, cuoi: 1 })
    assert.equal(c.tienDo([d1, { ...d3, giay: 30 }], 1).trangThai, 'quayLai')
    const truot = noi(1, 'kiemLai', '2027-01-22', { soBi: 3, giay: 120 })
    assert.equal(c.tienDo([d1, d3, truot], 1).trangThai, 'quayLai')
    assert.equal(c.tienDo([noi(6, 3, '2027-01-28', { soBi: 0, giay: 60 })], 6).trangThai, 'quayLai')
})

test('dải nói: đứt đúng số chỗ bí, dài theo số giây', () => {
    const dai = (o) => c.manhDai(noi(1, 1, '2027-01-04', o))
    assert.deepEqual(dai({ soBi: 0, giay: 60 }), [[0, 100]])
    assert.equal(dai({ soBi: 5, giay: 60 }).length, 6)
    const [cuoi] = dai({ soBi: 1, giay: 30 }).slice(-1)
    assert.ok(Math.abs(cuoi[0] + cuoi[1] - 50) < 0.01)
    assert.ok(Math.abs(dai({ soBi: 1, giay: 60, viBi: [15] })[1][0] - 26.2) < 0.01)
})

test('streak theo tuần: nghỉ một tuần mỗi tháng, Tết không tính', () => {
    const tuan = (t2, n = 4) => Array.from({ length: n }, (_, i) => noi(1, 1, c.congNgay(t2, i)))
    const ba = [...tuan('2027-01-04'), ...tuan('2027-01-11', 2), ...tuan('2027-01-18')]
    assert.deepEqual(c.chuoiTuan(ba, '2027-01-26', lich), { chuoi: 2, tuanNay: 0 })
    assert.equal(c.chuoiTuan(ba, '2027-02-20', lich).chuoi, 0)
    const quaTet = [...tuan('2027-01-25'), ...tuan('2027-02-15')]
    assert.equal(c.chuoiTuan(quaTet, '2027-02-21', lich).chuoi, 2)
    assert.equal(c.chuoiTuan([], '2027-01-04', lich).chuoi, 0)
})

test('số của cửa 2 và cửa 3', () => {
    const t = [
        noi(1, 1, '2027-01-04', { soBi: 5 }),
        noi(1, 2, '2027-01-05', { soBi: 3, nghe: 2 }),
        noi(1, 3, '2027-01-06', { soBi: 1 }),
        noi(2, 1, '2027-01-07', { soBi: 4 }),
        noi(2, 3, '2027-01-11', { soBi: 4 }),
    ]
    const s = c.soCua(lich, t, [{ de: 1, dung: true }, { de: 2, dung: false }, { de: 4, dung: true }], '2027-01-17')
    assert.deepEqual([s.soNgay, s.soDeGiam, s.soNguPhap, s.nghe, s.tongNghe], [5, 1, 1, 2, 2])
    assert.deepEqual(c.chonDe('2027-03-28'), c.chonDe('2027-03-28'))
    assert.equal(new Set(c.chonDe('2027-03-28')).size, 5)
})

test('ôn câu 1, 3, 7, 16, 35 ngày rồi thuộc', () => {
    let x = c.cauMoi({ id: 'a' }, '2027-01-01')
    const hen = [x.hen]
    for (let i = 0; i < 5; i++) hen.push((x = c.chamCau(x, true, x.hen)).hen)
    assert.deepEqual(hen, ['2027-01-02', '2027-01-05', '2027-01-12', '2027-01-28', '2027-03-04', null])
    assert.equal(c.chamCau(x, false, '2027-03-04').hen, '2027-03-05')
    const nhieu = Array.from({ length: 40 }, (_, i) => c.cauMoi({ id: i }, '2027-01-01'))
    assert.equal(c.canOn(nhieu, '2027-01-02').length, 25)
    const daOn = nhieu.map((k, i) => (i < 20 ? c.chamCau(k, true, '2027-01-02') : k))
    assert.equal(c.canOn(daOn, '2027-01-02').length, 5)
})

const MAU = `**TRANSCRIPT**
I am work at a company. Tôi thích, uh, I like.

## CÂU
1. (tôi mới ra trường) => (I just graduated.)
- tôi hơi lo => I am a little nervous.
LỖI:
I am work => I work => bỏ am
SO CHO BI: 2
BAI
My name is Lan. I am a nurse.
I work at night.
HOI
Lan làm nghề gì? => Y tá
Lan làm lúc nào? => Ban đêm
TU
Tôi làm ca đêm. => I work the night shift. => shift
a => b => c
d => e => f
g => h => k`

test('tách kết quả Gemini, kể cả khi có dấu và markdown', () => {
    const k = c.tachKetQua(MAU, true)
    assert.deepEqual(k.thieu, [])
    assert.deepEqual(k.cau[0], { vi: 'tôi mới ra trường', en: 'I just graduated.' })
    assert.deepEqual([k.cau.length, k.loi.length, k.soBi, k.hoi.length, k.tu.length], [2, 1, 2, 2, 4])
    assert.equal(k.bai, 'My name is Lan. I am a nurse. I work at night.')
    assert.equal(c.tachCau(k.bai).length, 3)
})
test('kết quả sai định dạng thì báo đúng phần thiếu', () => {
    assert.deepEqual(c.tachKetQua('Chào bạn, đây là góp ý', false).thieu, ['TRANSCRIPT', 'CAU', 'LOI', 'SO CHO BI'])
    assert.deepEqual(c.tachKetQua(MAU.split('HOI')[0], true).thieu, ['HOI', 'TU'])
    assert.deepEqual(c.tachKetQua('TRANSCRIPT\nhi\nCAU\nLOI\nSO CHO BI\n0', false).thieu, [])
})
test('prompt ngày 3 bỏ BAI, HOI, TU', () => {
    assert.match(c.promptGui('x', true), /\nBAI\n[\s\S]*\nTU\n/)
    assert.doesNotMatch(c.promptGui('x', false), /BAI|HOI|TU\n/)
    assert.match(c.promptGui('x', true, { de: 'my job', y: ['a', 'b'] }), /SO CHO BI\n2\n/)
})

test('lọc đề và so hai lần giải', () => {
    const { tot, bo } = c.locDe(
        `1. She [...] in a bank. => A work / B works / C working / D to work => B => vì she
He [...] tea. => A drink / B drinks / C drinking / D to drink => B => vì he
No blank here. => A a / B b / C c / D d => A => x
They [...] tea. => A drink / B drink / C drinking / D drinks => A => trùng
It [...] rain. => A a / B b / C c => A => thiếu
She [...] in a bank. => A work / B works / C working / D to work => B => lặp`,
        2,
        [],
    )
    assert.deepEqual([tot.length, bo], [2, 4])
    assert.deepEqual(c.soDapAn(tot, '1. B\n2. AB').map((x) => x.cau), ['She [...] in a bank.'])
    assert.equal(c.soDapAn(tot, '1 B X\n').length, 0)
    assert.equal(c.locDe('She [...] in a bank. => A work / B works / C working / D to work => B => x', 2, [tot[0].id]).bo, 1)
})
test('câu vừa sai quay lại trước', () => {
    const ds = [{ id: 1, lan: 1, cuoiDung: true }, { id: 2 }, { id: 3, lan: 2, cuoiDung: false }, { id: 4, daBo: true }]
    assert.deepEqual(c.chonCau(ds).map((x) => x.id), [3, 2, 1])
})

test('so từ máy nghe được', () => {
    const doTo = (a, b) => c.soTu(a, b).filter((t) => t.do).map((t) => t.tu)
    assert.deepEqual(doTo('I’m a web developer.', 'i am a web developer'), [])
    assert.deepEqual(doTo('She works in a bank.', 'she work in a bank'), ['works'])
    assert.deepEqual(doTo('I have worked here for two years.', 'i have work here 2 years'), ['worked', 'for'])
    assert.deepEqual(doTo('I fixed the bug.', 'um i i fixed the the bug'), [])
    assert.deepEqual(doTo('I don’t work on Sundays.', 'i do not work on sundays'), [])
})

test('mở bản sao: mục mới hơn thắng, file hỏng thì không ghi', () => {
    const trong = { topic: [], take: [], sentence: [], question: [] }
    const co = { ...trong, sentence: [{ id: 'a', sua: 5 }, { id: 'b', sua: 1 }] }
    const file = { app: 'englishgym-lite', ...trong, sentence: [{ id: 'a', sua: 3 }, { id: 'b', sua: 2 }, { id: 'c', sua: 1 }] }
    assert.deepEqual(c.ghepBanSao(co, JSON.stringify(file)).sentence.map((x) => x.id), ['b', 'c'])
    assert.throws(() => c.ghepBanSao(co, 'hỏng'), /không đọc được/)
    assert.throws(() => c.ghepBanSao(co, '{"app":"khac"}'), /không phải bản sao/)
})
