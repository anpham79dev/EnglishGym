// Bước 5: máy lọc. Mỗi bài giữ tối đa 40 câu, ưu tiên câu ngắn.
import { isMain, read, write } from './shared.mjs'

const BANNED = /\b(sex\w*|naked|nude|rap(?:e|ed|ist)|kiss\w*|breasts?|virgin|prostitut\w*|gay|lesbian|kill\w*|murder\w*|suicide|dead|die[ds]?|dying|blood\w*|guns?|shoot\w*|shot|bombs?|weapons?|stab\w*|hang(?:ed)?|torture\w*|hit|beat\w*|drunk|drugs?|cocaine|damn|hell|shit|fuck\w*|bitch|bastard|ass|idiots?|stupid|hitler|nazi\w*|terroris\w*|steal\w*|stole)\b/i
const BANNED_VI = /(tình dục|làm tình|khỏa thân|khoả thân|hiếp|giết|tự tử|tự sát|chết|máu|súng|bom |đâm |đánh đập|ma túy|ma tuý|mẹ kiếp|chó đẻ|đồ ngu|ngu ngốc|khốn|địt|đụ|cứt|say rượu)/i

export function filterQuestions(questions) {
    const seen = new Set()
    const counts = {}
    const result = {}
    for (const c of [...questions].sort((a, b) => a.text.length - b.text.length || (a.id < b.id ? -1 : 1))) {
        const full = c.text.replace('[...]', c.options[c.answer])
        const words = full.split(/\s+/)
        const key = c.lesson + ' ' + c.word
        if (words.length < 4 || words.length > 12 || words.some((t) => t.replace(/\W/g, '').length > 11)) continue
        if (new Set(c.options).size !== 4 || seen.has(c.id)) continue
        if (BANNED.test(full) || BANNED_VI.test(c.translation)) continue
        // Bài 3 và giới từ chỉ có vài đáp án, nên không giới hạn số lần lặp.
        const repeatable = /^(is|are|in|on|at)$/.test(c.word)
        if ((!repeatable && counts[key] >= 3) || result[c.lesson]?.length >= 40) continue
        seen.add(c.id)
        counts[key] = (counts[key] ?? 0) + 1
        ;(result[c.lesson] ??= []).push(c)
    }
    return result
}

if (isMain(import.meta.url)) {
    const result = filterQuestions(read('work/questions-raw.json'))
    write('work/questions-filtered.json', result)
    console.log(Object.fromEntries(Object.entries(result).map(([k, v]) => [k, v.length])))
}
