// Bước 4: khoét một chỗ trong câu Tatoeba, sinh 3 lựa chọn sai. Luật nào cũng cần dấu hiệu để chỉ một đáp án đúng.
import { readFileSync } from 'node:fs'
import nlp from 'compromise'
import { hash, questionId } from '../../js/core.js'
import { isMain, resolve, write } from './shared.mjs'

// Chỉ nhận động từ trong danh sách này, để "barely" hay danh từ không bị nhầm thành động từ.
const VERBS = `accept add agree answer arrive ask bake begin believe borrow break bring build buy call carry catch change
check choose clean climb close come compose cook cost count cry cut dance decide die do draw dream drink drive drop eat enjoy
explain fall feel fight find finish fix fly follow forget get give go grow happen hate have hear help hide hit hold hope hurt
join keep kill know laugh learn leave lend lie like listen live look lose love make marry meet miss move need open pay play
practice prefer promise put rain read remember rent repeat return ride ring run save say see sell send share show sing sit sleep
smile smoke snow speak spend stand start stay steal stop study swim take talk teach tell thank think throw travel try turn
understand use visit wait wake walk want wash watch wear win work worry write`.split(/\s+/)
const FORMS = Object.fromEntries(
    VERBS.map((base) => {
        const d = nlp(base).tag('Verb').verbs().conjugate()[0] ?? {}
        const ing = fixIng()[base] ?? d.Gerund
        return [base, { base, s: d.PresentTense, past: d.PastTense, ing, pp: fixPp()[base] ?? d.Participle ?? d.PastTense }]
    }),
)
function fixIng() {
    return { die: 'dying', lie: 'lying', begin: 'beginning', travel: 'travelling' }
}
function fixPp() {
    return { get: 'gotten', have: 'had', do: 'done', go: 'gone', be: 'been', come: 'come', run: 'run', begin: 'begun', dream: 'dreamed' }
}
export const verbForms = FORMS
const byForm = (k) => Object.fromEntries(Object.values(FORMS).map((d) => [d[k], d]))
const [S, PAST, ING, PP] = ['s', 'past', 'ing', 'pp'].map(byForm)

const COMPARATIVES = Object.fromEntries(
    `old taller:tall younger:young bigger:big smaller:small faster:fast cheaper:cheap easier:easy harder:hard longer:long
shorter:short stronger:strong warmer:warm colder:cold hotter:hot heavier:heavy happier:happy richer:rich smarter:smart older:old
higher:high larger:large busier:busy earlier:early later:late darker:dark lighter:light prettier:pretty thinner:thin nicer:nice`
        .split(/\s+/)
        .filter((x) => x.includes(':'))
        .map((x) => x.split(':')),
)
const superlative = (er) => er.replace(/r$/, 'st')

