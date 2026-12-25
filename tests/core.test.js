import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as c from '../js/core.js'

const schedule = JSON.parse(readFileSync(new URL('../content/schedule.json', import.meta.url)))
const take = (topicId, kind, date, extra = {}) => ({ topicId, kind, date, ...extra })
const studiedUntil = (date) => schedule.sessions.filter((b) => b.plannedDate < date).map((b) => take(b.topicId, b.day, b.plannedDate))
const isSession = (r, topicId, day) => assert.deepEqual([r.kind, r.session?.topicId, r.session?.day], ['session', topicId, day])

test('lịch: các tình huống trong plan', () => {
    isSession(c.planFor(schedule, [], '2027-01-04'), 1, 1)
    const r = c.planFor(schedule, [take(1, 1, '2027-01-04')], '2027-01-06')
    isSession(r, 1, 2)
    assert.equal(r.lateCount, 1)
    const untilJan8 = schedule.sessions.slice(0, 4).map((b, i) => take(b.topicId, b.day, ['2027-01-04', '2027-01-06', '2027-01-07', '2027-01-08'][i]))
    const catchUp = c.planFor(schedule, untilJan8, '2027-01-09')
    isSession(catchUp, 2, 2)
    assert.equal(catchUp.catchUp, true)
    assert.equal(c.planFor(schedule, studiedUntil('2027-01-15'), '2027-01-15').kind, 'buffer')
    const tet = c.planFor(schedule, studiedUntil('2027-02-02'), '2027-02-06')
    assert.deepEqual([tet.kind, tet.lateCount], ['rest', 2])
    const done = c.planFor(schedule, [take(1, 1, '2027-01-04')], '2027-01-04')
    isSession(done, 1, 1)
    assert.equal(done.done, true)
})

test('lịch: học đúng hẹn thì khớp cả 84 ngày', () => {
    const cells = c.buildCalendar(schedule, [], '2027-01-04')
    assert.equal(cells.length, 84)
    for (const b of schedule.sessions) assert.equal(cells.find((x) => x.date === b.plannedDate).label, `${b.topicId}.${b.day}`)
})

test('lịch: học luôn buổi kế và học lại', () => {
    isSession(c.todayPlan(schedule, [], '2027-01-02', true), 1, 1)
    assert.equal(c.todayPlan(schedule, [], '2027-01-02').kind, 'notStarted')
    const r = c.todayPlan(schedule, [take(1, 1, '2027-01-02')], '2027-01-02')
    assert.equal(r.done, true)
    isSession(c.todayPlan(schedule, studiedUntil('2027-01-15'), '2027-01-15', { topicId: 2, day: 3 }), 2, 3)
})

test('kiểm lại sau 14 ngày, mỗi đề một lần', () => {
    assert.equal(c.topicToRecheck([], { 1: '2027-01-06' }, '2027-01-19'), undefined)
    assert.equal(c.topicToRecheck([], { 1: '2027-01-06' }, '2027-01-20'), 1)
    assert.equal(c.topicToRecheck([take(1, 'recheck', '2027-01-20')], { 1: '2027-01-06' }, '2027-01-21'), undefined)
})

test('tiến độ: đạt phải đủ giờ và nhiều nhất 1 chỗ bí', () => {
    const d1 = take(1, 1, '2027-01-04', { stuckCount: 6, seconds: 60 })
    const d3 = take(1, 3, '2027-01-06', { stuckCount: 1, seconds: 60 })
    assert.equal(c.topicProgress([], 1).status, 'new')
    assert.equal(c.topicProgress([d1, { ...d3, stuckCount: null }], 1).status, 'practicing')
    assert.deepEqual(c.topicProgress([d1, d3], 1), { status: 'passed', passedOn: '2027-01-06', first: 6, last: 1 })
    assert.equal(c.topicProgress([d1, { ...d3, seconds: 30 }], 1).status, 'retry')
    const failed = take(1, 'recheck', '2027-01-22', { stuckCount: 3, seconds: 120 })
    assert.equal(c.topicProgress([d1, d3, failed], 1).status, 'retry')
    assert.equal(c.topicProgress([take(6, 3, '2027-01-28', { stuckCount: 0, seconds: 60 })], 6).status, 'retry')
})

