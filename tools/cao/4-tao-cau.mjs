// Bước 4: khoét một chỗ trong câu Tatoeba, sinh 3 lựa chọn sai. Luật nào cũng cần dấu hiệu để chỉ một đáp án đúng.
import { readFileSync } from 'node:fs'
import nlp from 'compromise'
import { bam, idCau } from '../../core.js'
import { chayThang, duong, ghi } from './chung.mjs'

// Chỉ nhận động từ trong danh sách này, để "barely" hay danh từ không bị nhầm thành động từ.
const DONG_TU = `accept add agree answer arrive ask bake begin believe borrow break bring build buy call carry catch change
check choose clean climb close come compose cook cost count cry cut dance decide die do draw dream drink drive drop eat enjoy
explain fall feel fight find finish fix fly follow forget get give go grow happen hate have hear help hide hit hold hope hurt
join keep kill know laugh learn leave lend lie like listen live look lose love make marry meet miss move need open pay play
practice prefer promise put rain read remember rent repeat return ride ring run save say see sell send share show sing sit sleep
smile smoke snow speak spend stand start stay steal stop study swim take talk teach tell thank think throw travel try turn
understand use visit wait wake walk want wash watch wear win work worry write`.split(/\s+/)
const DANG = Object.fromEntries(
    DONG_TU.map((g) => {
        const d = nlp(g).tag('Verb').verbs().conjugate()[0] ?? {}
        const ing = SUA_ING()[g] ?? d.Gerund
        return [g, { g, s: d.PresentTense, qk: d.PastTense, ing, pp: SUA_PP()[g] ?? d.Participle ?? d.PastTense }]
    }),
)
function SUA_ING() {
    return { die: 'dying', lie: 'lying', begin: 'beginning', travel: 'travelling' }
}
function SUA_PP() {
    return { get: 'gotten', have: 'had', do: 'done', go: 'gone', be: 'been', come: 'come', run: 'run', begin: 'begun', dream: 'dreamed' }
}
export const bangDongTu = DANG
const theo = (k) => Object.fromEntries(Object.values(DANG).map((d) => [d[k], d]))
const [S, QK, ING, PP] = ['s', 'qk', 'ing', 'pp'].map(theo)

const SO_SANH = Object.fromEntries(
    `old taller:tall younger:young bigger:big smaller:small faster:fast cheaper:cheap easier:easy harder:hard longer:long
shorter:short stronger:strong warmer:warm colder:cold hotter:hot heavier:heavy happier:happy richer:rich smarter:smart older:old
higher:high larger:large busier:busy earlier:early later:late darker:dark lighter:light prettier:pretty thinner:thin nicer:nice`
        .split(/\s+/)
        .filter((x) => x.includes(':'))
        .map((x) => x.split(':')),
)
const NHAT = (er) => er.replace(/r$/, 'st')

