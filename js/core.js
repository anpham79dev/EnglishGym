// Toàn bộ logic thuần của web, không đụng DOM hay IndexedDB. Test: node --test core.test.js

// ---------- Ngày ----------
export const localToday = () => new Date().toLocaleDateString('sv')
export function addDays(date, n) {
    const d = new Date(date + 'T00:00Z')
    d.setUTCDate(d.getUTCDate() + n)
    return d.toISOString().slice(0, 10)
}
export const mondayOf = (date) => addDays(date, -((new Date(date + 'T00:00Z').getUTCDay() + 6) % 7))

// ---------- Lịch học ----------
// takes: [{ topicId, kind, date }] xếp theo thời gian, kind là 1, 2, 3 (ngày của đề) hoặc 'recheck'
export function planFor(schedule, takes, date) {
    if (date < schedule.start) return { kind: 'notStarted' }

    const spoken = takes.filter((t) => t.date === date && t.kind !== 'recheck').at(-1)
    const remaining = remainingSessions(schedule, takes)
    const lateCount = remaining.filter((b) => (spoken ? b.plannedDate <= date : b.plannedDate < date)).length
    const special = schedule.specialDays[date]

    const fixed = ['rest', 'code', 'gate', 'appointment'].includes(special?.kind)
    if (!spoken && special && (fixed || !lateCount)) return { ...special, lateCount }

    const session = spoken ? findSession(schedule, spoken.topicId, spoken.kind) : remaining[0]
    if (!session) return { kind: 'finished', lateCount }

    const extras = [...session.extras, ...(special?.extras ?? [])]
    return { kind: 'session', session, done: !!spoken, catchUp: !!special, lateCount, extras }
}
const findSession = (schedule, topicId, day) => schedule.sessions.find((b) => b.topicId === topicId && b.day === day)
export function remainingSessions(schedule, takes) {
    const studied = new Set(takes.map((t) => t.topicId + '-' + t.kind))
    return schedule.sessions.filter((b) => !studied.has(b.topicId + '-' + b.day))
}

/** Như planFor, thêm nút "Học luôn buổi kế" và "Học lại": choice là true hoặc { topicId, day }. */
export function todayPlan(schedule, takes, date, choice) {
    const r = planFor(schedule, takes, date)
    if (r.kind === 'session') return r
    const spoken = takes.filter((t) => t.date === date && t.kind !== 'recheck').at(-1)
    const session = spoken
        ? findSession(schedule, spoken.topicId, spoken.kind)
        : choice && (choice.topicId ? findSession(schedule, choice.topicId, choice.day) : remainingSessions(schedule, takes)[0])
    return session ? { kind: 'session', session, done: !!spoken, lateCount: r.lateCount ?? 0, extras: session.extras } : r
}

/** Bước kế là bước chưa xong đầu tiên sau bước đã xong gần nhất, nên bước đã bỏ qua không bị nhắc lại. -1 là hết. */
export const nextStepIndex = (done) => {
    const i = done.lastIndexOf(true) + 1
    return i < done.length ? i : -1
}

// passedDates: { 1: '2027-01-06' } là ngày đạt của từng đề
export function topicToRecheck(takes, passedDates, date) {
    const cutoff = addDays(date, -14)
    const rechecked = new Set(takes.filter((t) => t.kind === 'recheck').map((t) => t.topicId))
    return Object.keys(passedDates)
        .map(Number)
        .find((topicId) => passedDates[topicId] <= cutoff && !rechecked.has(topicId))
}

/** 84 ô của nút Cả lịch. Các buổi sắp tới được xếp lại theo số buổi đang trễ. */
export function buildCalendar(schedule, takes, date) {
    const simulated = [...takes]
    const cells = []
    for (let d = schedule.start; d <= schedule.end; d = addDays(d, 1)) {
        const spoken = takes.filter((t) => t.date === d)
        const main = spoken.filter((t) => t.kind !== 'recheck').at(-1)
        const name = schedule.specialDays[d]?.name ?? ''
        if (spoken.length) cells.push({ date: d, kind: 'done', label: main ? `${main.topicId}.${main.kind}` : 'KL', name })
        else if (d < date) cells.push({ date: d, kind: name ? 'rest' : 'missed', label: '', name })
        else {
            const r = planFor(schedule, simulated, d)
            if (r.kind !== 'session') cells.push({ date: d, kind: 'rest', label: '', name })
            else {
                simulated.push({ topicId: r.session.topicId, kind: r.session.day, date: d })
                cells.push({ date: d, kind: 'upcoming', label: `${r.session.topicId}.${r.session.day}`, name: schedule.topicNames[r.session.topicId] })
            }
        }
    }
    return cells
}

