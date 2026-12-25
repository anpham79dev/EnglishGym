// Toàn bộ logic thuần của web, không đụng DOM hay IndexedDB. Test: node --test core.test.js

// ---------- Ngày ----------
export const homNayMay = () => new Date().toLocaleDateString('sv')
export function congNgay(ngay, n) {
    const d = new Date(ngay + 'T00:00Z')
    d.setUTCDate(d.getUTCDate() + n)
    return d.toISOString().slice(0, 10)
}
export const thuHai = (ngay) => congNgay(ngay, -((new Date(ngay + 'T00:00Z').getUTCDay() + 6) % 7))

// ---------- Lịch học ----------
// takes: [{ de, loai, ngay }] xếp theo thời gian, loai là 1, 2, 3 hoặc 'kiemLai'
export function homNay(lich, takes, ngay) {
    if (ngay < lich.tu) return { kieu: 'chuaBatDau' }

    const daNoi = takes.filter((t) => t.ngay === ngay && t.loai !== 'kiemLai').at(-1)
    const con = conLai(lich, takes)
    const tre = con.filter((b) => (daNoi ? b.duKien <= ngay : b.duKien < ngay)).length
    const rieng = lich.ngayRieng[ngay]

    const coDinh = ['nghi', 'code', 'cua', 'hen'].includes(rieng?.loai)
    if (!daNoi && rieng && (coDinh || !tre)) return { ...rieng, kieu: rieng.loai, tre }

    const buoi = daNoi ? timBuoi(lich, daNoi.de, daNoi.loai) : con[0]
    if (!buoi) return { kieu: 'hetBuoi', tre }

    const them = [...buoi.them, ...(rieng?.them ?? [])]
    return { kieu: 'buoi', buoi, xong: !!daNoi, bu: !!rieng, tre, them }
}
const timBuoi = (lich, de, ngay) => lich.buoi.find((b) => b.de === de && b.ngay === ngay)
export function conLai(lich, takes) {
    const daHoc = new Set(takes.map((t) => t.de + '-' + t.loai))
    return lich.buoi.filter((b) => !daHoc.has(b.de + '-' + b.ngay))
}

/** Như homNay, thêm nút "Học luôn buổi kế" và "Học lại": chon là true hoặc { de, ngay }. */
export function buoiNay(lich, takes, ngay, chon) {
    const r = homNay(lich, takes, ngay)
    if (r.kieu === 'buoi') return r
    const noi = takes.filter((t) => t.ngay === ngay && t.loai !== 'kiemLai').at(-1)
    const buoi = noi
        ? timBuoi(lich, noi.de, noi.loai)
        : chon && (chon.de ? timBuoi(lich, chon.de, chon.ngay) : conLai(lich, takes)[0])
    return buoi ? { kieu: 'buoi', buoi, xong: !!noi, tre: r.tre ?? 0, them: buoi.them } : r
}

// dat: { 1: '2027-01-06' } là ngày đạt của từng đề
export function deCanKiemLai(takes, dat, ngay) {
    const han = congNgay(ngay, -14)
    const daKiem = new Set(takes.filter((t) => t.loai === 'kiemLai').map((t) => t.de))
    return Object.keys(dat)
        .map(Number)
        .find((de) => dat[de] <= han && !daKiem.has(de))
}

/** 84 ô của nút Cả lịch. Các buổi sắp tới được xếp lại theo số buổi đang trễ. */
export function caLich(lich, takes, ngay) {
    const gia = [...takes]
    const o = []
    for (let d = lich.tu; d <= lich.den; d = congNgay(d, 1)) {
        const noi = takes.filter((t) => t.ngay === d)
        const chinh = noi.filter((t) => t.loai !== 'kiemLai').at(-1)
        const ten = lich.ngayRieng[d]?.ten ?? ''
        if (noi.length) o.push({ ngay: d, kieu: 'daHoc', nhan: chinh ? `${chinh.de}.${chinh.loai}` : 'KL', ten })
        else if (d < ngay) o.push({ ngay: d, kieu: ten ? 'nghi' : 'lo', nhan: '', ten })
        else {
            const r = homNay(lich, gia, d)
            if (r.kieu !== 'buoi') o.push({ ngay: d, kieu: 'nghi', nhan: '', ten })
            else {
                gia.push({ de: r.buoi.de, loai: r.buoi.ngay, ngay: d })
                o.push({ ngay: d, kieu: 'sapToi', nhan: `${r.buoi.de}.${r.buoi.ngay}`, ten: lich.tenDe[r.buoi.de] })
            }
        }
    }
    return o
}

