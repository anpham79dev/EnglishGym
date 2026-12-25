import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { extractLesson } from '../2-extract.mjs'
import { checkCard } from '../3-check-cards.mjs'
import { generateQuestions } from '../4-generate.mjs'
import { filterQuestions } from '../5-filter.mjs'
import { gradeBatch, makeBatch } from '../6-review.mjs'
import { exportQuestions } from '../7-export.mjs'

const file = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
const generate = (en) => generateQuestions(en, 'dịch', 'nguồn')
const fullText = (c) => c.text.replace('[...]', c.options[c.answer])

test('tách bài: đúng tiêu đề, không lẫn mục Related', () => {
    const lesson = extractLesson(file('sample.html'))
    assert.deepEqual([lesson.title, lesson.date, lesson.blocked], ['Bài mẫu', '2016-08-25', false])
    assert.deepEqual(lesson.paragraphs.slice(0, 2), ['He works every day.', 'Where does he work?'])
    assert.doesNotMatch(lesson.paragraphs.join(' '), /Related|Another|Forum|mistake/)
    assert.equal(lesson.newWords.length, 1)
})
test('thẻ phải lấy câu nguyên văn trong bài gốc', () => {
    const card = { formula: 'a', usage: 'b', pitfall: 'c', focus: 'd', examples: Array(4).fill(['x', 'He doesn’t work.']) }
    assert.deepEqual(checkCard(card, "So he said: He doesn't work."), checkCard(card, "He doesn't work."))
    assert.equal(checkCard(card, 'khác').length, 4)
})
test('tạo câu: 20 cặp mẫu', () => {
    const pairs = JSON.parse(file('sentences.json')).map((en) => [en, generate(en)])
    assert.deepEqual(pairs.filter(([, items]) => !items.length).map(([en]) => en), ['Tom can barely see.', 'I put it there yesterday.', 'Hello there, my friend.', 'The news is good.'])
    for (const [en, items] of pairs) for (const c of items) {
        assert.equal(fullText(c), en)
        assert.equal(new Set(c.options).size, 4)
    }
})
test('chạy hai lần ra cùng id và cùng thứ tự', () => assert.deepEqual(generate('We met in April.'), generate('We met in April.')))
test('lọc: câu ngắn, từ cấm, lặp động từ', () => {
    const sentences = ['He works.', 'He kills old birds.', 'He works at home.', 'He works at night.', 'He works at noon.', 'He works at school.']
    assert.equal(filterQuestions(sentences.flatMap(generate).filter((c) => c.lesson === 2))[2].length, 3)
})
test('duyệt: hai đáp án, sai đáp án, dòng thiếu đều bị loại', () => {
    const questions = ['He works here.', 'She likes tea.', 'Tom needs help.', 'She sings well.', 'He eats rice.'].flatMap(generate).filter((c) => c.lesson === 2)
    const traps = ['I am learning French.', 'You can swim here.'].flatMap(generate)
    const { batch } = makeBatch(questions, traps)
    const correct = (c) => 'ABCD'[c.options.indexOf(fullText(c).split(' ')[1])]
    const real = batch.filter((c) => !c.trap)
    const overrides = new Map([[real[0], 'AB'], [real[1], 'ABCD'[(real[1].answer + 1) % 4]], [real[2], null], [real[3], correct(real[3]) + ' V']])
    const reply = (catchesTraps) => batch.map((c, i) => {
        const code = c.trap ? 'ABCD'[(c.answer + (catchesTraps ? 3 : 0)) % 4] : overrides.has(c) ? overrides.get(c) : correct(c)
        return code && `${i + 1} ${code}`
    }).filter(Boolean).join('\n')
    const kept = gradeBatch(batch, reply(true))
    assert.deepEqual(kept.map((c) => c.id), real.slice(3).map((c) => c.id))
    assert.equal(kept[0].translation, undefined)
    assert.equal(gradeBatch(batch, reply(false)), null)
    assert.equal('trap' in exportQuestions(kept, 2)[0], false)
})