test('dải nói: đứt đúng số chỗ bí, dài theo số giây', () => {
    const segments = (cells) => c.speechSegments(take(1, 1, '2027-01-04', cells))
    assert.deepEqual(segments({ stuckCount: 0, seconds: 60 }), [[0, 100]])
    assert.equal(segments({ stuckCount: 5, seconds: 60 }).length, 6)
    const [last] = segments({ stuckCount: 1, seconds: 30 }).slice(-1)
    assert.ok(Math.abs(last[0] + last[1] - 50) < 0.01)
    assert.ok(Math.abs(segments({ stuckCount: 1, seconds: 60, stuckAt: [15] })[1][0] - 26.2) < 0.01)
})

test('streak theo tuần: nghỉ một tuần mỗi tháng, Tết không tính', () => {
    const weekOf = (monday, n = 4) => Array.from({ length: n }, (_, i) => take(1, 1, c.addDays(monday, i)))
    const threeWeeks = [...weekOf('2027-01-04'), ...weekOf('2027-01-11', 2), ...weekOf('2027-01-18')]
    assert.deepEqual(c.weekStreak(threeWeeks, '2027-01-26', schedule), { weeks: 2, daysThisWeek: 0 })
    assert.equal(c.weekStreak(threeWeeks, '2027-02-20', schedule).weeks, 0)
    const acrossTet = [...weekOf('2027-01-25'), ...weekOf('2027-02-15')]
    assert.equal(c.weekStreak(acrossTet, '2027-02-21', schedule).weeks, 2)
    assert.equal(c.weekStreak([], '2027-01-04', schedule).weeks, 0)
})

test('số của cửa 2 và cửa 3', () => {
    const t = [
        take(1, 1, '2027-01-04', { stuckCount: 5 }),
        take(1, 2, '2027-01-05', { stuckCount: 3, listenScore: 2 }),
        take(1, 3, '2027-01-06', { stuckCount: 1 }),
        take(2, 1, '2027-01-07', { stuckCount: 4 }),
        take(2, 3, '2027-01-11', { stuckCount: 4 }),
    ]
    const s = c.gateStats(schedule, t, [{ topicId: 1, correct: true }, { topicId: 2, correct: false }, { topicId: 4, correct: true }], '2027-01-17')
    assert.deepEqual([s.dayCount, s.improvedCount, s.grammarCount, s.listenCorrect, s.listenTotal], [5, 1, 1, 2, 2])
    assert.deepEqual(c.pickTopics('2027-03-28'), c.pickTopics('2027-03-28'))
    assert.equal(new Set(c.pickTopics('2027-03-28')).size, 5)
})

test('ôn câu 1, 3, 7, 16, 35 ngày rồi thuộc', () => {
    let x = c.newSentence({ id: 'a' }, '2027-01-01')
    const dueDates = [x.dueDate]
    for (let i = 0; i < 5; i++) dueDates.push((x = c.gradeSentence(x, true, x.dueDate)).dueDate)
    assert.deepEqual(dueDates, ['2027-01-02', '2027-01-05', '2027-01-12', '2027-01-28', '2027-03-04', null])
    assert.equal(c.gradeSentence(x, false, '2027-03-04').dueDate, '2027-03-05')
    const many = Array.from({ length: 40 }, (_, i) => c.newSentence({ id: i }, '2027-01-01'))
    assert.equal(c.dueSentences(many, '2027-01-02').length, 25)
    const reviewed = many.map((k, i) => (i < 20 ? c.gradeSentence(k, true, '2027-01-02') : k))
    assert.equal(c.dueSentences(reviewed, '2027-01-02').length, 5)
})

