// Bước 7: ghi câu đã duyệt ra content/. Bài chưa có câu thì ghi mảng rỗng để web khỏi báo thiếu file.
import { isMain, pad, read, write } from './shared.mjs'

export const exportQuestions = (questions, lesson) =>
    questions.filter((c) => c.lesson === lesson).map(({ id, text, options, answer, explanation, translation, source }) => ({ id, lesson, text, options, answer, explanation, translation, source }))

if (isMain(import.meta.url)) {
    const questions = read('approved.json', [])
    for (let n = 1; n <= 24; n++) write(`../../content/questions/${pad(n)}.json`, exportQuestions(questions, n))
    write('../../content/credits.txt', `Bài giảng: VOA Learning English (learningenglish.voanews.com), phạm vi công cộng.
Câu bài tập: Tatoeba (tatoeba.org), CC BY 2.0 France, qua ManyThings (www.manythings.org/anki). Tác giả từng câu nằm ở trường "source".
`)
    console.log(`Đã xuất ${questions.length} câu`)
}
