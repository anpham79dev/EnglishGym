# EnglishGym

Web tĩnh để luyện nói 15 đề trong 12 tuần, từ 4/1 đến 28/3/2027. Không server, không đăng nhập, không bước build. Dữ liệu nằm trong IndexedDB trên máy.

## Chạy

```sh
npx serve -l tcp://localhost:3000   # mở thử trên máy, đừng mở thẳng index.html
node --test tests/core.test.js           # test phần logic
```

Đưa lên Vercel: tạo dự án từ repo này, Framework chọn Other, để trống Build Command và Output Directory.
Ghi âm trên điện thoại cần HTTPS nên phải thử qua bản trên Vercel.

## File

| File | Việc |
| --- | --- |
| `index.html`, `css/style.css` | 4 màn hình và các lớp phủ (nói, ôn câu, gửi Gemini, rảnh tay, cả lịch) |
| `js/app.js` | Trạng thái và nút bấm (Alpine) |
| `js/core.js` | Logic thuần: chọn buổi, lịch ôn, tiến độ, streak, tách kết quả Gemini, lọc câu, so từ, ghép bản sao |
| `js/store.js` | IndexedDB, ghi âm, lưu và mở bản sao, chia sẻ file |
| `js/recorder.js`, `js/voice.js` | Ghi âm. Đọc câu, nói để máy nghe, rảnh tay |
| `js/grammar.js` | 15 thẻ và 60 câu luyện nói |
| `content/schedule.json` | Lịch 84 ngày |
| `content/` | 9 thẻ còn lại (`lessons/`) và câu trắc nghiệm (`questions/`), web chỉ đọc |
| `assets/posters.svg` | Tranh áp phích của 15 đề, tự vẽ. Màu lấy từ `--a`, `--b`, `--c` của tấm đang chứa nó |
| `assets/icons.svg`, `assets/fonts/` | Icon Lucide (ISC), font Lexend và Dela Gothic One (OFL), chép sẵn để chạy khi mất mạng |
| `sw.js` | Lấy từ mạng trước, mất mạng thì dùng bản đã lưu |

## Quy tắc dễ quên

- Tên file, hàm, biến và lớp CSS viết bằng tiếng Anh. Chữ trên màn hình và comment viết bằng tiếng Việt.
- Trạng thái đề, ngày đạt và streak đều tính từ các lần nói (`takes`), không lưu riêng.
- Bỏ một lần nói hay một câu hỏi thì đánh dấu `discarded`, không xoá, để mở bản sao cũ không làm nó hiện lại.
- Mỗi mục có `updatedAt` là lần sửa cuối. Mở bản sao thì mục mới hơn thắng.
- `navigator.share()` phải được gọi ngay trong lần bấm, đừng `await` gì trước nó.
- Thêm file mới cho web thì thêm vào danh sách trong `sw.js` và tăng số của `CACHE` trong file đó.

## Thêm câu trắc nghiệm

Làm trong `tools/crawler`, cài một lần bằng `npm install`.

```sh
node 1-download.mjs          # tải VOA và Tatoeba vào raw/, file có rồi thì bỏ qua
node 2-extract.mjs           # tách bài giảng
node 3-check-cards.mjs       # kiểm thẻ trong content/lessons với bài gốc
node 4-generate.mjs          # tạo câu
node 5-filter.mjs            # lọc
node 6-review.mjs export 5 6 # ghi prompt duyệt cho bài 5 và 6 vào work/review/
node 6-review.mjs import     # đọc các file .answer.txt, câu đạt vào approved.json
node 7-export.mjs            # ghi ra content/
npm test
```

Nguồn: VOA Learning English (phạm vi công cộng) và Tatoeba (CC BY 2.0 France).