const SUBJECT = "(?:I|You|He|She|It|We|They|Tom|Mary|John)"
const THIRD_PERSON = '(?:He|She|It|Tom|Mary|John|My (?:father|mother|brother|sister|wife|husband|boss|friend))'
const TIME = /\b(yesterday|last (?:night|week|month|year|summer|winter|spring|fall|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|ago|in (?:19|20)\d\d)\b/i
const MODAL = "(?:can|should|will|must|could|can't|cannot|shouldn't|won't|couldn't)"
const lowerFirst = (s) => (/^(Tom|Mary|John)$/.test(s) ? s : s[0].toLowerCase() + s.slice(1))

// pattern: nhóm 1 là phần đứng trước chỗ trống, nhóm 2 là từ bị khoét.
const RULES = [
    { lesson: 2, pattern: new RegExp(`^(${THIRD_PERSON} )(\\w+)(?= \\w)`), forms: S, options: (d) => [d.s, d.base, d.ing, 'to ' + d.base], explain: (m) => `Chủ ngữ là ${lowerFirst(m[1].trim())} nên động từ thêm s hoặc es.` },
    { lesson: 6, pattern: /\b(didn't )(\w+)/i, forms: FORMS, options: (d) => [d.base, d.past, d.ing, d.s], explain: () => 'Sau didn’t dùng động từ gốc, vì did đã báo quá khứ.' },
    { lesson: 5, requires: TIME, pattern: new RegExp(`^(${SUBJECT} )(\\w+)\\b`), forms: PAST, options: (d) => [d.past, d.base, d.s, d.ing], explain: (m, c) => `Có mốc “${c.match(TIME)[0]}” nên dùng quá khứ đơn.` },
    { lesson: 9, pattern: new RegExp(`\\b(${MODAL} )(\\w+)`, 'i'), forms: FORMS, skip: ['have', 'need'], options: (d) => [d.base, 'to ' + d.base, d.ing, d.s], explain: (m) => `Sau ${m[1].trim().toLowerCase()} dùng động từ gốc, không có to.` },
    { lesson: 4, pattern: /\b((?:want|wants|wanted|need|needs|needed|decided|hope|hopes|promised) )(to \w+)(?= \w)/i, lookup: (x) => FORMS[x.slice(3)], options: (d) => ['to ' + d.base, d.base, d.ing, d.past], explain: (m) => `Sau ${m[1].trim().toLowerCase()} là to + động từ gốc.` },
    { lesson: 4, pattern: /\b((?:enjoy|enjoys|enjoyed|finished|keeps|kept|avoid) )(\w+ing)\b/i, forms: ING, options: (d) => [d.ing, d.base, 'to ' + d.base, d.past], explain: (m) => `Sau ${m[1].trim().toLowerCase()} là động từ thêm ing.` },
    // "is to learn" vẫn có lúc đúng trong văn trang trọng, nên lựa chọn thứ tư là "will learn".
    { lesson: 8, pattern: new RegExp(`\\b(${SUBJECT}(?: (?:am|is|are|was|were)(?: not)?|'m|'re|'s| isn't| aren't| wasn't) )(\\w+ing)\\b`), forms: ING, options: (d) => [d.ing, d.base, d.s, 'will ' + d.base], explain: () => 'Có be đứng trước, việc đang diễn ra nên động từ thêm ing.' },
    { lesson: 6, pattern: /^(.+ )(in|on|at)(?= (?:(?:January|February|March|April|May|June|July|August|September|October|November|December|(?:19|20)\d\d|the (?:morning|afternoon|evening))|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|(?:\d+(?::\d+)?|noon|midnight|night|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) o'clock))\b)/, preposition: true, explain: (m) => ({ in: 'Tháng, năm và buổi trong ngày đi với in.', on: 'Thứ và ngày đi với on.', at: 'Giờ đi với at.' })[m[2]] },
    { lesson: 12, pattern: /\b(\w+ )(\w+er)(?= than\b)/, comparative: true, explain: () => 'Có than nên dùng dạng so sánh hơn. Từ ngắn thì thêm er.' },
    { lesson: 11, requires: /\b(for|since|yet|ever|never)\b/, pattern: /\b((?:have|has|haven't|hasn't|I've|We've|They've|You've) (?:never |ever |already )?)(\w+)\b/, forms: PP, options: (d) => [d.pp, d.base, d.ing, d.s], explain: () => 'Sau have, has là dạng thứ ba của động từ.' },
    { lesson: 14, requires: /\b(will|won't|'ll)\b/, pattern: /\b([Ii]f (?:I|you|we|they) )(\w+)\b/, forms: FORMS, skip: ['have'], options: (d) => [d.base, d.s, 'will ' + d.base, d.ing], explain: () => 'Sau if dùng hiện tại đơn, will nằm ở vế kia.' },
    { lesson: 14, requires: /\b(will|won't|'ll)\b/, pattern: /\b([Ii]f (?:he|she|it|Tom|Mary) )(\w+)\b/, forms: S, options: (d) => [d.s, d.base, 'will ' + d.base, d.ing], explain: () => 'Sau if dùng hiện tại đơn, will nằm ở vế kia.' },
    { lesson: 3, pattern: /^(There )(is|are)(?= (a|an|two|three|four|five|six|seven|many|several)\b)(?! a (?:lot|few|couple|number))/, thereBe: true, explain: (m) => (m[2] === 'is' ? 'Một thứ thì dùng there is.' : 'Nhiều thứ thì dùng there are.') },
]

/** Trộn cố định theo nội dung câu, nên chạy lại vẫn ra đúng thứ tự cũ. */
const shuffle = (text, items) => [...items].sort((a, b) => (hash(text + a) < hash(text + b) ? -1 : 1))

export function generateQuestions(en, translation, source) {
    const text = en.replace(/[’‘]/g, "'").trim()
    const result = []
    for (const l of RULES) {
        const m = text.match(l.pattern)
        if (!m || (l.requires && !l.requires.test(text))) continue
        const word = m[2]
        let options
        if (l.preposition) options = [word, ...['in', 'on', 'at', 'to'].filter((x) => x !== word)]
        else if (l.thereBe) options = [word, ...['is', 'are', 'has', 'have'].filter((x) => x !== word)]
        else if (l.comparative) options = COMPARATIVES[word] && !/^more /.test(m[1]) && [word, COMPARATIVES[word], superlative(word), 'most ' + COMPARATIVES[word]]
        else {
            const d = l.lookup ? l.lookup(word) : Object.hasOwn(l.forms, word) && l.forms[word]
            options = d && !l.skip?.includes(d.base) && l.options(d)
        }
        if (!options || options.some((x) => !x) || new Set(options).size < 4) continue
        const start = m.index + m[1].length
        const question = text.slice(0, start) + '[...]' + text.slice(start + word.length)
        const shuffled = shuffle(question, options)
        result.push({ id: questionId(l.lesson, question), lesson: l.lesson, text: question, options: shuffled, answer: shuffled.indexOf(word), explanation: l.explain(m, text), translation, source, word: options[0] })
    }
    return result
}

if (isMain(import.meta.url)) {
    const items = readFileSync(resolve('raw/vie.txt'), 'utf8').split('\n').filter(Boolean)
        .flatMap((d) => generateQuestions(...d.split('\t')))
    write('work/questions-raw.json', items)
    console.log(`${items.length} câu thô`, Object.groupBy ? Object.fromEntries(Object.entries(Object.groupBy(items, (c) => c.lesson)).map(([k, v]) => [k, v.length])) : '')
}
