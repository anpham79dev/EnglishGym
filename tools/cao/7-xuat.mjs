// Bước 7: ghi câu đã duyệt ra kho/. Bài chưa có câu thì ghi mảng rỗng để web khỏi báo thiếu file.
import { chayThang, doc, ghi, hai } from './chung.mjs'

export const xuat = (ds, bai) =>
    ds.filter((c) => c.bai === bai).map(({ id, cau, chon, dung, giaiThich, viet, nguon }) => ({ id, bai, cau, chon, dung, giaiThich, viet, nguon }))

if (chayThang(import.meta.url)) {
    const ds = doc('da-duyet.json', [])
    for (let n = 1; n <= 24; n++) ghi(`../../kho/cau/${hai(n)}.json`, xuat(ds, n))
    ghi('../../kho/nguon.txt', `Bài giảng: VOA Learning English (learningenglish.voanews.com), phạm vi công cộng.
Câu bài tập: Tatoeba (tatoeba.org), CC BY 2.0 France, qua ManyThings (www.manythings.org/anki). Tác giả từng câu nằm ở trường "nguon".
`)
    console.log(`Đã xuất ${ds.length} câu`)
}
