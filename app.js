import Alpine from './alpine.js'
import * as c from './core.js'
import * as kho from './store.js'
import * as v from './voice.js'
import { ghiAm, fileAm } from './recorder.js'
import { THE, GOC, LOAI_TU, NHOM, TEN_THEM, DE_DU_PHONG } from './grammar.js'

const lich = await (await fetch('lich.json')).json()
const VIEC = {
    1: ['on', 'the', 'noi', 'gui', 'noiLai'],
    2: ['on', 'nghe', 'doc', 'nguPhap', 'noi'],
    3: ['nghe', 'onDe', 'noi', 'gui'],
}
const nho = {
    lay: (k) => JSON.parse(localStorage.getItem('eg:' + k) ?? 'null'),
    giu: (k, x) => localStorage.setItem('eg:' + k, JSON.stringify(x)),
}
const chep = (chu) =>
    navigator.clipboard?.writeText(chu).then(() => true, () => false) ?? Promise.resolve(false)

const MAU = ['#d8371f', '#ffc629', '#1d4ed8', '#ff9cc0', '#06754a']
const vachTrong = () => Array.from({ length: 60 }, () => ({ cao: 6, bi: false }))

// Những thứ không cần Alpine theo dõi
let dungGhi = null
let fileGui = null
let khoaManHinh = null