// ---------- Tiến độ ----------
export const mucTieu = (de, loai) => (loai === 'kiemLai' || de >= 6 ? 120 : 60)
const datMuc = (t) => t.soBi <= 1 && t.giay >= mucTieu(t.de, t.loai) - 1

export function tienDo(takes, de) {
    const cua = takes.filter((t) => t.de === de)
    let ngayDat = null
    let truot = false
    for (const t of cua) {
        if (![3, 'kiemLai'].includes(t.loai) || t.soBi == null) continue
        truot = !datMuc(t)
        ngayDat = truot ? null : (ngayDat ?? t.ngay)
    }
    const coBi = cua.filter((t) => t.soBi != null)
    return {
        trangThai: ngayDat ? 'dat' : truot ? 'quayLai' : cua.length ? 'dangLuyen' : 'chuaLuyen',
        ngayDat,
        dau: coBi.find((t) => t.loai === 1)?.soBi ?? null,
        cuoi: coBi.at(-1)?.soBi ?? null,
    }
}

/**
 * Dải nói: [trái, rộng] theo phần trăm của đủ giờ, mỗi chỗ bí là một chỗ đứt.
 * Có viBi (giây lúc bấm Bí) thì đứt đúng chỗ. Gemini chỉ cho số lượng nên khi đó chia đều.
 */
export function manhDai(t, ho = 2.4) {
    const het = Math.min(1, t.giay / mucTieu(t.de, t.loai)) * 100
    const viTri = t.viBi?.map((g) => (g / mucTieu(t.de, t.loai)) * 100)
    const dut = viTri ?? Array.from({ length: Math.min(t.soBi, 12) }, (_, i) => ((i + 1) / (Math.min(t.soBi, 12) + 1)) * het)
    const moc = [-ho / 2, ...dut, het + ho / 2]
    return moc.slice(1).map((m, i) => [moc[i] + ho / 2, m - moc[i] - ho]).filter(([, rong]) => rong > 0.5)
}

/** Con số của cửa 2 và cửa 3. */
export function soCua(lich, takes, cauNguPhap, ngay) {
    const trong = takes.filter((t) => t.ngay >= lich.tu && t.ngay <= congNgay(lich.tu, 13))
    const bi = (de, loai) => trong.find((t) => t.de === de && t.loai === loai)?.soBi
    const nghe = takes.filter((t) => t.loai === 2 && t.nghe != null).slice(-5)
    return {
        soNgay: new Set(trong.map((t) => t.ngay)).size,
        soDeGiam: [...new Set(trong.map((t) => t.de))].filter((de) => bi(de, 3) < bi(de, 1)).length,
        soNguPhap: cauNguPhap.filter((c) => c.de <= 3 && c.dung).length,
        noi: takes.filter((t) => t.ngay === ngay && t.loai === 'kiemLai').slice(-5),
        nghe: nghe.reduce((s, t) => s + t.nghe, 0),
        tongNghe: nghe.length * 2,
    }
}

/** Tuần nào nói đủ 4 ngày thì chuỗi thêm 1. Mỗi tháng được nghỉ một tuần, tuần Tết không tính. */
export function chuoiTuan(takes, ngay, lich) {
    const tet = new Set(
        Object.entries(lich.ngayRieng)
            .filter(([, r]) => r.ten.startsWith('Nghỉ Tết'))
            .map(([d]) => thuHai(d)),
    )
    const ngayNoi = [...new Set(takes.map((t) => t.ngay))].sort()
    const dem = {}
    for (const d of ngayNoi) dem[thuHai(d)] = (dem[thuHai(d)] ?? 0) + 1
    const nay = thuHai(ngay)
    const daNghi = new Set()
    let chuoi = 0
    for (let t = thuHai(ngayNoi[0] ?? ngay); t <= nay; t = congNgay(t, 7)) {
        const thang = t.slice(0, 7)
        if (dem[t] >= 4) chuoi++
        else if (t === nay || tet.has(t) || !chuoi) continue
        else if (daNghi.has(thang)) chuoi = 0
        else daNghi.add(thang)
    }
    return { chuoi, tuanNay: dem[nay] ?? 0 }
}

