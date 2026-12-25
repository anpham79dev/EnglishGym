import Alpine from './vendor/alpine.js'
import * as core from './core.js'
import * as store from './store.js'
import * as voice from './voice.js'
import { recordAudio, audioFile } from './recorder.js'
import { CARDS, CORE_RULES, WORD_TYPES, LESSON_GROUPS, EXTRA_LESSON_NAMES, SPARE_TOPICS } from './grammar.js'

const schedule = await (await fetch('content/schedule.json')).json()
const STEP_KEYS = {
    1: ['review', 'card', 'speak', 'send', 'speakAgain'],
    2: ['review', 'listen', 'read', 'grammar', 'speak'],
    3: ['listen', 'reviewTopic', 'speak', 'send'],
}
const local = {
    get: (k) => JSON.parse(localStorage.getItem('eg:' + k) ?? 'null'),
    set: (k, x) => localStorage.setItem('eg:' + k, JSON.stringify(x)),
}
const copyText = (text) =>
    navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false)

const TONE_COLORS = ['#d8371f', '#ffc629', '#1d4ed8', '#ff9cc0', '#06754a']
const emptyBars = () => Array.from({ length: 60 }, () => ({ height: 6, stuck: false }))

// Những thứ không cần Alpine theo dõi
let stopRecorder = null
let shareFile = null
let wakeLock = null