Alpine.data('web', () => ({
    // ---------- Dữ liệu ----------
    topic: [], take: [], sentence: [], question: [],
    man: 'homNay', ngay: c.homNayMay(), sanSang: false, tin: '', chon: null,
    moBuoc: null, phu: null, // phu: lớp phủ đang mở: noi, on, gui, lich, ranhTay, xemDe
    GOC, LOAI_TU, NHOM, DE_DU_PHONG, coMayNghe: v.coMayNghe, coGiongViet: v.coGiongViet(),

    MAN: [['homNay', 'Hôm nay', 'house'], ['de', 'Đề', 'target'], ['nguPhap', 'Ngữ pháp', 'book-open'], ['cau', 'Câu', 'library']],
    ICON: {
        on: 'layers', the: 'book-open', noi: 'mic', gui: 'send', noiLai: 'repeat',
        nghe: 'headphones', doc: 'book-text', nguPhap: 'pencil-line', onDe: 'layers',
    },
    O_LICH: { daHoc: 'Đã học', sapToi: 'Sắp tới', nghi: 'Nghỉ', lo: 'Lỡ' },

    async init() {
        this.$watch('phu', (p) => document.documentElement.classList.toggle('khoaCuon', !!p))
        Object.assign(this, await kho.docHet())
        const chon = nho.lay('chon')
        if (chon?.ngay === this.ngay) this.chon = chon.gi
        this.raDe = nho.lay('raDe')
        this.banNhap = (await kho.layAm('nhap')) ?? null
        this.sanSang = true
        v.khiCoGiong(() => (this.coGiongViet = v.coGiongViet()))
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) return this.dungRanhTay()
            if (!this.phu) this.ngay = c.homNayMay()
        })
    },
    bao(tin) {
        this.tin = tin
        clearTimeout(this._hen)
        this._hen = setTimeout(() => (this.tin = ''), 5000)
    },
    async ghi(theoKho) {
        try {
            await kho.luu(theoKho)
        } catch (e) {
            this.bao('Không lưu được: ' + e.message)
            throw e
        }
        for (const [k, ds] of Object.entries(theoKho)) {
            const moi = new Map(ds.map((m) => [m.id, m]))
            this[k] = [...this[k].filter((m) => !moi.has(m.id)), ...ds]
        }
    },
    sang(man) {
        v.im()
        this.man = man
        this.baiMo = null
        scrollTo(0, 0)
    },
    dong() {
        v.im()
        this.phu = null
        this.ngay = c.homNayMay()
    },

    // ---------- Hôm nay ----------
    get noi_() {
        return this.take.filter((t) => !t.daBo).sort((a, b) => a.luc - b.luc)
    },
    get hn() {
        return c.buoiNay(lich, this.noi_, this.ngay, this.chon)
    },
    get cacBuoc() {
        const { de, ngay } = this.hn.buoi
        return lich.buoc[ngay].map((ten, i) => ({
            viec: VIEC[ngay][i],
            ten: ten.replace(/, [^,]*phút$/, ''),
            phut: (ngay === 3 && de < 6 ? ten.replace('2 phút', '1 phút') : ten).match(/[^,]*phút$/)?.[0].trim(),
        }))
    },
    get takeNay() {
        const { de, ngay } = this.hn.buoi
        return this.noi_.filter((t) => t.ngay === this.ngay && t.de === de && t.loai === ngay).at(-1)
    },
    xongBuoc(viec) {
        if (viec === 'on') return !this.denHan.length
        if (viec === 'noi') return !!this.takeNay
        if (viec === 'gui') return this.takeNay?.soBi != null
        if (viec === 'nghe') return this.hn.buoi.ngay === 2 && this.de(this.hn.buoi.de).nghe?.length === 2
        return false
    },
    /** Lần nói ngày 1 hoặc 3 gần nhất chưa dán kết quả, không tính buổi đang mở. */
    get choDan() {
        return this.noi_.filter((t) => [1, 3].includes(t.loai) && t.soBi == null && t.ngay < this.ngay).at(-1)
    },
    get kiemLai() {
        const nay = this.noi_.filter((t) => t.ngay === this.ngay && t.loai === 'kiemLai').at(-1)
        if (this.hn.kieu === 'cua' || this.hn.kieu === 'chuaBatDau') return null
        if (nay) return { de: nay.de, xong: nay }
        if (this.hn.buoi?.ngay !== 2 && c.conLai(lich, this.noi_).length) return null
        const dat = {}
        for (let i = 1; i <= 15; i++) if (this.tienDo(i).ngayDat) dat[i] = this.tienDo(i).ngayDat
        const de = c.deCanKiemLai(this.noi_, dat, this.ngay)
        return de ? { de } : null
    },
    get chuoi() {
        return c.chuoiTuan(this.noi_, this.ngay, lich)
    },
    get tuan() {
        const dau = c.thuHai(this.ngay)
        return ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((thu, i) => {
            const ngay = c.congNgay(dau, i)
            return { thu, ngay, noi: this.noi_.some((t) => t.ngay === ngay) }
        })
    },
    mucTieu: c.mucTieu,
    get soCua() {
        return c.soCua(lich, this.noi_, this.sentence.filter((s) => s.loai === 'nguPhap'), this.ngay)
    },
    get deCua3() {
        return c.chonDe(this.ngay).map((de) => ({ de, take: this.soCua.noi.find((t) => t.de === de) }))
    },
    get cua2() {
        return this.ngay < '2027-02-01'
    },
    get vuaDat() {
        return this.cacDe.find((d) => d.ngayDat === this.ngay)
    },
    get nhacBanSao() {
        const luc = nho.lay('banSao') ?? this.noi_[0]?.luc
        return this.man && luc && Date.now() - luc > 6.5 * 864e5
    },
    get conBuoi() {
        return c.conLai(lich, this.noi_).length > 0
    },
    hocLuon(gi = true) {
        this.chon = gi
        nho.giu('chon', { ngay: this.ngay, gi })
    },
    oLich: [],
    moLich() {
        this.oLich = c.caLich(lich, this.noi_, this.ngay)
        this.phu = 'lich'
    },

    // ---------- Áp phích ----------
    /** Màu xếp lệch hàng để hai tấm cạnh nhau không trùng, cả khi xếp 2 cột lẫn 5 cột. */
    mauDe: (id) => 'm' + [0, 1, 2, 3, 4, 2, 3, 4, 0, 1, 4, 0, 1, 2, 3][id - 1],
    mauBai: (so) => 'm' + NHOM.findIndex(([, ds]) => ds.includes(so)),
    get mauNay() {
        return this.hn.buoi && this.hn.kieu === 'buoi' ? this.mauDe(this.hn.buoi.de) : { cua: 'm2', chuaBatDau: 'm0', hetBuoi: 'm4' }[this.hn.kieu] ?? 'm3'
    },
    get tranhNay() {
        return this.hn.buoi && this.hn.kieu === 'buoi' ? this.hn.buoi.de : { cua: 'cua', chuaBatDau: 1, hetBuoi: 5 }[this.hn.kieu] ?? 'nghi'
    },
    get deOn() {
        return this.theOn?.de ?? this.hn.buoi?.de ?? 1
    },
    get mauPhu() {
        const de = { noi: () => this.n.de, on: () => (this.theOn ? this.deOn : 5), ranhTay: () => this.r.ds[this.r.i].de, xemDe: () => this.deMo }[this.phu]
        return de ? 'ap ' + this.mauDe(de()) : ''
    },
    /** Thanh trạng thái của điện thoại lấy đúng màu đang phủ mép trên màn hình. */
    toThanh() {
        const mau = this.mauPhu.slice(3) || (!this.phu && this.sanSang && (this.man === 'homNay' ? this.mauNay : this.baiMo ? this.mauBai(this.baiMo.so) : ''))
        const goc = ['#ffffff', '#10143a']
        document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => (m.content = mau ? MAU[mau[1]] : goc[i]))
    },

    // ---------- Đề ----------
    de(id) {
        const t = this.topic.find((x) => x.id === id)
        return { id, ten: lich.tenDe[id], en: THE[id - 1].en, ...t }
    },
    tienDo(id) {
        return c.tienDo(this.noi_, id)
    },
    get cacDe() {
        return Array.from({ length: 15 }, (_, i) => ({ ...this.de(i + 1), ...this.tienDo(i + 1) }))
    },
    deMo: null,
    moDe(id) {
        this.deMo = id
        this.phu = 'xemDe'
    },
    get soDat() {
        return this.cacDe.filter((d) => d.trangThai === 'dat').length
    },
    /** Dải nói của lần đầu và lần mới nhất, để đặt cạnh nhau mà so. */
    daiCua(de) {
        const co = this.noi_.filter((t) => t.de === de && t.soBi != null)
        const dau = co.find((t) => t.loai === 1)
        const cuoi = co.at(-1)
        return [dau && ['Ngày đầu', dau], cuoi && cuoi !== dau && ['Mới nhất', cuoi]]
            .filter(Boolean)
            .map(([ten, t]) => ({ ten, soBi: t.soBi, het: Math.min(100, (t.giay / c.mucTieu(t.de, t.loai)) * 100), manh: c.manhDai(t) }))
    },
    TRANG_THAI: { chuaLuyen: 'Chưa luyện', dangLuyen: 'Đang luyện', dat: 'Đạt', quayLai: 'Cần quay lại' },
    async thayDe(id, ten) {
        const moi = DE_DU_PHONG.find((d) => d[0] === ten)
        await this.ghi({ topic: [{ ...this.de(id), ten: ten || lich.tenDe[id], en: moi?.[1] ?? THE[id - 1].en }] })
    },
    async ngheLai(de, dau) {
        const ds = this.noi_.filter((t) => t.de === de)
        for (const t of dau ? ds : ds.reverse()) {
            const am = await kho.layAm(t.id)
            if (!am) continue
            v.im()
            this._may?.pause()
            this._may = new Audio(URL.createObjectURL(am.blob))
            return this._may.play()
        }
        this.bao('Máy này không có bản ghi của đề này.')
    },

    // ---------- Nói và ghi âm ----------
    n: null, banNhap: null,
    moNoi(de, loai, luu = true) {
        this.n = { de, loai, luu, toiDa: c.mucTieu(de, loai), giay: 0, bi: 0, viBi: [], dang: false, loi: '', vach: vachTrong() }
        this.phu = 'noi'
        v.im()
    },
    async batDau() {
        const n = this.n
        n.loi = ''
        Object.assign(n, { bi: 0, viBi: [], giay: 0, vach: vachTrong() })
        navigator.storage?.persist?.()
        const { de, loai } = n
        try {
            dungGhi = await ghiAm({
                toiDa: n.toiDa,
                moiGiay: (g, to) => {
                    const v = this.n.vach[Math.min(59, Math.floor((g / n.toiDa) * 60))]
                    this.n.giay = Math.floor(g)
                    v.cao = Math.max(v.cao, 12 + to * 88)
                },
                luuTam: (blob, giay) => n.luu && kho.luuAm('nhap', { blob, giay, de, loai, bi: this.n.bi, viBi: [...this.n.viBi], ngay: this.ngay }).catch(() => {}),
                xong: (blob, giay) => this.noiXong(blob, giay),
            })
            this.n.dang = true
        } catch (e) {
            this.n.loi = e.message
        }
    },
    dungNoi: () => dungGhi?.(),
    bamBi() {
        const n = this.n
        n.bi++
        n.viBi.push(n.giay)
        n.vach[Math.min(59, Math.floor((n.giay / n.toiDa) * 60))].bi = true
    },
    async noiXong(blob, giay) {
        const { de, loai, luu, bi, viBi } = this.n
        this.n.dang = false
        if (luu && giay < 5) return (this.n.loi = 'Mới nói chưa tới 5 giây nên không lưu. Thử lại nhé.')
        const t = luu && (await this.luuLanNoi({ blob, giay, de, loai, bi, viBi: [...viBi], ngay: this.ngay }))
        this.phu = null
        if (t && t.soBi == null) this.moGui(t)
    },
    async luuLanNoi({ blob, giay, de, loai, bi, viBi, ngay }) {
        const tuDem = loai === 2 || loai === 'kiemLai'
        const nghe = loai === 2 && this.de(de).nghe ? this.de(de).nghe.filter(Boolean).length : null
        const t = {
            id: crypto.randomUUID(), de, loai, ngay, luc: Date.now(),
            giay: Math.round(giay), soBi: tuDem ? bi : null, nghe, ...(tuDem && viBi && { viBi }),
        }
        // Giữ ghi âm trước, để lỡ lỗi giữa chừng thì vẫn còn bản nháp.
        await kho.luuAm(t.id, { blob, giay })
        await this.ghi({ take: [t] })
        await kho.xoaAm('nhap')
        this.banNhap = null
        // Mỗi đề chỉ giữ bản đầu và bản cuối.
        for (const cu of this.noi_.filter((x) => x.de === de).slice(1, -1)) await kho.xoaAm(cu.id)
        if (loai === 2) await this.themCau(de)
        this.moBuoc = 'gui'
        if (loai === 'kiemLai') this.xemDat(de)
        return t
    },
    async cuuNhap(giu) {
        if (giu) await this.luuLanNoi(this.banNhap)
        else await kho.xoaAm('nhap')
        this.banNhap = null
    },
    async boLanNoi(t) {
        if (!(await this.hoiLai('Bỏ lần nói này?', 'Bản ghi bị xoá và buổi học tính là chưa nói.', 'Bỏ lần nói'))) return
        await this.ghi({ take: [{ ...t, daBo: true }] })
        await kho.xoaAm(t.id)
    },

    // ---------- Gemini ----------
    g: null,
    async moGui(t) {
        this.g = { take: t, chu: '', loi: '', goTay: false, y: '', coFile: false, daChep: false }
        this.phu = 'gui'
        // Chuẩn bị file từ trước: trình duyệt chỉ cho chia sẻ ngay lúc bấm.
        const am = await kho.layAm(t.id)
        fileGui = am && fileAm(am.blob, `de-${t.de}-ngay-${t.loai}`)
        this.g.coFile = !!fileGui
    },
    prompt(bi) {
        const { de, loai } = this.g.take
        return c.promptGui(THE[de - 1].focus, loai === 1, bi)
    },
    async guiGemini() {
        // Không await trước chiaSe, nếu không trình duyệt coi như không còn trong lần bấm.
        const daChep = chep(this.prompt())
        const kq = await kho.chiaSe(fileGui)
        this.g.daChep = await daChep
        if (!this.g.daChep) return this.bao('Chưa chép được prompt. Bấm Chép prompt.')
        this.bao(kq === 'taiVe' ? 'Đã tải file và chép prompt. Gắn file vào Gemini rồi dán.' : 'Đã chép prompt. Dán vào Gemini rồi gửi.')
    },
    async chepPrompt(chu) {
        this.bao((await chep(chu)) ? 'Đã chép prompt.' : 'Trình duyệt không cho chép.')
    },
    chepGoTay() {
        const y = this.g.y.split('\n').map((s) => s.trim()).filter(Boolean)
        if (!y.length) return this.bao('Gõ ít nhất một chỗ bí.')
        this.chepPrompt(this.prompt({ de: this.de(this.g.take.de).en, y }))
    },
    async dan() {
        const chu = await navigator.clipboard?.readText?.().catch(() => '')
        if (chu) this.g.chu = chu
        if (!this.g.chu.trim()) return (this.g.loi = 'Chưa có gì để đọc. Dán câu trả lời vào ô bên dưới rồi bấm Lưu.')
        await this.luuKetQua()
    },
    async luuKetQua() {
        const t = this.g.take
        const k = c.tachKetQua(this.g.chu, t.loai === 1)
        if (k.thieu.length) {
            this.g.loi = `Chưa đọc được phần ${k.thieu.join(', ')}. Sửa trong ô bên dưới hoặc chép lại từ Gemini. Chưa lưu gì.`
            return
        }
        const moi = { ...t, soBi: k.soBi, transcript: k.transcript, loi: k.loi.slice(0, 2), cau: k.cau }
        const theoKho = { take: [moi] }
        if (t.loai === 1) theoKho.topic = [{ ...this.de(t.de), bai: k.bai, hoi: k.hoi, tu: k.tu.slice(0, 4), bi: k.cau.slice(0, 4), nghe: null }]
        await this.ghi(theoKho)
        if (t.loai === 1) await this.themCau(t.de, true)
        this.moBuoc = t.loai === 1 ? 'noiLai' : 'gui'
        this.phu = null
        this.bao('Đã lưu kết quả.')
        this.xemDat(t.de)
    },
    phaoGiay: false,
    xemDat(de) {
        if (this.tienDo(de).ngayDat !== this.ngay) return
        this.phaoGiay = true
        setTimeout(() => (this.phaoGiay = false), 3500)
    },

    // ---------- Câu ----------
    tim: '', sua: null,
    /** Chỗ bí vào khi dán kết quả ngày 1, ngữ pháp và từ mới vào khi xong ngày 2. */
    async themCau(de, thayMoi = false) {
        const t = this.de(de)
        const ds = (t.bi ?? []).map((x, i) => ({ ...x, id: `${de}-bi-${i}`, loai: 'bi' }))
        if (this.noi_.some((x) => x.de === de && x.loai === 2)) {
            THE[de - 1].cau.forEach(([vi, en], i) => ds.push({ id: `${de}-np-${i}`, loai: 'nguPhap', vi, en }))
            t.tu?.forEach((x, i) => ds.push({ ...x, id: `${de}-tu-${i}`, loai: 'tu' }))
        }
        const moi = ds.filter((x) => {
            const cu = this.sentence.find((s) => s.id === x.id)
            return !cu || (thayMoi && !cu.lan)
        })
        await this.ghi({ sentence: moi.map((x) => c.cauMoi({ ...x, de }, c.homNayMay())) })
    },
    LOAI: { bi: 'Chỗ bí', nguPhap: 'Ngữ pháp', tu: 'Từ mới' },
    get denHan() {
        return c.canOn(this.sentence, this.ngay)
    },
    get cauTim() {
        const q = this.tim.toLowerCase().trim()
        return this.sentence
            .filter((s) => !q || (s.vi + ' ' + s.en).toLowerCase().includes(q))
            .sort((a, b) => a.an - b.an || b.de - a.de || (a.id < b.id ? -1 : 1))
    },
    cauDe(de) {
        return this.sentence.filter((s) => s.de === de && !s.an)
    },
    henOn(s) {
        if (s.an) return 'Đang ẩn'
        return s.hen ? `Ôn ngày ${this.ngayVN(s.hen)}` : 'Đã thuộc'
    },
    luuCau(s, o) {
        this.sua = null
        return this.ghi({ sentence: [{ ...Alpine.raw(s), ...o }] })
    },
    tuCua: (en) => en.split(/\s+/).map((tu) => ({ tu, tra: tu.replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') })),
    youglish: (tu) => `https://youglish.com/pronounce/${encodeURIComponent(tu)}/english/us`,
    docCau: (en) => v.doc([en]),

    // Lật thẻ. cham = false là chỉ luyện, không đổi lịch ôn.
    o: null,
    moOn(ds, cham) {
        this.o = { ds: ds.map((s) => ({ ...s })), i: 0, lat: false, cham, nghe: null, dangNghe: false, loi: '' }
        this.phu = 'on'
    },
    moNguPhap(so) {
        this.moOn(this.the(so).cau.map(([vi, en]) => ({ vi, en, de: Math.min(so, 15) })), false)
    },
    get theOn() {
        return this.o?.ds[this.o.i]
    },
    async cham(dung) {
        const s = this.sentence.find((x) => x.id === this.theOn.id)
        if (this.o.cham) await this.ghi({ sentence: [c.chamCau(Alpine.raw(s), dung, this.ngay)] })
        v.im()
        Object.assign(this.o, { i: this.o.i + 1, lat: false, nghe: null, loi: '' })
    },
    async noiThu() {
        const o = this.o
        o.dangNghe = true
        o.loi = ''
        try {
            o.nghe = c.soTu(this.theOn.en, await v.ngheNoi())
            o.lat = true
        } catch (e) {
            o.loi = e.message
        }
        o.dangNghe = false
    },

    // ---------- Rảnh tay ----------
    r: null,
    get cauRanhTay() {
        const han = this.denHan
        const them = this.hn.buoi ? this.cauDe(this.hn.buoi.de).filter((s) => !han.includes(s)) : []
        return [...han, ...them]
    },
    async batRanhTay(tu = 0) {
        if (!tu) this.r = { ds: this.cauRanhTay.map((s) => ({ vi: s.vi, en: s.en, de: s.de })), i: 0, hien: false, dang: true }
        this.phu = 'ranhTay'
        this.r.dang = true
        khoaManHinh = await navigator.wakeLock?.request('screen').catch(() => null)
        const het = await v.ranhTay(this.r.ds, tu, (i, hien) => {
            if (i != null) this.r.i = i
            this.r.hien = hien
        })
        if (het) this.dungRanhTay()
    },
    dungRanhTay() {
        if (!this.r?.dang) return
        this.r.dang = false
        v.im()
        khoaManHinh?.release()
    },

    // ---------- Nghe đọc ----------
    cauDoc: -1, hienChu: false,
    baiCua(de) {
        return c.tachCau(this.de(de).bai ?? '')
    },
    ngheBai(de, tu = 0) {
        return v.doc(this.baiCua(de), { tu, khiDoc: (i) => (this.cauDoc = i) })
    },
    im: v.im,
    async chamNghe(de, i, dung) {
        const nghe = [...(this.de(de).nghe ?? [])]
        nghe[i] = dung
        const theoKho = { topic: [{ ...this.de(de), nghe }] }
        const t = this.takeNay
        if (t?.loai === 2) theoKho.take = [{ ...t, nghe: nghe.filter(Boolean).length }]
        await this.ghi(theoKho)
    },

    // ---------- Kho ngữ pháp ----------
    baiMo: null, theThem: {}, q: null, raDe: null, chuDe: '', loiDe: '',
    the(so) {
        return THE[so - 1] ?? this.theThem[so] ?? { so, ten: TEN_THEM[so], cau: [], link: [] }
    },
    get khoaBaiTap() {
        return this.hn.kieu === 'buoi' && !this.hn.xong
    },
    tiLe(so) {
        const ds = this.question.filter((x) => x.bai === so && x.lan && !x.daBo)
        const lan = ds.reduce((s, x) => s + x.lan, 0)
        return lan ? Math.round((ds.reduce((s, x) => s + x.lanDung, 0) / lan) * 100) : null
    },
    async moBai(so) {
        const tai = (loai) =>
            fetch(`kho/${loai}/${String(so).padStart(2, '0')}.json`).then((r) => (r.ok ? r.json() : null), () => null)
        if (so > 15) this.theThem[so] ??= (await tai('bai')) ?? undefined
        this.q = null
        this.baiMo = { so, ds: (await tai('cau')) ?? [] }
        scrollTo(0, 0)
    },
    /** Câu trong kho ghép với lịch sử làm bài, thêm các câu lấy bằng nút Lấy bài mới. */
    get cauBai() {
        const { so, ds } = this.baiMo
        const cua = new Map(this.question.filter((x) => x.bai === so).map((x) => [x.id, x]))
        const trongKho = ds.map((x) => ({ ...x, ...cua.get(x.id) }))
        const co = new Set(ds.map((x) => x.id))
        return [...trongKho, ...[...cua.values()].filter((x) => x.cau && !co.has(x.id))]
    },
    lamBai() {
        const ds = c.chonCau(this.cauBai)
        this.q = { ds, i: 0, chon: null, dung: 0 }
    },
    get cauHoi() {
        return this.q?.ds[this.q.i]
    },
    async traLoi(j) {
        if (this.q.chon != null) return
        const x = this.cauHoi
        const dung = j === x.dung
        this.q.chon = j
        if (dung) this.q.dung++
        await this.ghi({ question: [{ ...x, lan: (x.lan ?? 0) + 1, lanDung: (x.lanDung ?? 0) + dung, cuoiDung: dung }] })
    },
    cauKe() {
        this.q.i++
        this.q.chon = null
    },
    async boCau() {
        await this.ghi({ question: [{ ...this.cauHoi, daBo: true }] })
        this.cauKe()
    },
    /** Không chỉ định bài thì chọn bài hay làm sai nhất. */
    async layBaiMoi(so) {
        so ??= Array.from({ length: 24 }, (_, i) => i + 1)
            .filter((x) => this.tiLe(x) != null)
            .sort((a, b) => this.tiLe(a) - this.tiLe(b))[0] ?? this.hn.buoi?.de ?? 1
        if (this.baiMo?.so !== so) await this.moBai(so)
        this.giuRaDe({ bai: so, ds: null })
    },
    giuRaDe(x) {
        this.raDe = x
        this.chuDe = this.loiDe = ''
        nho.giu('raDe', x)
    },
    chepRaDe() {
        const daCo = this.cauBai.map((x) => x.cau).slice(-40)
        this.chepPrompt(c.promptRaDe(this.the(this.raDe.bai).focus, daCo))
    },
    chepDuyet() {
        this.chepPrompt(c.promptDuyet(this.raDe.ds))
    },
    locDe() {
        const { tot, bo } = c.locDe(this.chuDe, this.raDe.bai, this.cauBai.map((x) => x.id))
        if (!tot.length) return (this.loiDe = 'Không có câu nào dùng được. Kiểm lại phần đã dán, hoặc bảo Gemini ra đề lại.')
        this.giuRaDe({ ...this.raDe, ds: tot, bo })
    },
    async soDe() {
        if (!Object.keys(c.docDuyet(this.chuDe)).length) return (this.loiDe = 'Chưa đọc được dòng nào dạng “1 B”.')
        const giu = c.soDapAn(Alpine.raw(this.raDe.ds), this.chuDe)
        await this.ghi({ question: giu.map((x) => ({ ...x, lan: 0, lanDung: 0 })) })
        this.bao(`Thêm ${giu.length} câu, bỏ ${this.raDe.ds.length - giu.length + this.raDe.bo} câu.`)
        this.giuRaDe(null)
    },

    // ---------- Linh tinh ----------
    hoi: null,
    hoiLai(ten, y, nut) {
        return new Promise((xong) => (this.hoi = { ten, y, nut, xong }))
    },
    traHoi(co) {
        this.hoi.xong(co)
        this.hoi = null
    },
    get dangGhi() {
        return this.phu === 'noi' && this.n.dang
    },
    thoat() {
        if (this.hoi) return this.traHoi(false)
        if (!this.phu || this.dangGhi) return
        if (this.phu === 'ranhTay') this.dungRanhTay()
        this.dong()
    },
    hoa: (s) => s && s[0].toUpperCase() + s.slice(1),
    thuVN: (d) => {
        const n = new Date(d + 'T00:00')
        const thu = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][n.getDay()]
        return `${thu}, ${n.getDate()}/${n.getMonth() + 1}`
    },
    mau: (id) => document.getElementById(id).innerHTML,
    ngayVN: (d) => d.split('-').reverse().slice(0, 2).map(Number).join('/'),
    dongHo: (g) => `${Math.floor(g / 60)}:${String(g % 60).padStart(2, '0')}`,
    chepLive(de) {
        this.chepPrompt(c.promptLive(this.de(de).en))
    },
    banSao: null,
    async chuanBiBanSao() {
        // Hai chạm: chạm đầu tạo file, chạm sau mới mở bảng Chia sẻ được ngay.
        this.banSao = Alpine.raw(await kho.taoBanSao())
    },
    async luuBanSao() {
        const kq = await kho.chiaSe(Alpine.raw(this.banSao))
        if (kq === 'huy') return
        nho.giu('banSao', Date.now())
        this.banSao = null
        this.bao(kq === 'taiVe' ? 'Đã tải bản sao về máy.' : 'Đã lưu bản sao.')
    },
    async moBanSao(ev) {
        const file = ev.target.files[0]
        ev.target.value = ''
        if (!file) return
        try {
            const so = await kho.moBanSao(file)
            Object.assign(this, await kho.docHet())
            this.bao(so ? `Đã thêm hoặc cập nhật ${so} mục.` : 'Trên máy đã có đủ, không có gì mới hơn.')
        } catch (e) {
            this.bao(e.message)
        }
    },
}))

Alpine.start()
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')