// ---------- Tiến độ ----------
export const targetSeconds = (topicId, kind) => (kind === 'recheck' || topicId >= 6 ? 120 : 60)
const meetsGoal = (t) => t.stuckCount <= 1 && t.seconds >= targetSeconds(t.topicId, t.kind) - 1

export function topicProgress(takes, topicId) {
    const own = takes.filter((t) => t.topicId === topicId)
    let passedOn = null
    let failed = false
    for (const t of own) {
        if (![3, 'recheck'].includes(t.kind) || t.stuckCount == null) continue
        failed = !meetsGoal(t)
        passedOn = failed ? null : (passedOn ?? t.date)
    }
    const graded = own.filter((t) => t.stuckCount != null)
    return {
        status: passedOn ? 'passed' : failed ? 'retry' : own.length ? 'practicing' : 'new',
        passedOn,
        first: graded.find((t) => t.kind === 1)?.stuckCount ?? null,
        last: graded.at(-1)?.stuckCount ?? null,
    }
}

/**
 * Dải nói: [trái, rộng] theo phần trăm của đủ giờ, mỗi chỗ bí là một chỗ đứt.
 * Có stuckAt (giây lúc bấm Bí) thì đứt đúng chỗ. Gemini chỉ cho số lượng nên khi đó chia đều.
 */
export function speechSegments(t, gap = 2.4) {
    const spoken = Math.min(1, t.seconds / targetSeconds(t.topicId, t.kind)) * 100
    const positions = t.stuckAt?.map((g) => (g / targetSeconds(t.topicId, t.kind)) * 100)
    const breaks = positions ?? Array.from({ length: Math.min(t.stuckCount, 12) }, (_, i) => ((i + 1) / (Math.min(t.stuckCount, 12) + 1)) * spoken)
    const marks = [-gap / 2, ...breaks, spoken + gap / 2]
    return marks.slice(1).map((m, i) => [marks[i] + gap / 2, m - marks[i] - gap]).filter(([, width]) => width > 0.5)
}

/** Con số của cửa 2 và cửa 3. */
export function gateStats(schedule, takes, grammarSentences, date) {
    const inWindow = takes.filter((t) => t.date >= schedule.start && t.date <= addDays(schedule.start, 13))
    const stuckOf = (topicId, kind) => inWindow.find((t) => t.topicId === topicId && t.kind === kind)?.stuckCount
    const listens = takes.filter((t) => t.kind === 2 && t.listenScore != null).slice(-5)
    return {
        dayCount: new Set(inWindow.map((t) => t.date)).size,
        improvedCount: [...new Set(inWindow.map((t) => t.topicId))].filter((topicId) => stuckOf(topicId, 3) < stuckOf(topicId, 1)).length,
        grammarCount: grammarSentences.filter((c) => c.topicId <= 3 && c.correct).length,
        spoken: takes.filter((t) => t.date === date && t.kind === 'recheck').slice(-5),
        listenCorrect: listens.reduce((s, t) => s + t.listenScore, 0),
        listenTotal: listens.length * 2,
    }
}

/** Tuần nào nói đủ 4 ngày thì chuỗi thêm 1. Mỗi tháng được nghỉ một tuần, tuần Tết không tính. */
export function weekStreak(takes, date, schedule) {
    const tetWeeks = new Set(
        Object.entries(schedule.specialDays)
            .filter(([, r]) => r.name.startsWith('Nghỉ Tết'))
            .map(([d]) => mondayOf(d)),
    )
    const spokenDates = [...new Set(takes.map((t) => t.date))].sort()
    const counts = {}
    for (const d of spokenDates) counts[mondayOf(d)] = (counts[mondayOf(d)] ?? 0) + 1
    const thisWeek = mondayOf(date)
    const restedMonths = new Set()
    let streak = 0
    for (let t = mondayOf(spokenDates[0] ?? date); t <= thisWeek; t = addDays(t, 7)) {
        const month = t.slice(0, 7)
        if (counts[t] >= 4) streak++
        else if (t === thisWeek || tetWeeks.has(t) || !streak) continue
        else if (restedMonths.has(month)) streak = 0
        else restedMonths.add(month)
    }
    return { weeks: streak, daysThisWeek: counts[thisWeek] ?? 0 }
}

