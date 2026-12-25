// Đọc câu, nói để máy nghe, rảnh tay. Dùng giọng và bộ nhận dạng có sẵn trong trình duyệt.
const loa = window.speechSynthesis
const giong = (lang) => {
    const ds = loa?.getVoices().filter((v) => v.lang.replace('_', '-').startsWith(lang)) ?? []
    return ds.find((v) => /google|natural|samantha/i.test(v.name)) ?? ds[0]
}
export const coGiongViet = () => !!giong('vi')
export const khiCoGiong = (viec) => loa?.addEventListener?.('voiceschanged', viec)
export const cho = (ms) => new Promise((r) => setTimeout(r, ms))

let luot = 0
export function im() {
    luot++
    loa?.cancel()
}
const docMot = (chu, lang, toc) =>
    new Promise((xong) => {
        if (!loa) return xong()
        const u = new SpeechSynthesisUtterance(chu)
        Object.assign(u, { lang, rate: toc, voice: giong(lang.slice(0, 2) === 'vi' ? 'vi' : 'en-US') ?? null })
        u.onend = u.onerror = xong
        loa.speak(u)
    })

/** Đọc lần lượt từng câu, báo câu đang đọc để tô sáng. Gọi lần mới thì lần cũ tự dừng. */
export async function doc(cau, { tu = 0, khiDoc = () => {}, toc = 0.95 } = {}) {
    im()
    const toi = luot
    for (let i = tu; i < cau.length && toi === luot; i++) {
        khiDoc(i)
        await docMot(cau[i], 'en-US', toc)
    }
    if (toi === luot) khiDoc(-1)
    return toi === luot
}

/** Rảnh tay: đọc tiếng Việt, chờ 4 giây, đọc tiếng Anh hai lần. */
export async function ranhTay(ds, tu, khiDoc) {
    im()
    const toi = luot
    const buoc = [
        (c) => docMot(c.vi, 'vi-VN', 1),
        () => cho(4000),
        (c) => (khiDoc(null, true), docMot(c.en, 'en-US', 0.95)),
        () => cho(700),
        (c) => docMot(c.en, 'en-US', 0.95),
        () => cho(1200),
    ]
    for (let i = tu; i < ds.length; i++) {
        khiDoc(i, false)
        for (const b of buoc) {
            await b(ds[i])
            if (toi !== luot) return false
        }
    }
    return true
}

const May = window.SpeechRecognition ?? window.webkitSpeechRecognition
export const coMayNghe = !!May
/** Nghe một câu tiếng Anh. Không nghe ra gì thì báo lỗi. */
export const ngheNoi = () =>
    new Promise((ok, loi) => {
        im()
        const m = new May()
        Object.assign(m, { lang: 'en-US', interimResults: false, maxAlternatives: 1 })
        let chu = ''
        let ma = ''
        m.onresult = (e) => (chu = [...e.results].map((r) => r[0].transcript).join(' '))
        m.onerror = (e) => (ma = e.error)
        m.onend = () =>
            chu
                ? ok(chu)
                : loi(new Error(ma === 'not-allowed' ? 'Micro đang bị chặn.' : 'Máy chưa nghe ra, thử nói lại.'))
        m.start()
    })
