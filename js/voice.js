// Đọc câu, nói để máy nghe, rảnh tay. Dùng giọng và bộ nhận dạng có sẵn trong trình duyệt.
const synth = window.speechSynthesis
const voiceFor = (lang) => {
    const voices = synth?.getVoices().filter((v) => v.lang.replace('_', '-').startsWith(lang)) ?? []
    return voices.find((v) => /google|natural|samantha/i.test(v.name)) ?? voices[0]
}
export const hasVietVoice = () => !!voiceFor('vi')
export const onVoicesReady = (callback) => synth?.addEventListener?.('voiceschanged', callback)
export const wait = (ms) => new Promise((r) => setTimeout(r, ms))

let turn = 0
export function silence() {
    turn++
    synth?.cancel()
}
const speakOne = (text, lang, rate) =>
    new Promise((done) => {
        if (!synth) return done()
        const u = new SpeechSynthesisUtterance(text)
        Object.assign(u, { lang, rate, voice: voiceFor(lang.slice(0, 2) === 'vi' ? 'vi' : 'en-US') ?? null })
        u.onend = u.onerror = done
        synth.speak(u)
    })

/** Đọc lần lượt từng câu, báo câu đang đọc để tô sáng. Gọi lần mới thì lần cũ tự dừng. */
export async function speak(sentences, { from = 0, onRead = () => {}, rate = 0.95 } = {}) {
    silence()
    const mine = turn
    for (let i = from; i < sentences.length && mine === turn; i++) {
        onRead(i)
        await speakOne(sentences[i], 'en-US', rate)
    }
    if (mine === turn) onRead(-1)
    return mine === turn
}

/** Rảnh tay: đọc tiếng Việt, chờ 4 giây, đọc tiếng Anh hai lần. */
export async function handsFree(items, from, onRead) {
    silence()
    const mine = turn
    const steps = [
        (c) => speakOne(c.vi, 'vi-VN', 1),
        () => wait(4000),
        (c) => (onRead(null, true), speakOne(c.en, 'en-US', 0.95)),
        () => wait(700),
        (c) => speakOne(c.en, 'en-US', 0.95),
        () => wait(1200),
    ]
    for (let i = from; i < items.length; i++) {
        onRead(i, false)
        for (const step of steps) {
            await step(items[i])
            if (mine !== turn) return false
        }
    }
    return true
}

const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
export const canListen = !!Recognition
/** Nghe một câu tiếng Anh. Không nghe ra gì thì báo lỗi. */
export const listen = () =>
    new Promise((ok, fail) => {
        silence()
        const recognizer = new Recognition()
        Object.assign(recognizer, { lang: 'en-US', interimResults: false, maxAlternatives: 1 })
        let text = ''
        let errorCode = ''
        recognizer.onresult = (e) => (text = [...e.results].map((r) => r[0].transcript).join(' '))
        recognizer.onerror = (e) => (errorCode = e.error)
        recognizer.onend = () =>
            text
                ? ok(text)
                : fail(new Error(errorCode === 'not-allowed' ? 'Micro đang bị chặn.' : 'Máy chưa nghe ra, thử nói lại.'))
        recognizer.start()
    })