/** 5 đề ngẫu nhiên của cửa 3, cùng một ngày thì mở lại vẫn ra đúng 5 đề đó. */
export const pickTopics = (date, n = 5) =>
    Array.from({ length: 15 }, (_, i) => i + 1)
        .sort((a, b) => (hash(date + a) < hash(date + b) ? -1 : 1))
        .slice(0, n)

// ---------- Ôn câu ----------
export const INTERVALS = [1, 3, 7, 16, 35]
export const newSentence = (o, date) => ({ ...o, level: 0, dueDate: addDays(date, 1), reviewCount: 0, correct: null, hidden: false })
/** Bật ra ở bậc 35 ngày là thuộc, dueDate thành null nên không hẹn nữa. */
export function gradeSentence(c, correct, date) {
    const level = correct ? c.level + 1 : 0
    const dueDate = level < INTERVALS.length ? addDays(date, INTERVALS[level]) : null
    return { ...c, level, dueDate, reviewCount: c.reviewCount + 1, correct, reviewedOn: date }
}
export function dueSentences(sentences, date, limit = 25) {
    const doneToday = sentences.filter((c) => c.reviewedOn === date).length
    return sentences
        .filter((c) => !c.hidden && c.dueDate && c.dueDate <= date)
        .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0))
        .slice(0, Math.max(0, limit - doneToday))
}

// ---------- Prompt ----------
export function promptFeedback(focus, firstDay, typed = null) {
    const source = typed
        ? `I cannot send a recording. The topic is: ${typed.topic}.
These are the ideas I could not say in English:
${typed.ideas.join('\n')}`
        : 'The recording is in English. I switch to Vietnamese when I am stuck.'
    const passagePart = `
BAI
(another person talks about the same topic, 80 to 120 words, spoken style, A2 words)

HOI
(question about BAI in Vietnamese) => (short answer in Vietnamese)

TU
(Vietnamese sentence) => (short English sentence) => (the new word and its family, for example: improve, improvement)
`
    const passageRules = `
- Exactly 2 lines in HOI.
- Exactly 4 lines in TU. Take common, useful words from BAI, no names.
- BAI is a different person with a different story. Use the grammar focus at least 4 times.`
    return `You coach a Vietnamese web developer who is weak at grammar (A2 to low B1) and freezes when speaking.
${source}
Grammar focus: ${focus}

Reply in exactly this format, with no extra text:

TRANSCRIPT
${typed ? '(write: khong co)' : '(what I said, word for word, keep the Vietnamese parts and the mistakes)'}

CAU
(my Vietnamese part) => (one short English sentence I could say)

LOI
${typed ? '(leave this part empty)' : '(what I said) => (correct version) => (one short reason in very simple Vietnamese)'}

SO CHO BI
${typed ? typed.ideas.length : '(how many times I switched to Vietnamese)'}
${firstDay ? passagePart : ''}
Rules:
- At most 8 lines in CAU, most useful first. Simple words, 10 words at most per sentence.
- At most 2 lines in LOI. Choose mistakes with the grammar focus first.${firstDay ? passageRules : ''}
- If you cannot hear a part, write [khong ro]. Do not guess.
- Do not give a score.`
}

export const promptLive = (topic) => `Let's practice speaking for 5 minutes. You are a friendly interviewer.
Topic: ${topic}.
Ask me one short question at a time in simple English, then wait for my answer.
If I switch to Vietnamese, give me one short English sentence I could say, ask me to repeat it, then go on.
Do not correct small mistakes while we talk.
At the end, tell me 2 sentences I should say better.`

export const promptMakeQuiz = (
    focus,
    existing,
) => `Create grammar practice for a Vietnamese learner (A2 to low B1).
Grammar point: ${focus}
Do not reuse these sentences: ${existing.join(' | ') || '(none)'}

Reply with exactly 10 lines in this format, with no extra text:
She [...] in a bank. => A work / B works / C working / D to work => B => (one short reason in simple Vietnamese)

Rules:
- Use [...] for the blank. One blank per sentence.
- Exactly one option is correct. The other three must be clearly wrong, not just less natural.
- Every question must test the grammar point above.
- Simple words about work, coding and daily life.
- Spread the correct letters evenly from A to D.`

export const questionLine = (c, i) =>
    `${i + 1}. ${c.text} ${c.options.map((x, j) => 'ABCD'[j] + ' ' + x).join(' / ')}`