/** 5 đề ngẫu nhiên của cửa 3, cùng một ngày thì mở lại vẫn ra đúng 5 đề đó. */
export const chonDe = (ngay, n = 5) =>
    Array.from({ length: 15 }, (_, i) => i + 1)
        .sort((a, b) => (bam(ngay + a) < bam(ngay + b) ? -1 : 1))
        .slice(0, n)

// ---------- Ôn câu ----------
export const BAC = [1, 3, 7, 16, 35]
export const cauMoi = (o, ngay) => ({ ...o, bac: 0, hen: congNgay(ngay, 1), lan: 0, dung: null, an: false })
/** Bật ra ở bậc 35 ngày là thuộc, hen thành null nên không hẹn nữa. */
export function chamCau(c, dung, ngay) {
    const bac = dung ? c.bac + 1 : 0
    const hen = bac < BAC.length ? congNgay(ngay, BAC[bac]) : null
    return { ...c, bac, hen, lan: c.lan + 1, dung, ngayOn: ngay }
}
export function canOn(cau, ngay, toiDa = 25) {
    const daOn = cau.filter((c) => c.ngayOn === ngay).length
    return cau
        .filter((c) => !c.an && c.hen && c.hen <= ngay)
        .sort((a, b) => (a.hen < b.hen ? -1 : a.hen > b.hen ? 1 : 0))
        .slice(0, Math.max(0, toiDa - daOn))
}

// ---------- Prompt ----------
export function promptGui(focus, ngay1, bi = null) {
    const nguon = bi
        ? `I cannot send a recording. The topic is: ${bi.de}.
These are the ideas I could not say in English:
${bi.y.join('\n')}`
        : 'The recording is in English. I switch to Vietnamese when I am stuck.'
    const bai = `
BAI
(another person talks about the same topic, 80 to 120 words, spoken style, A2 words)

HOI
(question about BAI in Vietnamese) => (short answer in Vietnamese)

TU
(Vietnamese sentence) => (short English sentence) => (the new word and its family, for example: improve, improvement)
`
    const luatBai = `
- Exactly 2 lines in HOI.
- Exactly 4 lines in TU. Take common, useful words from BAI, no names.
- BAI is a different person with a different story. Use the grammar focus at least 4 times.`
    return `You coach a Vietnamese web developer who is weak at grammar (A2 to low B1) and freezes when speaking.
${nguon}
Grammar focus: ${focus}

Reply in exactly this format, with no extra text:

TRANSCRIPT
${bi ? '(write: khong co)' : '(what I said, word for word, keep the Vietnamese parts and the mistakes)'}

CAU
(my Vietnamese part) => (one short English sentence I could say)

LOI
${bi ? '(leave this part empty)' : '(what I said) => (correct version) => (one short reason in very simple Vietnamese)'}

SO CHO BI
${bi ? bi.y.length : '(how many times I switched to Vietnamese)'}
${ngay1 ? bai : ''}
Rules:
- At most 8 lines in CAU, most useful first. Simple words, 10 words at most per sentence.
- At most 2 lines in LOI. Choose mistakes with the grammar focus first.${ngay1 ? luatBai : ''}
- If you cannot hear a part, write [khong ro]. Do not guess.
- Do not give a score.`
}

export const promptLive = (de) => `Let's practice speaking for 5 minutes. You are a friendly interviewer.
Topic: ${de}.
Ask me one short question at a time in simple English, then wait for my answer.
If I switch to Vietnamese, give me one short English sentence I could say, ask me to repeat it, then go on.
Do not correct small mistakes while we talk.
At the end, tell me 2 sentences I should say better.`

export const promptRaDe = (
    focus,
    daCo,
) => `Create grammar practice for a Vietnamese learner (A2 to low B1).
Grammar point: ${focus}
Do not reuse these sentences: ${daCo.join(' | ') || '(none)'}

Reply with exactly 10 lines in this format, with no extra text:
She [...] in a bank. => A work / B works / C working / D to work => B => (one short reason in simple Vietnamese)

Rules:
- Use [...] for the blank. One blank per sentence.
- Exactly one option is correct. The other three must be clearly wrong, not just less natural.
- Every question must test the grammar point above.
- Simple words about work, coding and daily life.
- Spread the correct letters evenly from A to D.`

export const dongCau = (c, i) =>
    `${i + 1}. ${c.cau} ${c.chon.map((x, j) => 'ABCD'[j] + ' ' + x).join(' / ')}`
