// Bước 2: tách bài giảng từ HTML của VOA.
import { readFileSync } from 'node:fs'
import { load } from 'cheerio'
import { isMain, read, resolve, write } from './shared.mjs'

export function extractLesson(html) {
    const $ = load(html)
    const body = $('#article-content .wsw').first().length ? $('#article-content .wsw').first() : $('.wsw').first()
    // Bỏ khung nhúng, bài liên quan và chỗ bình luận.
    body.find('script, style, figure, iframe, .wsw__embed, .media-block, .media-block-wrap, [class*="embed"]').remove()
    const paragraphs = body
        .find('p, h2, h3, h4, li, blockquote')
        .toArray()
        .map((e) => $(e).text().replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ').trim())
        .filter((s) => s && !/^_+$/.test(s) && !/^(related|forum)\b/i.test(s))
    const marker = paragraphs.findIndex((s) => /words in this story/i.test(s))
    const content = marker < 0 ? paragraphs : paragraphs.slice(0, marker)
    const credit = content.filter((s) => /VOA|Learning English/.test(s) && /wrote|written|adapted|editor|reported/i.test(s)).join(' ')
    return {
        title: $('h1').first().text().trim(),
        link: $('link[rel="canonical"]').attr('href') ?? '',
        date: $('time').first().attr('datetime')?.slice(0, 10) ?? '',
        paragraphs: content,
        newWords: marker < 0 ? [] : paragraphs.slice(marker + 1).filter((s) => /\s[-–—]\s/.test(s)),
        credit,
        wordCount: content.join(' ').split(/\s+/).length,
        // Nội dung của hãng tin khác thì không được dùng lại.
        blocked: /\b(AP|Associated Press|Reuters|AFP)\b/.test(credit),
    }
}

if (isMain(import.meta.url)) {
    const ids = new Set(Object.values(read('sources.json').lessons).flat().map((l) => l.match(/(\d+)\.html$/)[1]))
    let failed = 0
    for (const n of ids) {
        const b = extractLesson(readFileSync(resolve(`raw/${n}.html`), 'utf8'))
        const problem = b.blocked ? 'ghi công hãng tin khác, bỏ' : b.wordCount <= 300 ? `chỉ có ${b.wordCount} từ` : ''
        if (problem) failed++
        console.log(problem ? 'CẢNH BÁO' : 'ok', n, b.wordCount, b.title, problem)
        if (!b.blocked) write(`work/lessons/${n}.json`, b)
    }
    console.log(`${ids.size - failed}/${ids.size} bài đạt`)
}