const CHU = "(?:I|You|He|She|It|We|They|Tom|Mary|John)"
const NGOI3 = '(?:He|She|It|Tom|Mary|John|My (?:father|mother|brother|sister|wife|husband|boss|friend))'
const THOI = /\b(yesterday|last (?:night|week|month|year|summer|winter|spring|fall|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|ago|in (?:19|20)\d\d)\b/i
const TRO = "(?:can|should|will|must|could|can't|cannot|shouldn't|won't|couldn't)"
const nhoDau = (s) => (/^(Tom|Mary|John)$/.test(s) ? s : s[0].toLowerCase() + s.slice(1))

// tim: nhóm 1 là phần đứng trước chỗ trống, nhóm 2 là từ bị khoét.
const LUAT = [
    { bai: 2, tim: new RegExp(`^(${NGOI3} )(\\w+)(?= \\w)`), dang: S, chon: (d) => [d.s, d.g, d.ing, 'to ' + d.g], vi: (m) => `Chủ ngữ là ${nhoDau(m[1].trim())} nên động từ thêm s hoặc es.` },
    { bai: 6, tim: /\b(didn't )(\w+)/i, dang: DANG, chon: (d) => [d.g, d.qk, d.ing, d.s], vi: () => 'Sau didn’t dùng động từ gốc, vì did đã báo quá khứ.' },
    { bai: 5, can: THOI, tim: new RegExp(`^(${CHU} )(\\w+)\\b`), dang: QK, chon: (d) => [d.qk, d.g, d.s, d.ing], vi: (m, c) => `Có mốc “${c.match(THOI)[0]}” nên dùng quá khứ đơn.` },
    { bai: 9, tim: new RegExp(`\\b(${TRO} )(\\w+)`, 'i'), dang: DANG, bo: ['have', 'need'], chon: (d) => [d.g, 'to ' + d.g, d.ing, d.s], vi: (m) => `Sau ${m[1].trim().toLowerCase()} dùng động từ gốc, không có to.` },
    { bai: 4, tim: /\b((?:want|wants|wanted|need|needs|needed|decided|hope|hopes|promised) )(to \w+)(?= \w)/i, tu: (x) => DANG[x.slice(3)], chon: (d) => ['to ' + d.g, d.g, d.ing, d.qk], vi: (m) => `Sau ${m[1].trim().toLowerCase()} là to + động từ gốc.` },
    { bai: 4, tim: /\b((?:enjoy|enjoys|enjoyed|finished|keeps|kept|avoid) )(\w+ing)\b/i, dang: ING, chon: (d) => [d.ing, d.g, 'to ' + d.g, d.qk], vi: (m) => `Sau ${m[1].trim().toLowerCase()} là động từ thêm ing.` },
    // "is to learn" vẫn có lúc đúng trong văn trang trọng, nên lựa chọn thứ tư là "will learn".
    { bai: 8, tim: new RegExp(`\\b(${CHU}(?: (?:am|is|are|was|were)(?: not)?|'m|'re|'s| isn't| aren't| wasn't) )(\\w+ing)\\b`), dang: ING, chon: (d) => [d.ing, d.g, d.s, 'will ' + d.g], vi: () => 'Có be đứng trước, việc đang diễn ra nên động từ thêm ing.' },
    { bai: 6, tim: /^(.+ )(in|on|at)(?= (?:(?:January|February|March|April|May|June|July|August|September|October|November|December|(?:19|20)\d\d|the (?:morning|afternoon|evening))|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|(?:\d+(?::\d+)?|noon|midnight|night|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) o'clock))\b)/, gioiTu: true, vi: (m) => ({ in: 'Tháng, năm và buổi trong ngày đi với in.', on: 'Thứ và ngày đi với on.', at: 'Giờ đi với at.' })[m[2]] },
    { bai: 12, tim: /\b(\w+ )(\w+er)(?= than\b)/, soSanh: true, vi: () => 'Có than nên dùng dạng so sánh hơn. Từ ngắn thì thêm er.' },
    { bai: 11, can: /\b(for|since|yet|ever|never)\b/, tim: /\b((?:have|has|haven't|hasn't|I've|We've|They've|You've) (?:never |ever |already )?)(\w+)\b/, dang: PP, chon: (d) => [d.pp, d.g, d.ing, d.s], vi: () => 'Sau have, has là dạng thứ ba của động từ.' },
    { bai: 14, can: /\b(will|won't|'ll)\b/, tim: /\b([Ii]f (?:I|you|we|they) )(\w+)\b/, dang: DANG, bo: ['have'], chon: (d) => [d.g, d.s, 'will ' + d.g, d.ing], vi: () => 'Sau if dùng hiện tại đơn, will nằm ở vế kia.' },
    { bai: 14, can: /\b(will|won't|'ll)\b/, tim: /\b([Ii]f (?:he|she|it|Tom|Mary) )(\w+)\b/, dang: S, chon: (d) => [d.s, d.g, 'will ' + d.g, d.ing], vi: () => 'Sau if dùng hiện tại đơn, will nằm ở vế kia.' },
    { bai: 3, tim: /^(There )(is|are)(?= (a|an|two|three|four|five|six|seven|many|several)\b)(?! a (?:lot|few|couple|number))/, co: true, vi: (m) => (m[2] === 'is' ? 'Một thứ thì dùng there is.' : 'Nhiều thứ thì dùng there are.') },
]

/** Trộn cố định theo nội dung câu, nên chạy lại vẫn ra đúng thứ tự cũ. */
const tron = (cau, ds) => [...ds].sort((a, b) => (bam(cau + a) < bam(cau + b) ? -1 : 1))

export function taoCau(en, viet, nguon) {
    const cau = en.replace(/[’‘]/g, "'").trim()
    const ra = []
    for (const l of LUAT) {
        const m = cau.match(l.tim)
        if (!m || (l.can && !l.can.test(cau))) continue
        const tu = m[2]
        let chon
        if (l.gioiTu) chon = [tu, ...['in', 'on', 'at', 'to'].filter((x) => x !== tu)]
        else if (l.co) chon = [tu, ...['is', 'are', 'has', 'have'].filter((x) => x !== tu)]
        else if (l.soSanh) chon = SO_SANH[tu] && !/^more /.test(m[1]) && [tu, SO_SANH[tu], NHAT(tu), 'most ' + SO_SANH[tu]]
        else {
            const d = l.tu ? l.tu(tu) : Object.hasOwn(l.dang, tu) && l.dang[tu]
            chon = d && !l.bo?.includes(d.g) && l.chon(d)
        }
        if (!chon || chon.some((x) => !x) || new Set(chon).size < 4) continue
        const dau = m.index + m[1].length
        const hoi = cau.slice(0, dau) + '[...]' + cau.slice(dau + tu.length)
        const xep = tron(hoi, chon)
        ra.push({ id: idCau(l.bai, hoi), bai: l.bai, cau: hoi, chon: xep, dung: xep.indexOf(tu), giaiThich: l.vi(m, cau), viet, nguon, tu: chon[0] })
    }
    return ra
}

if (chayThang(import.meta.url)) {
    const ds = readFileSync(duong('raw/vie.txt'), 'utf8').split('\n').filter(Boolean)
        .flatMap((d) => taoCau(...d.split('\t')))
    ghi('lam/cau-tho.json', ds)
    console.log(`${ds.length} câu thô`, Object.groupBy ? Object.fromEntries(Object.entries(Object.groupBy(ds, (c) => c.bai)).map(([k, v]) => [k, v.length])) : '')
}