export const promptDuyet = (ds) => `Answer these grammar questions yourself. Do not explain.
Reply with one line per question: number, then the letter.
If more than one option can be correct, write all those letters.
If no option is correct, write 0.
If the English sounds unnatural, write X.

${ds.map(dongCau).join('\n')}`

// ---------- Tách kết quả Gemini ----------
const boDau = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toUpperCase()
const MUC = { TRANSCRIPT: 'transcript', CAU: 'cau', LOI: 'loi', 'SO CHO BI': 'soBi', BAI: 'bai', HOI: 'hoi', TU: 'tu' }
const boNgoac = (s) => s.trim().replace(/^\((.*)\)$/, '$1').trim()
const tachDong = (s) => s.split(/\s*(?:=>|=&gt;|⇒|→)\s*/).map(boNgoac)

/** thieu liệt kê phần chưa đọc được. Có phần thiếu thì không lưu gì. */
export function tachKetQua(chu, ngay1) {
    const phan = {}
    let muc = null
    for (const goc of chu.replace(/\r/g, '').split('\n')) {
        const dong = goc.replace(/\*\*|__|`/g, '').replace(/^\s*(?:#+|[-*•]|\d+[.)])\s+/, '').trim()
        const [, dau, sau] = boDau(dong).match(/^(TRANSCRIPT|CAU|LOI|SO CHO BI|BAI|HOI|TU)\s*(?::\s*(.*))?$/) ?? []
        if (dau) {
            phan[(muc = MUC[dau])] = sau ? [dong.slice(dong.indexOf(':') + 1).trim()] : []
        } else if (muc && dong) phan[muc].push(dong)
    }
    const cap = (ten) => (phan[ten] ?? []).map(tachDong).filter((d) => d.length > 1 && d[0] && d[1])
    const soBi = phan.soBi?.join(' ').match(/\d+/)
    const k = {
        transcript: (phan.transcript ?? []).join('\n'),
        cau: cap('cau').map(([vi, en]) => ({ vi, en })),
        loi: cap('loi').map(([sai, dung, vi]) => ({ sai, dung, vi: vi ?? '' })),
        soBi: soBi ? Number(soBi[0]) : null,
        bai: (phan.bai ?? []).join(' '),
        hoi: cap('hoi').map(([hoi, dap]) => ({ hoi, dap })),
        tu: cap('tu').map(([vi, en, ho]) => ({ vi, en, ho: ho ?? '' })),
    }
    const thieu = []
    if (!phan.transcript) thieu.push('TRANSCRIPT')
    if (!phan.cau || (ngay1 && k.soBi > 0 && !k.cau.length)) thieu.push('CAU')
    if (!phan.loi) thieu.push('LOI')
    if (k.soBi == null) thieu.push('SO CHO BI')
    if (ngay1 && !k.bai) thieu.push('BAI')
    if (ngay1 && k.hoi.length !== 2) thieu.push('HOI')
    if (ngay1 && k.tu.length < 4) thieu.push('TU')
    return { ...k, thieu }
}

export const tachCau = (bai) => bai.match(/[^.!?]+(?:[.!?]+["”’]?|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? []

// ---------- Câu trắc nghiệm ----------
/** Mã băm cố định theo nội dung câu, để xuất lại nhiều lần vẫn ra cùng một id. */
export function bam(s) {
    let a = 0xdeadbeef
    let b = 0x41c6ce57
    for (const c of s) {
        a = Math.imul(a ^ c.codePointAt(0), 2654435761)
        b = Math.imul(b ^ c.codePointAt(0), 1597334677)
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
    return (a >>> 0).toString(16).padStart(8, '0')
}
export const idCau = (bai, cau) => String(bai).padStart(2, '0') + '-' + bam(cau.toLowerCase().trim())

/** Đọc 10 dòng Gemini ra đề, bỏ câu hỏng. */
export function locDe(chu, bai, idDaCo) {
    const thay = new Set(idDaCo)
    const tot = []
    let bo = 0
    for (const dong of chu.split('\n')) {
        if (!/=>|⇒|→/.test(dong)) continue
        const [cau, lua = '', dap = '', giaiThich = ''] = tachDong(dong.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''))
        const chon = [...lua.matchAll(/(?:^|\/)\s*([A-D])[.)]?\s+([^/]+)/g)].map((m) => m[2].trim())
        const dung = 'ABCD'.indexOf(dap.trim()[0] || '?')
        const id = idCau(bai, cau)
        const hong =
            cau.split('[...]').length !== 2 ||
            chon.length !== 4 ||
            chon.some((c) => !c) ||
            new Set(chon.map((c) => c.toLowerCase())).size !== 4 ||
            !/^[A-D]\b/.test(dap.trim()) ||
            thay.has(id)
        if (hong) bo++
        else {
            thay.add(id)
            tot.push({ id, bai, cau, chon, dung, giaiThich, nguon: 'Gemini' })
        }
    }
    return { tot: tot.slice(0, 10), bo }
}

/** Đọc các dòng "số, rồi mã" của lượt duyệt. */
export function docDuyet(chu) {
    const ra = {}
    for (const m of chu.toUpperCase().matchAll(/^[ \t*-]*(\d+)[ \t.):,-]+([A-DXVN0][A-DXVN0 \t,/]*)\**[ \t]*$/gm))
        ra[m[1]] = m[2].replace(/[^A-Z0]/g, '')
    return ra
}
export const soDapAn = (ds, chu) => {
    const ma = docDuyet(chu)
    return ds.filter((c, i) => ma[i + 1] === 'ABCD'[c.dung])
}

/** 10 câu cho một lượt: câu vừa sai trước, rồi câu chưa làm, rồi câu làm lâu nhất. */
export const chonCau = (ds, n = 10) => {
    const hang = (c) => (!c.lan ? 1 : c.cuoiDung ? 2 : 0)
    return ds
        .filter((c) => !c.daBo)
        .sort((a, b) => hang(a) - hang(b) || (a.sua ?? 0) - (b.sua ?? 0))
        .slice(0, n)
}

// ---------- So từ máy nghe được ----------
const SO = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ')
const GOP = { "won't": 'will not', "can't": 'can not', cannot: 'can not', "let's": 'let us' }
const tachTu = (tu) => {
    const t = tu.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']/gu, '').replace(/^'+|'+$/g, '')
    const day = (GOP[t] ?? t)
        .replace(/n't$/, ' not')
        .replace(/'m$/, ' am')
        .replace(/'re$/, ' are')
        .replace(/'ve$/, ' have')
        .replace(/'ll$/, ' will')
        .replace(/'d$/, ' would')
        .replace(/^(he|she|it|that|there|what|where|who)'s$/, '$1 is')
    return day.split(' ').filter(Boolean).map((x) => (SO.includes(x) ? String(SO.indexOf(x)) : x))
}
/** Trả về từng từ của đáp án, do = true là từ máy không nghe ra. */
export function soTu(dapAn, nghe) {
    const tu = dapAn.split(/\s+/).filter(Boolean)
    const a = tu.flatMap((t, i) => tachTu(t).map((x) => ({ x, i })))
    const b = nghe.split(/\s+/).flatMap(tachTu)
    const L = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0))
    for (let i = a.length - 1; i >= 0; i--)
        for (let j = b.length - 1; j >= 0; j--)
            L[i][j] = a[i].x === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
    const sai = new Set()
    for (let i = 0, j = 0; i < a.length; ) {
        if (j < b.length && a[i].x === b[j]) (i++, j++)
        else if (j < b.length && L[i][j + 1] >= L[i + 1][j]) j++
        else sai.add(a[i++].i)
    }
    return tu.map((t, i) => ({ tu: t, do: sai.has(i) }))
}

// ---------- Bản sao ----------
export const KHO = ['topic', 'take', 'sentence', 'question']
/** Trả về các mục trong bản sao mới hơn mục đang có. File lạ hoặc hỏng thì báo lỗi, không ghi gì. */
export function ghepBanSao(dangCo, chu) {
    let ban
    try {
        ban = JSON.parse(chu)
    } catch {
        throw new Error('File này không đọc được. Dữ liệu trên máy vẫn giữ nguyên.')
    }
    const hopLe = (m) => m && m.id != null && Number.isFinite(m.sua)
    if (ban?.app !== 'englishgym-lite' || !KHO.every((k) => Array.isArray(ban[k]) && ban[k].every(hopLe)))
        throw new Error('Đây không phải bản sao của EnglishGym. Dữ liệu trên máy vẫn giữ nguyên.')
    return Object.fromEntries(
        KHO.map((k) => {
            const sua = new Map(dangCo[k].map((m) => [m.id, m.sua]))
            return [k, ban[k].filter((m) => !(sua.get(m.id) >= m.sua))]
        }),
    )
}
