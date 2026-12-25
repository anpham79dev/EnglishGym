// Bước 5: máy lọc. Mỗi bài giữ tối đa 40 câu, ưu tiên câu ngắn.
import { chayThang, doc, ghi } from './chung.mjs'

const CAM = /\b(sex\w*|naked|nude|rap(?:e|ed|ist)|kiss\w*|breasts?|virgin|prostitut\w*|gay|lesbian|kill\w*|murder\w*|suicide|dead|die[ds]?|dying|blood\w*|guns?|shoot\w*|shot|bombs?|weapons?|stab\w*|hang(?:ed)?|torture\w*|hit|beat\w*|drunk|drugs?|cocaine|damn|hell|shit|fuck\w*|bitch|bastard|ass|idiots?|stupid|hitler|nazi\w*|terroris\w*|steal\w*|stole)\b/i
const CAM_VI = /(tình dục|làm tình|khỏa thân|khoả thân|hiếp|giết|tự tử|tự sát|chết|máu|súng|bom |đâm |đánh đập|ma túy|ma tuý|mẹ kiếp|chó đẻ|đồ ngu|ngu ngốc|khốn|địt|đụ|cứt|say rượu)/i

export function loc(ds) {
    const thay = new Set()
    const dem = {}
    const ra = {}
    for (const c of [...ds].sort((a, b) => a.cau.length - b.cau.length || (a.id < b.id ? -1 : 1))) {
        const day = c.cau.replace('[...]', c.chon[c.dung])
        const tu = day.split(/\s+/)
        const goc = c.bai + ' ' + c.tu
        if (tu.length < 4 || tu.length > 12 || tu.some((t) => t.replace(/\W/g, '').length > 11)) continue
        if (new Set(c.chon).size !== 4 || thay.has(c.id)) continue
        if (CAM.test(day) || CAM_VI.test(c.viet)) continue
        // Bài 3 và giới từ chỉ có vài đáp án, nên không giới hạn số lần lặp.
        const lapDuoc = /^(is|are|in|on|at)$/.test(c.tu)
        if ((!lapDuoc && dem[goc] >= 3) || ra[c.bai]?.length >= 40) continue
        thay.add(c.id)
        dem[goc] = (dem[goc] ?? 0) + 1
        ;(ra[c.bai] ??= []).push(c)
    }
    return ra
}

if (chayThang(import.meta.url)) {
    const ra = loc(doc('lam/cau-tho.json'))
    ghi('lam/cau-loc.json', ra)
    console.log(Object.fromEntries(Object.entries(ra).map(([k, v]) => [k, v.length])))
}