export const promptSolveQuiz = (questions) => `Answer these grammar questions yourself. Do not explain.
Reply with one line per question: number, then the letter.
If more than one option can be correct, write all those letters.
If no option is correct, write 0.
If the English sounds unnatural, write X.

${questions.map(questionLine).join('\n')}`

// ---------- Tách kết quả Gemini ----------
const stripAccents = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toUpperCase()
const SECTIONS = { TRANSCRIPT: 'transcript', CAU: 'sentences', LOI: 'mistakes', 'SO CHO BI': 'stuckCount', BAI: 'passage', HOI: 'questions', TU: 'words' }
const stripParens = (s) => s.trim().replace(/^\((.*)\)$/, '$1').trim()
const splitLine = (s) => s.split(/\s*(?:=>|=&gt;|⇒|→)\s*/).map(stripParens)

/** missing liệt kê phần chưa đọc được. Có phần thiếu thì không lưu gì. */
export function parseFeedback(text, firstDay) {
    const parts = {}
    let section = null
    for (const raw of text.replace(/\r/g, '').split('\n')) {
        const line = raw.replace(/\*\*|__|`/g, '').replace(/^\s*(?:#+|[-*•]|\d+[.)])\s+/, '').trim()
        const [, heading, rest] = stripAccents(line).match(/^(TRANSCRIPT|CAU|LOI|SO CHO BI|BAI|HOI|TU)\s*(?::\s*(.*))?$/) ?? []
        if (heading) {
            parts[(section = SECTIONS[heading])] = rest ? [line.slice(line.indexOf(':') + 1).trim()] : []
        } else if (section && line) parts[section].push(line)
    }
    const pairs = (name) => (parts[name] ?? []).map(splitLine).filter((d) => d.length > 1 && d[0] && d[1])
    const stuckMatch = parts.stuckCount?.join(' ').match(/\d+/)
    const result = {
        transcript: (parts.transcript ?? []).join('\n'),
        sentences: pairs('sentences').map(([vi, en]) => ({ vi, en })),
        mistakes: pairs('mistakes').map(([wrong, right, vi]) => ({ wrong, right, vi: vi ?? '' })),
        stuckCount: stuckMatch ? Number(stuckMatch[0]) : null,
        passage: (parts.passage ?? []).join(' '),
        questions: pairs('questions').map(([question, answer]) => ({ question, answer })),
        words: pairs('words').map(([vi, en, family]) => ({ vi, en, family: family ?? '' })),
    }
    const missing = []
    if (!parts.transcript) missing.push('TRANSCRIPT')
    if (!parts.sentences || (firstDay && result.stuckCount > 0 && !result.sentences.length)) missing.push('CAU')
    if (!parts.mistakes) missing.push('LOI')
    if (result.stuckCount == null) missing.push('SO CHO BI')
    if (firstDay && !result.passage) missing.push('BAI')
    if (firstDay && result.questions.length !== 2) missing.push('HOI')
    if (firstDay && result.words.length < 4) missing.push('TU')
    return { ...result, missing }
}

export const splitSentences = (passage) => passage.match(/[^.!?]+(?:[.!?]+["”’]?|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? []

// ---------- Câu trắc nghiệm ----------
/** Mã băm cố định theo nội dung câu, để xuất lại nhiều lần vẫn ra cùng một id. */
export function hash(s) {
    let a = 0xdeadbeef
    let b = 0x41c6ce57
    for (const c of s) {
        a = Math.imul(a ^ c.codePointAt(0), 2654435761)
        b = Math.imul(b ^ c.codePointAt(0), 1597334677)
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
    return (a >>> 0).toString(16).padStart(8, '0')
}
export const questionId = (lesson, text) => String(lesson).padStart(2, '0') + '-' + hash(text.toLowerCase().trim())

/** Đọc 10 dòng Gemini ra đề, bỏ câu hỏng. */
export function parseQuiz(raw, lesson, knownIds) {
    const seen = new Set(knownIds)
    const good = []
    let skipped = 0
    for (const line of raw.split('\n')) {
        if (!/=>|⇒|→/.test(line)) continue
        const [text, optionText = '', answerText = '', explanation = ''] = splitLine(line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''))
        const options = [...optionText.matchAll(/(?:^|\/)\s*([A-D])[.)]?\s+([^/]+)/g)].map((m) => m[2].trim())
        const answer = 'ABCD'.indexOf(answerText.trim()[0] || '?')
        const id = questionId(lesson, text)
        const broken =
            text.split('[...]').length !== 2 ||
            options.length !== 4 ||
            options.some((c) => !c) ||
            new Set(options.map((c) => c.toLowerCase())).size !== 4 ||
            !/^[A-D]\b/.test(answerText.trim()) ||
            seen.has(id)
        if (broken) skipped++
        else {
            seen.add(id)
            good.push({ id, lesson, text, options, answer, explanation, source: 'Gemini' })
        }
    }
    return { good: good.slice(0, 10), skipped }
}

/** Đọc các dòng "số, rồi mã" của lượt duyệt. */
export function parseAnswers(raw) {
    const result = {}
    for (const m of raw.toUpperCase().matchAll(/^[ \t*-]*(\d+)[ \t.):,-]+([A-DXVN0][A-DXVN0 \t,/]*)\**[ \t]*$/gm))
        result[m[1]] = m[2].replace(/[^A-Z0]/g, '')
    return result
}
export const keepMatching = (questions, raw) => {
    const codes = parseAnswers(raw)
    return questions.filter((c, i) => codes[i + 1] === 'ABCD'[c.answer])
}

/** 10 câu cho một lượt: câu vừa sai trước, rồi câu chưa làm, rồi câu làm lâu nhất. */
export const pickQuestions = (questions, n = 10) => {
    const rank = (c) => (!c.attempts ? 1 : c.lastCorrect ? 2 : 0)
    return questions
        .filter((c) => !c.discarded)
        .sort((a, b) => rank(a) - rank(b) || (a.updatedAt ?? 0) - (b.updatedAt ?? 0))
        .slice(0, n)
}

// ---------- So từ máy nghe được ----------
const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ')
const CONTRACTIONS = { "won't": 'will not', "can't": 'can not', cannot: 'can not', "let's": 'let us' }
const normalizeWord = (word) => {
    const t = word.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']/gu, '').replace(/^'+|'+$/g, '')
    const expanded = (CONTRACTIONS[t] ?? t)
        .replace(/n't$/, ' not')
        .replace(/'m$/, ' am')
        .replace(/'re$/, ' are')
        .replace(/'ve$/, ' have')
        .replace(/'ll$/, ' will')
        .replace(/'d$/, ' would')
        .replace(/^(he|she|it|that|there|what|where|who)'s$/, '$1 is')
    return expanded.split(' ').filter(Boolean).map((x) => (NUMBERS.includes(x) ? String(NUMBERS.indexOf(x)) : x))
}
/** Trả về từng từ của đáp án, missed = true là từ máy không nghe ra. */
export function compareWords(answer, heard) {
    const words = answer.split(/\s+/).filter(Boolean)
    const a = words.flatMap((t, i) => normalizeWord(t).map((x) => ({ x, i })))
    const b = heard.split(/\s+/).flatMap(normalizeWord)
    const lengths = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0))
    for (let i = a.length - 1; i >= 0; i--)
        for (let j = b.length - 1; j >= 0; j--)
            lengths[i][j] = a[i].x === b[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1])
    const missed = new Set()
    for (let i = 0, j = 0; i < a.length; ) {
        if (j < b.length && a[i].x === b[j]) (i++, j++)
        else if (j < b.length && lengths[i][j + 1] >= lengths[i + 1][j]) j++
        else missed.add(a[i++].i)
    }
    return words.map((t, i) => ({ word: t, missed: missed.has(i) }))
}

// ---------- Bản sao ----------
export const STORES = ['topics', 'takes', 'sentences', 'questions']
/** Trả về các mục trong bản sao mới hơn mục đang có. File lạ hoặc hỏng thì báo lỗi, không ghi gì. */
export function mergeBackup(current, raw) {
    let backup
    try {
        backup = JSON.parse(raw)
    } catch {
        throw new Error('File này không đọc được. Dữ liệu trên máy vẫn giữ nguyên.')
    }
    const isValid = (m) => m && m.id != null && Number.isFinite(m.updatedAt)
    if (backup?.app !== 'englishgym' || !STORES.every((k) => Array.isArray(backup[k]) && backup[k].every(isValid)))
        throw new Error('Đây không phải bản sao của EnglishGym. Dữ liệu trên máy vẫn giữ nguyên.')
    return Object.fromEntries(
        STORES.map((k) => {
            const updatedAt = new Map(current[k].map((m) => [m.id, m.updatedAt]))
            return [k, backup[k].filter((m) => !(updatedAt.get(m.id) >= m.updatedAt))]
        }),
    )
}