const SAMPLE = `**TRANSCRIPT**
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
    const k = c.parseFeedback(SAMPLE, true)
    assert.deepEqual(k.missing, [])
    assert.deepEqual(k.sentences[0], { vi: 'tôi mới ra trường', en: 'I just graduated.' })
    assert.deepEqual([k.sentences.length, k.mistakes.length, k.stuckCount, k.questions.length, k.words.length], [2, 1, 2, 2, 4])
    assert.equal(k.passage, 'My name is Lan. I am a nurse. I work at night.')
    assert.equal(c.splitSentences(k.passage).length, 3)
})
test('kết quả sai định dạng thì báo đúng phần thiếu', () => {
    assert.deepEqual(c.parseFeedback('Chào bạn, đây là góp ý', false).missing, ['TRANSCRIPT', 'CAU', 'LOI', 'SO CHO BI'])
    assert.deepEqual(c.parseFeedback(SAMPLE.split('HOI')[0], true).missing, ['HOI', 'TU'])
    assert.deepEqual(c.parseFeedback('TRANSCRIPT\nhi\nCAU\nLOI\nSO CHO BI\n0', false).missing, [])
})
test('prompt ngày 3 bỏ BAI, HOI, TU', () => {
    assert.match(c.promptFeedback('x', true), /\nBAI\n[\s\S]*\nTU\n/)
    assert.doesNotMatch(c.promptFeedback('x', false), /BAI|HOI|TU\n/)
    assert.match(c.promptFeedback('x', true, { topic: 'my job', ideas: ['a', 'b'] }), /SO CHO BI\n2\n/)
})

test('lọc đề và so hai lần giải', () => {
    const { good, skipped } = c.parseQuiz(
        `1. She [...] in a bank. => A work / B works / C working / D to work => B => vì she
He [...] tea. => A drink / B drinks / C drinking / D to drink => B => vì he
No blank here. => A a / B b / C c / D d => A => x
They [...] tea. => A drink / B drink / C drinking / D drinks => A => trùng
It [...] rain. => A a / B b / C c => A => thiếu
She [...] in a bank. => A work / B works / C working / D to work => B => lặp`,
        2,
        [],
    )
    assert.deepEqual([good.length, skipped], [2, 4])
    assert.deepEqual(c.keepMatching(good, '1. B\n2. AB').map((x) => x.text), ['She [...] in a bank.'])
    assert.equal(c.keepMatching(good, '1 B X\n').length, 0)
    assert.equal(c.parseQuiz('She [...] in a bank. => A work / B works / C working / D to work => B => x', 2, [good[0].id]).skipped, 1)
})
test('bước kế: bỏ qua bước nào thì không quay lại bước đó', () => {
    assert.equal(c.nextStepIndex([false, false]), 0)
    assert.equal(c.nextStepIndex([true, false, true, false]), 3)
    assert.equal(c.nextStepIndex([false, true]), -1)
})
test('câu vừa sai quay lại trước', () => {
    const items = [{ id: 1, attempts: 1, lastCorrect: true }, { id: 2 }, { id: 3, attempts: 2, lastCorrect: false }, { id: 4, discarded: true }]
    assert.deepEqual(c.pickQuestions(items).map((x) => x.id), [3, 2, 1])
})

test('so từ máy nghe được', () => {
    const missedWords = (a, b) => c.compareWords(a, b).filter((t) => t.missed).map((t) => t.word)
    assert.deepEqual(missedWords('I’m a web developer.', 'i am a web developer'), [])
    assert.deepEqual(missedWords('She works in a bank.', 'she work in a bank'), ['works'])
    assert.deepEqual(missedWords('I have worked here for two years.', 'i have work here 2 years'), ['worked', 'for'])
    assert.deepEqual(missedWords('I fixed the bug.', 'um i i fixed the the bug'), [])
    assert.deepEqual(missedWords('I don’t work on Sundays.', 'i do not work on sundays'), [])
})

test('mở bản sao: mục mới hơn thắng, file hỏng thì không ghi', () => {
    const empty = { topics: [], takes: [], sentences: [], questions: [] }
    const existing = { ...empty, sentences: [{ id: 'a', updatedAt: 5 }, { id: 'b', updatedAt: 1 }] }
    const file = { app: 'englishgym', ...empty, sentences: [{ id: 'a', updatedAt: 3 }, { id: 'b', updatedAt: 2 }, { id: 'c', updatedAt: 1 }] }
    assert.deepEqual(c.mergeBackup(existing, JSON.stringify(file)).sentences.map((x) => x.id), ['b', 'c'])
    assert.throws(() => c.mergeBackup(existing, 'hỏng'), /không đọc được/)
    assert.throws(() => c.mergeBackup(existing, '{"app":"khac"}'), /không phải bản sao/)
})
