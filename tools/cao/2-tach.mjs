// Bước 2: tách bài giảng từ HTML của VOA.
import { readFileSync } from 'node:fs'
import { load } from 'cheerio'
import { chayThang, doc, duong, ghi } from './chung.mjs'

export function tachBai(html) {
    const $ = load(html)
    const than = $('#article-content .wsw').first().length ? $('#article-content .wsw').first() : $('.wsw').first()
    // Bỏ khung nhúng, bài liên quan và chỗ bình luận.
    than.find('script, style, figure, iframe, .wsw__embed, .media-block, .media-block-wrap, [class*="embed"]').remove()
    const doan = than
        .find('p, h2, h3, h4, li, blockquote')
        .toArray()
        .map((e) => $(e).text().replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ').trim())
        .filter((s) => s && !/^_+$/.test(s) && !/^(related|forum)\b/i.test(s))
    const moc = doan.findIndex((s) => /words in this story/i.test(s))
    const bai = moc < 0 ? doan : doan.slice(0, moc)
    const ghiCong = bai.filter((s) => /VOA|Learning English/.test(s) && /wrote|written|adapted|editor|reported/i.test(s)).join(' ')
    return {
        tieuDe: $('h1').first().text().trim(),
        link: $('link[rel="canonical"]').attr('href') ?? '',
        ngay: $('time').first().attr('datetime')?.slice(0, 10) ?? '',
        doan: bai,
        tuMoi: moc < 0 ? [] : doan.slice(moc + 1).filter((s) => /\s[-–—]\s/.test(s)),
        ghiCong,
        soTu: bai.join(' ').split(/\s+/).length,
        // Nội dung của hãng tin khác thì không được dùng lại.
        cam: /\b(AP|Associated Press|Reuters|AFP)\b/.test(ghiCong),
    }
}

if (chayThang(import.meta.url)) {
    const so = new Set(Object.values(doc('nguon.json').bai).flat().map((l) => l.match(/(\d+)\.html$/)[1]))
    let hong = 0
    for (const n of so) {
        const b = tachBai(readFileSync(duong(`raw/${n}.html`), 'utf8'))
        const loi = b.cam ? 'ghi công hãng tin khác, bỏ' : b.soTu <= 300 ? `chỉ có ${b.soTu} từ` : ''
        if (loi) hong++
        console.log(loi ? 'CẢNH BÁO' : 'ok', n, b.soTu, b.tieuDe, loi)
        if (!b.cam) ghi(`lam/bai/${n}.json`, b)
    }
    console.log(`${so.size - hong}/${so.size} bài đạt`)
}
