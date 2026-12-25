# EnglishGym

Web tĩnh để luyện nói 15 đề trong 12 tuần, từ 4/1 đến 28/3/2027. Không server, không đăng nhập, không bước build. Dữ liệu nằm trong IndexedDB trên máy.

## Chạy

```sh
npx serve -l tcp://localhost:3000   # mở thử trên máy, đừng mở thẳng index.html
node --test core.test.js           # test phần logic
```

Đưa lên Vercel: tạo dự án từ repo này, Framework chọn Other, để trống Build Command và Output Directory.
Ghi âm trên điện thoại cần HTTPS nên phải thử qua bản trên Vercel.

## File

| File | Việc |
| --- | --- |
| `index.html`, `style.css` | 4 màn hình và các lớp phủ (nói, ôn câu, gửi Gemini, rảnh tay, cả lịch) |
| `app.js` | Trạng thái và nút bấm (Alpine) |
| `core.js` | Logic thuần: chọn buổi, lịch ôn, tiến độ, streak, tách kết quả Gemini, lọc câu, so từ, ghép bản sao |
| `store.js` | IndexedDB, ghi âm, lưu và mở bản sao, chia sẻ file |
| `recorder.js`, `voice.js` | Ghi âm. Đọc câu, nói để máy nghe, rảnh tay |
| `grammar.js` | 15 thẻ và 60 câu luyện nói |
| `lich.json` | Lịch 84 ngày |
| `kho/` | 9 thẻ còn lại (`bai/`) và câu trắc nghiệm (`cau/`), web chỉ đọc |
| `tranh.svg` | Tranh áp phích của 15 đề, tự vẽ. Màu lấy từ `--a`, `--b`, `--c` của tấm đang chứa nó |
| `icons.svg`, `font/` | Icon Lucide (ISC), font Lexend và Dela Gothic One (OFL), chép sẵn để chạy khi mất mạng |
| `sw.js` | Lấy từ mạng trước, mất mạng thì dùng bản đã lưu |

## Quy tắc dễ quên

- Trạng thái đề, ngày đạt và streak đều tính từ các lần nói (`take`), không lưu riêng.
- Bỏ một lần nói hay một câu hỏi thì đánh dấu `daBo`, không xoá, để mở bản sao cũ không làm nó hiện lại.
- Mỗi mục có `sua` là lần sửa cuối. Mở bản sao thì mục mới hơn thắng.
- `navigator.share()` phải được gọi ngay trong lần bấm, đừng `await` gì trước nó.
- Thêm file mới cho web thì thêm vào danh sách trong `sw.js` và tăng số của tên kho trong file đó.

## Thêm câu trắc nghiệm

Làm trong `tools/cao`, cài một lần bằng `npm install`.

```sh
node 1-tai.mjs               # tải VOA và Tatoeba vào raw/, file có rồi thì bỏ qua
node 2-tach.mjs              # tách bài giảng
node 3-kiem-the.mjs          # kiểm thẻ trong kho/bai với bài gốc
node 4-tao-cau.mjs           # tạo câu
node 5-loc.mjs               # lọc
node 6-duyet.mjs xuat 5 6    # ghi prompt duyệt cho bài 5 và 6 vào lam/duyet/
node 6-duyet.mjs doc         # đọc các file .tra.txt, câu đạt vào da-duyet.json
node 7-xuat.mjs              # ghi ra kho/
npm test
```

Nguồn: VOA Learning English (phạm vi công cộng) và Tatoeba (CC BY 2.0 France).