Alpine.data('app', () => ({
    // ---------- Dữ liệu ----------
    topics: [], takes: [], sentences: [], questions: [],
    screen: 'home', today: core.localToday(), ready: false, toast: '', choice: null,
    overlay: null, // overlay: speak, review, send, step, finished, calendar, handsFree, topic
    stepsDone: {}, inSession: false, stepKey: null, // stepKey: bước đang mở trong buổi học
    CORE_RULES, WORD_TYPES, LESSON_GROUPS, SPARE_TOPICS, canListen: voice.canListen, hasVietVoice: voice.hasVietVoice(),

    SCREENS: [['home', 'Hôm nay', 'house'], ['topics', '15 đề', 'target'], ['grammar', 'Ngữ pháp', 'book-open'], ['sentences', 'Câu đã lưu', 'library']],
    CALENDAR_LEGEND: { done: 'Đã học', upcoming: 'Sắp tới', rest: 'Nghỉ', missed: 'Lỡ' },

    async init() {
        this.$watch('overlay', (p) => document.documentElement.classList.toggle('no-scroll', !!p))
        Object.assign(this, await store.readAll())
        const choice = local.get('choice')
        if (choice?.date === this.today) this.choice = choice.what
        this.quizDraft = local.get('quizDraft')
        this.stepsDone = local.get('stepsDone') ?? {}
        this.draft = (await store.getAudio('draft')) ?? null
        this.ready = true
        voice.onVoicesReady(() => (this.hasVietVoice = voice.hasVietVoice()))
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) return this.pauseHandsFree()
            if (!this.overlay) this.today = core.localToday()
        })
    },
    notify(message) {
        this.toast = message
        clearTimeout(this._toastTimer)
        this._toastTimer = setTimeout(() => (this.toast = ''), 5000)
    },
    async save(byStore) {
        try {
            await store.save(byStore)
        } catch (e) {
            this.notify('Không lưu được: ' + e.message)
            throw e
        }
        for (const [k, items] of Object.entries(byStore)) {
            const fresh = new Map(items.map((m) => [m.id, m]))
            this[k] = [...this[k].filter((m) => !fresh.has(m.id)), ...items]
        }
    },
    goTo(screen) {
        voice.silence()
        this.screen = screen
        this.openedLesson = null
        scrollTo(0, 0)
    },
    close() {
        voice.silence()
        if (this.overlay === 'review' && this.review.step && !this.reviewCard) this.markStepDone(this.review.step)
        this.overlay = null
        this.inSession = false
        this.readingIndex = -1
        this.today = core.localToday()
    },

    // ---------- Hôm nay ----------
    get spokenTakes() {
        return this.takes.filter((t) => !t.discarded).sort((a, b) => a.createdAt - b.createdAt)
    },
    get plan() {
        return core.todayPlan(schedule, this.spokenTakes, this.today, this.choice)
    },
    get steps() {
        if (!this.plan.session) return []
        const { topicId, day } = this.plan.session
        const talk = core.targetSeconds(topicId, day) / 60
        const info = {
            review: ['Ôn câu cũ', 'Nhìn tiếng Việt, tự nói tiếng Anh, rồi lật xem đáp án.'],
            card: ['Xem ngữ pháp', 'Đọc một lượt để lát nữa dùng khi nói.'],
            speak: [`Nói ${talk} phút`, { 1: 'Quên từ nào thì nói từ đó bằng tiếng Việt, đừng dừng lại.', 2: 'Nói lại đề này, không nhìn bài. Quên từ thì bấm nút Bí.', 3: 'Nói hết giờ, không nhìn bài. Cố bí ít hơn ngày đầu.' }[day]],
            send: ['Nhờ Gemini sửa', 'Gửi bản ghi cho Gemini rồi dán câu trả lời về đây.'],
            speakAgain: ['Nói lại', 'Nói lại đề này bằng các câu vừa sửa. Chỉ để luyện, không lưu.'],
            listen: ['Nghe bài mẫu', day === 2 ? 'Nghe trước khi xem chữ, rồi trả lời 2 câu hỏi.' : 'Nghe và nói theo từng câu.'],
            read: ['Đọc bài mẫu', 'Đọc to cả bài. Bấm vào câu nào thì nghe câu đó.'],
            grammar: ['Luyện 4 câu ngữ pháp', 'Nhìn tiếng Việt, tự nói tiếng Anh, rồi lật xem đáp án.'],
            reviewTopic: ['Ôn câu của đề', 'Xem lại các câu đã sửa trước khi nói lần cuối.'],
        }
        return schedule.steps[day].map((name, i) => {
            const key = STEP_KEYS[day][i]
            return { key, name: info[key][0], hint: info[key][1], minutes: key === 'speak' ? talk : Number(name.match(/(\d+) phút$/)[1]) }
        })
    },
    get todayTake() {
        const { topicId, day } = this.plan.session ?? {}
        return this.spokenTakes.filter((t) => t.date === this.today && t.topicId === topicId && t.kind === day).at(-1)
    },
    isStepDone(step) {
        if (this.stepsDone.key === this.stepsKey && this.stepsDone.keys.includes(step)) return true
        if (step === 'review') return !this.dueToday.length
        if (step === 'speak') return !!this.todayTake
        if (step === 'send') return this.todayTake?.stuckCount != null
        if (step === 'listen') return this.plan.session?.day === 2 && this.topicOf(this.plan.session.topicId).listenAnswers?.length === 2
        return false
    },
    // Bước nào đã xong chỉ cần nhớ trong ngày, nên để ở localStorage, không vào bản sao.
    get stepsKey() {
        return [this.today, this.plan.session?.topicId, this.plan.session?.day].join(' ')
    },
    /** Bước nên làm tiếp, null là đã xong cả buổi. */
    get nextStep() {
        return this.steps[core.nextStepIndex(this.steps.map((b) => this.isStepDone(b.key)))] ?? null
    },
    markStepDone(step) {
        const keys = this.stepsDone.key === this.stepsKey ? this.stepsDone.keys : []
        this.stepsDone = { key: this.stepsKey, keys: [...new Set([...keys, step])] }
        local.set('stepsDone', this.stepsDone)
    },

    // Buổi học: mỗi bước là một lớp phủ, xong bước này thì tự mở bước sau.
    get minutesLeft() {
        return this.steps.reduce((s, b) => s + (this.isStepDone(b.key) ? 0 : b.minutes), 0)
    },
    get currentStep() {
        return this.steps.find((b) => b.key === this.stepKey)
    },
    get stepNumber() {
        return this.steps.findIndex((b) => b.key === this.stepKey) + 1
    },
    get canSkip() {
        return this.stepKey !== 'speak' && !this.isRecording && !this.isStepDone(this.stepKey)
    },
    startSession(step = this.nextStep?.key) {
        this.inSession = true
        this.runStep(step)
    },
    runStep(step) {
        const { topicId, day } = this.plan.session
        const sentences = this.sentencesOf(topicId)
        if (step === 'send' && !this.todayTake) step = 'speak'
        voice.silence()
        this.stepKey = step
        this.readingIndex = -1
        this.showText = false
        if (step === 'review' && this.dueToday.length) this.openReview(this.dueToday, true, step)
        else if (step === 'speak' && !this.todayTake) this.openSpeak(topicId, day)
        else if (step === 'send' && this.todayTake.stuckCount == null) this.openSend(this.todayTake)
        else if (step === 'speakAgain') this.openSpeak(topicId, day, false)
        else if (step === 'grammar') this.openGrammarDrill(topicId, step)
        else if (step === 'reviewTopic' && sentences.length) this.openReview(sentences, false, step)
        else this.overlay = 'step'
        this.$nextTick(() => document.querySelector('.overlay')?.scrollTo(0, 0))
    },
    finishStep(step = this.stepKey) {
        this.markStepDone(step)
        this.goToNextStep()
    },
    goToNextStep() {
        voice.silence()
        if (this.nextStep) return this.runStep(this.nextStep.key)
        this.overlay = 'finished'
    },
    /** Buổi sẽ học lần sau, để màn hình cuối buổi nói trước. */
    get upcomingSession() {
        return core.remainingSessions(schedule, this.spokenTakes)[0] ?? null
    },
    /** Lần nói ngày 1 hoặc 3 gần nhất chưa dán kết quả, không tính buổi đang mở. */
    get awaitingFeedback() {
        return this.spokenTakes.filter((t) => [1, 3].includes(t.kind) && t.stuckCount == null && t.date < this.today).at(-1)
    },
    get recheck() {
        const done = this.spokenTakes.filter((t) => t.date === this.today && t.kind === 'recheck').at(-1)
        if (this.plan.kind === 'gate' || this.plan.kind === 'notStarted') return null
        if (done) return { topicId: done.topicId, done }
        if (this.plan.session?.day !== 2 && core.remainingSessions(schedule, this.spokenTakes).length) return null
        const passedDates = {}
        for (let i = 1; i <= 15; i++) if (this.progressOf(i).passedOn) passedDates[i] = this.progressOf(i).passedOn
        const topicId = core.topicToRecheck(this.spokenTakes, passedDates, this.today)
        return topicId ? { topicId } : null
    },
    get streak() {
        return core.weekStreak(this.spokenTakes, this.today, schedule)
    },
    get week() {
        const monday = core.mondayOf(this.today)
        return ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((weekday, i) => {
            const date = core.addDays(monday, i)
            return { weekday, date, spoken: this.spokenTakes.some((t) => t.date === date) }
        })
    },
    targetSeconds: core.targetSeconds,
    get gate() {
        return core.gateStats(schedule, this.spokenTakes, this.sentences.filter((s) => s.kind === 'grammar'), this.today)
    },
    get gate3Topics() {
        return core.pickTopics(this.today).map((topicId) => ({ topicId, take: this.gate.spoken.find((t) => t.topicId === topicId) }))
    },
    get isGate2() {
        return this.today < '2027-02-01'
    },
    get justPassed() {
        return this.allTopics.find((d) => d.passedOn === this.today)
    },
    get backupDue() {
        const since = local.get('lastBackup') ?? this.spokenTakes[0]?.createdAt
        return this.screen && since && Date.now() - since > 6.5 * 864e5
    },
    get hasSessionsLeft() {
        return core.remainingSessions(schedule, this.spokenTakes).length > 0
    },
    studyNow(what = true) {
        this.choice = what
        local.set('choice', { date: this.today, what })
        if (this.plan.kind === 'session') this.startSession()
    },
    calendarDays: [],
    openCalendar() {
        this.calendarDays = core.buildCalendar(schedule, this.spokenTakes, this.today)
        this.overlay = 'calendar'
    },

    // ---------- Áp phích ----------
    /** Màu xếp lệch hàng để hai tấm cạnh nhau không trùng, cả khi xếp 2 cột lẫn 5 cột. */
    topicTone: (id) => 'tone' + [0, 1, 2, 3, 4, 2, 3, 4, 0, 1, 4, 0, 1, 2, 3][id - 1],
    lessonTone: (id) => 'tone' + LESSON_GROUPS.findIndex(([, items]) => items.includes(id)),
    get todayTone() {
        return this.plan.session && this.plan.kind === 'session' ? this.topicTone(this.plan.session.topicId) : { gate: 'tone2', notStarted: 'tone0', finished: 'tone4' }[this.plan.kind] ?? 'tone3'
    },
    get todayArt() {
        return this.plan.session && this.plan.kind === 'session' ? this.plan.session.topicId : { gate: 'gate', notStarted: 1, finished: 5 }[this.plan.kind] ?? 'rest'
    },
    get reviewTopicId() {
        return this.reviewCard?.topicId ?? this.plan.session?.topicId ?? 1
    },
    get overlayTone() {
        if (this.overlay === 'step' || this.overlay === 'send') return this.inSession ? this.todayTone : ''
        const pick = {
            speak: () => this.recording.topicId, review: () => (this.reviewCard ? this.reviewTopicId : 5), finished: () => this.plan.session.topicId,
            handsFree: () => this.handsFree.items[this.handsFree.i].topicId, topic: () => this.openTopicId,
        }[this.overlay]
        return pick ? 'poster ' + this.topicTone(pick()) : ''
    },
    /** Thanh trạng thái của điện thoại lấy đúng màu đang phủ mép trên màn hình. */
    tintStatusBar() {
        const tone = (this.overlayTone.startsWith('poster ') && this.overlayTone.slice(7)) || (!this.overlay && this.ready && (this.screen === 'home' ? this.todayTone : this.openedLesson ? this.lessonTone(this.openedLesson.id) : ''))
        const base = ['#ffffff', '#10143a']
        document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => (m.content = tone ? TONE_COLORS[tone.at(-1)] : base[i]))
    },

    // ---------- Đề ----------
    topicOf(id) {
        const t = this.topics.find((x) => x.id === id)
        return { id, name: schedule.topicNames[id], en: CARDS[id - 1].en, ...t }
    },
    progressOf(id) {
        return core.topicProgress(this.spokenTakes, id)
    },
    get allTopics() {
        return Array.from({ length: 15 }, (_, i) => ({ ...this.topicOf(i + 1), ...this.progressOf(i + 1) }))
    },
    openTopicId: null,
    openTopic(id) {
        this.openTopicId = id
        this.overlay = 'topic'
    },
    get passedCount() {
        return this.allTopics.filter((d) => d.status === 'passed').length
    },
    /** Các lần nói của một đề, để thấy số chỗ bí giảm dần. */
    historyOf(topicId) {
        return this.spokenTakes.filter((t) => t.topicId === topicId).map((t) => ({
            id: t.id, label: t.kind === 'recheck' ? 'Kiểm lại' : 'Ngày ' + t.kind, date: this.shortDate(t.date), length: this.clock(t.seconds),
            stuck: t.stuckCount == null ? 'chưa sửa' : `bí ${t.stuckCount} chỗ`,
        }))
    },
    STATUS_LABELS: { new: 'Chưa luyện', practicing: 'Đang luyện', passed: 'Đạt', retry: 'Cần quay lại' },
    async swapTopic(id, name) {
        const fresh = SPARE_TOPICS.find((d) => d[0] === name)
        await this.save({ topics: [{ ...this.topicOf(id), name: name || schedule.topicNames[id], en: fresh?.[1] ?? CARDS[id - 1].en }] })
    },
    async playTake(topicId, fromFirst) {
        const takes = this.spokenTakes.filter((t) => t.topicId === topicId)
        for (const t of fromFirst ? takes : takes.reverse()) {
            const audio = await store.getAudio(t.id)
            if (!audio) continue
            voice.silence()
            this._player?.pause()
            this._player = new Audio(URL.createObjectURL(audio.blob))
            return this._player.play()
        }
        this.notify('Máy này không có bản ghi của đề này.')
    },

    // ---------- Nói và ghi âm ----------
    recording: null, draft: null,
    openSpeak(topicId, kind, persist = true) {
        this.recording = { topicId, kind, persist, maxSeconds: core.targetSeconds(topicId, kind), seconds: 0, stuckCount: 0, stuckAt: [], active: false, error: '', bars: emptyBars() }
        this.overlay = 'speak'
        voice.silence()
    },
    async startRecording() {
        const n = this.recording
        n.error = ''
        Object.assign(n, { stuckCount: 0, stuckAt: [], seconds: 0, bars: emptyBars() })
        navigator.storage?.persist?.()
        const { topicId, kind } = n
        try {
            stopRecorder = await recordAudio({
                maxSeconds: n.maxSeconds,
                onTick: (elapsed, loudness) => {
                    const bar = this.recording.bars[Math.min(59, Math.floor((elapsed / n.maxSeconds) * 60))]
                    this.recording.seconds = Math.floor(elapsed)
                    bar.height = Math.max(bar.height, 12 + loudness * 88)
                },
                onAutosave: (blob, seconds) => n.persist && store.saveAudio('draft', { blob, seconds, topicId, kind, stuckCount: this.recording.stuckCount, stuckAt: [...this.recording.stuckAt], date: this.today }).catch(() => {}),
                onDone: (blob, seconds) => this.onRecorded(blob, seconds),
            })
            this.recording.active = true
        } catch (e) {
            this.recording.error = e.message
        }
    },
    stopRecording: () => stopRecorder?.(),
    markStuck() {
        const n = this.recording
        n.stuckCount++
        n.stuckAt.push(n.seconds)
        n.bars[Math.min(59, Math.floor((n.seconds / n.maxSeconds) * 60))].stuck = true
    },
    async onRecorded(blob, seconds) {
        const { topicId, kind, persist, stuckCount, stuckAt } = this.recording
        this.recording.active = false
        if (persist && seconds < 5) return (this.recording.error = 'Mới nói chưa tới 5 giây nên không lưu. Thử lại nhé.')
        const t = persist && (await this.saveTake({ blob, seconds, topicId, kind, stuckCount, stuckAt: [...stuckAt], date: this.today }))
        if (!persist) return this.finishStep('speakAgain')
        if (this.inSession) return this.goToNextStep()
        this.overlay = null
        if (t.stuckCount == null) this.openSend(t)
    },
    async saveTake({ blob, seconds, topicId, kind, stuckCount, stuckAt, date }) {
        const selfCounted = kind === 2 || kind === 'recheck'
        const listenScore = kind === 2 && this.topicOf(topicId).listenAnswers ? this.topicOf(topicId).listenAnswers.filter(Boolean).length : null
        const t = {
            id: crypto.randomUUID(), topicId, kind, date, createdAt: Date.now(),
            seconds: Math.round(seconds), stuckCount: selfCounted ? stuckCount : null, listenScore, ...(selfCounted && stuckAt && { stuckAt }),
        }
        // Giữ ghi âm trước, để lỡ lỗi giữa chừng thì vẫn còn bản nháp.
        await store.saveAudio(t.id, { blob, seconds })
        await this.save({ takes: [t] })
        await store.deleteAudio('draft')
        this.draft = null
        // Mỗi đề chỉ giữ bản đầu và bản cuối.
        for (const old of this.spokenTakes.filter((x) => x.topicId === topicId).slice(1, -1)) await store.deleteAudio(old.id)
        if (kind === 2) await this.addSentences(topicId)
        if (kind === 'recheck') this.celebrateIfPassed(topicId)
        return t
    },
    async resolveDraft(keep) {
        if (keep) await this.saveTake(this.draft)
        else await store.deleteAudio('draft')
        this.draft = null
    },
    async discardTake(t) {
        if (!(await this.ask('Bỏ lần nói này?', 'Bản ghi bị xoá và buổi học tính là chưa nói.', 'Bỏ lần nói'))) return
        await this.save({ takes: [{ ...t, discarded: true }] })
        await store.deleteAudio(t.id)
        if (this.inSession) this.runStep('speak')
    },

    // ---------- Gemini ----------
    feedback: null,
    async openSend(t) {
        this.feedback = { take: t, text: '', error: '', typing: false, ideas: '', hasFile: false, canShare: false, phase: 1, saved: null }
        this.overlay = 'send'
        // Chuẩn bị file từ trước: trình duyệt chỉ cho chia sẻ ngay lúc bấm.
        const audio = await store.getAudio(t.id)
        shareFile = audio && audioFile(audio.blob, `topic-${t.topicId}-day-${t.kind}`)
        this.feedback.hasFile = !!shareFile
        // Bảng chia sẻ của máy tính không có Gemini, nên chỉ dùng trên điện thoại.
        this.feedback.canShare = !!shareFile && matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [shareFile] })
    },
    feedbackPrompt(typed) {
        const { topicId, kind } = this.feedback.take
        return core.promptFeedback(CARDS[topicId - 1].focus, kind === 1, typed)
    },
    async sendToGemini() {
        // Không await trước share(), nếu không trình duyệt coi như không còn trong lần bấm.
        const copied = copyText(this.feedbackPrompt())
        const outcome = this.feedback.canShare ? await store.share(shareFile) : store.download(shareFile)
        if (outcome === 'cancelled') return
        this.feedback.phase = 2
        this.notify((await copied) ? 'Đã chép lời nhắn. Dán vào Gemini rồi gửi.' : 'Chưa chép được lời nhắn. Bấm Chép lại lời nhắn.')
    },
    async copyPrompt(text) {
        this.notify((await copyText(text)) ? 'Đã chép lời nhắn.' : 'Trình duyệt không cho chép.')
    },
    copyTypedPrompt() {
        const ideas = this.feedback.ideas.split('\n').map((s) => s.trim()).filter(Boolean)
        if (!ideas.length) return this.notify('Gõ ít nhất một chỗ bí.')
        this.copyPrompt(this.feedbackPrompt({ topic: this.topicOf(this.feedback.take.topicId).en, ideas }))
    },
    async pasteFeedback() {
        const text = await navigator.clipboard?.readText?.().catch(() => '')
        if (text) this.feedback.text = text
        if (!this.feedback.text.trim()) return (this.feedback.error = 'Chưa có gì để đọc. Dán câu trả lời vào ô bên dưới rồi bấm Lưu.')
        await this.saveFeedback()
    },
    async saveFeedback() {
        const t = this.feedback.take
        const parsed = core.parseFeedback(this.feedback.text, t.kind === 1)
        if (parsed.missing.length) {
            this.feedback.error = `Chưa đọc được phần ${parsed.missing.join(', ')}. Sửa trong ô bên dưới hoặc chép lại từ Gemini. Chưa lưu gì.`
            return
        }
        const fresh = { ...t, stuckCount: parsed.stuckCount, transcript: parsed.transcript, mistakes: parsed.mistakes.slice(0, 2), sentences: parsed.sentences }
        const byStore = { takes: [fresh] }
        if (t.kind === 1) byStore.topics = [{ ...this.topicOf(t.topicId), passage: parsed.passage, questions: parsed.questions, words: parsed.words.slice(0, 4), stuckSentences: parsed.sentences.slice(0, 4), listenAnswers: null }]
        await this.save(byStore)
        if (t.kind === 1) await this.addSentences(t.topicId, true)
        // Cho xem câu sửa ngay, rồi mới sang bước sau.
        this.feedback.saved = fresh
        this.overlay = 'step'
        if (!this.inSession) this.stepKey = 'send'
        this.celebrateIfPassed(t.topicId)
    },
    confetti: false,
    celebrateIfPassed(topicId) {
        if (this.progressOf(topicId).passedOn !== this.today) return
        this.confetti = true
        setTimeout(() => (this.confetti = false), 3500)
    },

    // ---------- Câu ----------
    query: '', editing: null,
    /** Chỗ bí vào khi dán kết quả ngày 1, ngữ pháp và từ mới vào khi xong ngày 2. */
    async addSentences(topicId, replace = false) {
        const t = this.topicOf(topicId)
        const items = (t.stuckSentences ?? []).map((x, i) => ({ ...x, id: `${topicId}-gap-${i}`, kind: 'stuck' }))
        if (this.spokenTakes.some((x) => x.topicId === topicId && x.kind === 2)) {
            CARDS[topicId - 1].examples.forEach(([vi, en], i) => items.push({ id: `${topicId}-grammar-${i}`, kind: 'grammar', vi, en }))
            t.words?.forEach((x, i) => items.push({ ...x, id: `${topicId}-word-${i}`, kind: 'word' }))
        }
        const fresh = items.filter((x) => {
            const old = this.sentences.find((s) => s.id === x.id)
            return !old || (replace && !old.reviewCount)
        })
        await this.save({ sentences: fresh.map((x) => core.newSentence({ ...x, topicId }, core.localToday())) })
    },
    SENTENCE_KINDS: { stuck: 'Chỗ bí', grammar: 'Ngữ pháp', word: 'Từ mới' },
    get dueToday() {
        return core.dueSentences(this.sentences, this.today)
    },
    get foundSentences() {
        const q = this.query.toLowerCase().trim()
        return this.sentences
            .filter((s) => !q || (s.vi + ' ' + s.en).toLowerCase().includes(q))
            .sort((a, b) => a.hidden - b.hidden || b.topicId - a.topicId || (a.id < b.id ? -1 : 1))
    },
    sentencesOf(topicId) {
        return this.sentences.filter((s) => s.topicId === topicId && !s.hidden)
    },
    dueLabel(s) {
        if (s.hidden) return 'Đang ẩn'
        return s.dueDate ? `Ôn ngày ${this.shortDate(s.dueDate)}` : 'Đã thuộc'
    },
    updateSentence(s, o) {
        this.editing = null
        return this.save({ sentences: [{ ...Alpine.raw(s), ...o }] })
    },
    wordsOf: (en) => en.split(/\s+/).map((word) => ({ word, lookup: word.replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') })),
    youglish: (word) => `https://youglish.com/pronounce/${encodeURIComponent(word)}/english/us`,
    speakSentence: (en) => voice.speak([en]),

    // Lật thẻ. graded = false là chỉ luyện, không đổi lịch ôn.
    review: null,
    openReview(sentences, graded, step) {
        this.review = { step, cards: sentences.map((s) => ({ ...s })), i: 0, flipped: false, graded, heard: null, listening: false, error: '' }
        this.overlay = 'review'
    },
    openGrammarDrill(id, step) {
        this.openReview(this.cardOf(id).examples.map(([vi, en]) => ({ vi, en, topicId: Math.min(id, 15) })), false, step)
    },
    get savedTake() {
        return this.inSession ? this.todayTake : this.feedback?.saved
    },
    get reviewCard() {
        return this.review?.cards[this.review.i]
    },
    async gradeCard(correct) {
        const s = this.sentences.find((x) => x.id === this.reviewCard.id)
        if (this.review.graded) await this.save({ sentences: [core.gradeSentence(Alpine.raw(s), correct, this.today)] })
        voice.silence()
        Object.assign(this.review, { i: this.review.i + 1, flipped: false, heard: null, error: '' })
    },
    async trySpeaking() {
        const review = this.review
        review.listening = true
        review.error = ''
        try {
            review.heard = core.compareWords(this.reviewCard.en, await voice.listen())
            review.flipped = true
        } catch (e) {
            review.error = e.message
        }
        review.listening = false
    },

    // ---------- Rảnh tay ----------
    handsFree: null,
    get handsFreeSentences() {
        const due = this.dueToday
        const more = this.plan.session ? this.sentencesOf(this.plan.session.topicId).filter((s) => !due.includes(s)) : []
        return [...due, ...more]
    },
    async startHandsFree(from = 0) {
        if (!from) this.handsFree = { items: this.handsFreeSentences.map((s) => ({ vi: s.vi, en: s.en, topicId: s.topicId })), i: 0, revealed: false, playing: true }
        this.overlay = 'handsFree'
        this.handsFree.playing = true
        wakeLock = await navigator.wakeLock?.request('screen').catch(() => null)
        const finished = await voice.handsFree(this.handsFree.items, from, (i, revealed) => {
            if (i != null) this.handsFree.i = i
            this.handsFree.revealed = revealed
        })
        if (finished) this.pauseHandsFree()
    },
    pauseHandsFree() {
        if (!this.handsFree?.playing) return
        this.handsFree.playing = false
        voice.silence()
        wakeLock?.release()
    },

    // ---------- Nghe đọc ----------
    readingIndex: -1, showText: false,
    passageOf(topicId) {
        return core.splitSentences(this.topicOf(topicId).passage ?? '')
    },
    playPassage(topicId, from = 0) {
        return voice.speak(this.passageOf(topicId), { from, onRead: (i) => (this.readingIndex = i) })
    },
    silence: voice.silence,
    async gradeListening(topicId, i, correct) {
        const answers = [...(this.topicOf(topicId).listenAnswers ?? [])]
        answers[i] = correct
        const byStore = { topics: [{ ...this.topicOf(topicId), listenAnswers: answers }] }
        const t = this.todayTake
        if (t?.kind === 2) byStore.takes = [{ ...t, listenScore: answers.filter(Boolean).length }]
        await this.save(byStore)
    },

    // ---------- Kho ngữ pháp ----------
    openedLesson: null, extraCards: {}, quiz: null, quizDraft: null, quizPaste: '', quizError: '',
    cardOf(id) {
        return CARDS[id - 1] ?? this.extraCards[id] ?? { id, name: EXTRA_LESSON_NAMES[id], examples: [], link: [] }
    },
    get quizLocked() {
        return this.plan.kind === 'session' && !this.plan.done
    },
    accuracy(id) {
        const questions = this.questions.filter((x) => x.lesson === id && x.attempts && !x.discarded)
        const attempts = questions.reduce((s, x) => s + x.attempts, 0)
        return attempts ? Math.round((questions.reduce((s, x) => s + x.correctCount, 0) / attempts) * 100) : null
    },
    async openLesson(id) {
        const load = (folder) =>
            fetch(`content/${folder}/${String(id).padStart(2, '0')}.json`).then((r) => (r.ok ? r.json() : null), () => null)
        if (id > 15) this.extraCards[id] ??= (await load('lessons')) ?? undefined
        this.quiz = null
        this.openedLesson = { id, questions: (await load('questions')) ?? [] }
        scrollTo(0, 0)
    },
    /** Câu trong kho ghép với lịch sử làm bài, thêm các câu lấy bằng nút Lấy bài mới. */
    get lessonQuestions() {
        const { id, questions } = this.openedLesson
        const history = new Map(this.questions.filter((x) => x.lesson === id).map((x) => [x.id, x]))
        const bundled = questions.map((x) => ({ ...x, ...history.get(x.id) }))
        const known = new Set(questions.map((x) => x.id))
        return [...bundled, ...[...history.values()].filter((x) => x.text && !known.has(x.id))]
    },
    startQuiz() {
        const questions = core.pickQuestions(this.lessonQuestions)
        this.quiz = { questions, i: 0, picked: null, correct: 0 }
    },
    get currentQuestion() {
        return this.quiz?.questions[this.quiz.i]
    },
    async answerQuestion(j) {
        if (this.quiz.picked != null) return
        const x = this.currentQuestion
        const correct = j === x.answer
        this.quiz.picked = j
        if (correct) this.quiz.correct++
        await this.save({ questions: [{ ...x, attempts: (x.attempts ?? 0) + 1, correctCount: (x.correctCount ?? 0) + correct, lastCorrect: correct }] })
    },
    nextQuestion() {
        this.quiz.i++
        this.quiz.picked = null
    },
    async discardQuestion() {
        await this.save({ questions: [{ ...this.currentQuestion, discarded: true }] })
        this.nextQuestion()
    },
    /** Không chỉ định bài thì chọn bài hay làm sai nhất. */
    async getNewQuestions(id) {
        id ??= Array.from({ length: 24 }, (_, i) => i + 1)
            .filter((x) => this.accuracy(x) != null)
            .sort((a, b) => this.accuracy(a) - this.accuracy(b))[0] ?? this.plan.session?.topicId ?? 1
        if (this.openedLesson?.id !== id) await this.openLesson(id)
        this.setQuizDraft({ lesson: id, questions: null })
    },
    setQuizDraft(x) {
        this.quizDraft = x
        this.quizPaste = this.quizError = ''
        local.set('quizDraft', x)
    },
    copyMakeQuiz() {
        const existing = this.lessonQuestions.map((x) => x.text).slice(-40)
        this.copyPrompt(core.promptMakeQuiz(this.cardOf(this.quizDraft.lesson).focus, existing))
    },
    copySolveQuiz() {
        this.copyPrompt(core.promptSolveQuiz(this.quizDraft.questions))
    },
    filterQuiz() {
        const { good, skipped } = core.parseQuiz(this.quizPaste, this.quizDraft.lesson, this.lessonQuestions.map((x) => x.id))
        if (!good.length) return (this.quizError = 'Không có câu nào dùng được. Kiểm lại phần đã dán, hoặc bảo Gemini ra đề lại.')
        this.setQuizDraft({ ...this.quizDraft, questions: good, skipped })
    },
    async compareQuiz() {
        if (!Object.keys(core.parseAnswers(this.quizPaste)).length) return (this.quizError = 'Chưa đọc được dòng nào dạng “1 B”.')
        const kept = core.keepMatching(Alpine.raw(this.quizDraft.questions), this.quizPaste)
        await this.save({ questions: kept.map((x) => ({ ...x, attempts: 0, correctCount: 0 })) })
        this.notify(`Thêm ${kept.length} câu, bỏ ${this.quizDraft.questions.length - kept.length + this.quizDraft.skipped} câu.`)
        this.setQuizDraft(null)
    },

    // ---------- Linh tinh ----------
    dialog: null,
    ask(title, message, action) {
        return new Promise((resolve) => (this.dialog = { title, message, action, resolve }))
    },
    resolveDialog(accepted) {
        this.dialog.resolve(accepted)
        this.dialog = null
    },
    get isRecording() {
        return this.overlay === 'speak' && this.recording.active
    },
    dismiss() {
        if (this.dialog) return this.resolveDialog(false)
        if (!this.overlay || this.isRecording) return
        if (this.overlay === 'handsFree') this.pauseHandsFree()
        this.close()
    },
    capitalize: (s) => s && s[0].toUpperCase() + s.slice(1),
    longDate: (d) => {
        const n = new Date(d + 'T00:00')
        const weekday = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][n.getDay()]
        return `${weekday}, ${n.getDate()}/${n.getMonth() + 1}`
    },
    template: (id) => document.getElementById(id).innerHTML,
    shortDate: (d) => d.split('-').reverse().slice(0, 2).map(Number).join('/'),
    clock: (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
    copyLivePrompt(topicId) {
        this.copyPrompt(core.promptLive(this.topicOf(topicId).en))
    },
    backupFile: null,
    async prepareBackup() {
        // Hai chạm: chạm đầu tạo file, chạm sau mới mở bảng Chia sẻ được ngay.
        this.backupFile = Alpine.raw(await store.createBackup())
    },
    async saveBackup() {
        const outcome = await store.share(Alpine.raw(this.backupFile))
        if (outcome === 'cancelled') return
        local.set('lastBackup', Date.now())
        this.backupFile = null
        this.notify(outcome === 'downloaded' ? 'Đã tải bản sao về máy.' : 'Đã lưu bản sao.')
    },
    async openBackup(ev) {
        const file = ev.target.files[0]
        ev.target.value = ''
        if (!file) return
        try {
            const count = await store.openBackup(file)
            Object.assign(this, await store.readAll())
            this.notify(count ? `Đã thêm hoặc cập nhật ${count} mục.` : 'Trên máy đã có đủ, không có gì mới hơn.')
        } catch (e) {
            this.notify(e.message)
        }
    },
}))

Alpine.start()
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')
