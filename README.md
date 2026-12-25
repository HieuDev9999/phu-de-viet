# Phụ Đề Việt

Công cụ sửa phụ đề .srt và .vtt cho người dựng video bằng CapCut, Premiere: chia lại dòng mà không cắt đôi từ ghép tiếng Việt. Chạy ngay trong trình duyệt, không cần cài đặt, không cần tài khoản.

![Màn hình Phụ Đề Việt với tệp mẫu](docs/man-hinh.jpg)

## Làm được gì

- Chia lại dòng và câu theo khổ ngang 16:9 (42 ký tự, 2 dòng), khổ dọc 9:16 (18 đến 22 ký tự, 1 hoặc 2 dòng) hoặc số bạn tự đặt.
- Giữ liền từ ghép ("thành phố", "kinh doanh"), tên riêng viết hoa ("Thừa Thiên Huế") và số kèm đơn vị ("720 triệu"). Có sẵn hơn 41 nghìn từ, bạn thêm được cụm của riêng mình.
- Nối lại từ bị cắt sang câu sau, ví dụ câu trước hết ở "vỉa", câu sau bắt đầu bằng "hè".
- Chia câu dài thành nhiều câu, giờ chia theo số tiếng. Gộp câu quá ngắn.
- Báo câu đọc không kịp theo số ký tự mỗi giây. Ngưỡng mặc định là 17, đổi được.
- Gỡ chồng giờ, giữ khoảng hở và độ dài tối thiểu, dời giờ, đổi tốc độ khung hình, khớp giờ theo hai câu mốc.
- Tìm và thay, đổi "hòa" sang "hoà" hoặc ngược lại, đưa chữ về Unicode dựng sẵn, bỏ thẻ HTML và nốt nhạc.
- Sửa từng câu ngay trong danh sách, hoàn tác và làm lại, giữ một nút để xem bản gốc.
- Mở nhiều tệp cùng lúc, sửa cả loạt, tải về từng tệp hoặc một tệp .zip.

## Dùng ngay

1. Tải tệp `dist/phu-de-viet.html`.
2. Mở bằng Chrome, Edge, Firefox hoặc Safari bản mới.
3. Thả tệp phụ đề vào, chọn khổ, bấm "Sửa cả tệp", rồi bấm "Tải về".

## Ví dụ

Đưa vào:

```
1
00:00:01,000 --> 00:00:05,900
Chúng tôi đến thành
phố Huế vào một sáng tháng mười
hai mưa phùn.
```

Khổ ngang cho ra:

```
1
00:00:01,000 --> 00:00:05,900
Chúng tôi đến thành phố Huế
vào một sáng tháng mười hai mưa phùn.
```

Khổ dọc 20 ký tự cho ra ba câu: "Chúng tôi / đến thành phố Huế", "vào một sáng / tháng mười hai", "mưa phùn." Ví dụ này nằm trong bộ kiểm thử.

## Giới hạn

- Công cụ ghép từ theo danh sách và quy tắc, không hiểu nghĩa. Câu mơ hồ có thể ghép sai. Từ mới hoặc thuật ngữ thì bạn tự thêm vào mục "Không tách".
- Giờ của câu được chia ra là ước lượng theo số tiếng, không nghe âm thanh. Nên chiếu thử với video trước khi đăng.
- Cụm dài hơn cả một dòng thì vẫn phải ngắt.
- Không mở video, không nhận dạng giọng nói, không dịch. Không đọc .ass.
- Màu và vị trí riêng của .vtt chỉ giữ ở mức cơ bản. Khối STYLE và NOTE bị bỏ khi ghi lại.

## Dữ liệu và riêng tư

Mọi việc diễn ra trên máy bạn. Trang không gửi tệp đi đâu và không có mã theo dõi. Bản đang làm được nhớ trong trình duyệt. Muốn chắc hơn thì bấm "Tải về" rồi "Sao lưu".

## Cho người viết code

```
index.html, style.css   giao diện
app.js                  nối giao diện với phần xử lý
core.js                 đọc, ghi, tách từ, chia dòng, sửa giờ (không đụng DOM, chạy được trong Node)
data.js                 danh sách từ ghép, tạo bằng npm run words
tools/                  mã tạo data.js và danh sách bổ sung them.txt
lib/                    motion.js, xlsx-lite.js (chỉ dùng phần ghi .zip)
test/                   kiểm thử phần xử lý và giao diện
```

```
npm install
npm test
npm run build
```

Dùng lại phần xử lý trong Node:

```js
const C = require('./core.js');
C.wrap('Khách du lịch tìm tới thành phố Huế', { maxChars: 20 });
```

## Cách dự án này có thể kiếm tiền

Không có gì bảo đảm là sẽ có thu nhập. Giấy phép MIT cho phép người khác chép và bán lại.

- Nhận sửa phụ đề theo tập cho kênh YouTube, TikTok, dùng công cụ này để làm nhanh hơn.
- Nhận cài và chỉnh riêng cho nhóm dựng phim: khổ chữ, danh sách tên riêng, quy tắc của từng kênh.
- Bán một bản mở rộng riêng, không nằm trong kho này. Ví dụ: tiện ích cho Premiere hoặc xử lý cả thư mục bằng dòng lệnh.
- Bán bộ từ theo ngành như y tế, luật, game, kèm cập nhật.

## Giấy phép

Mã nguồn theo giấy phép MIT, xem `LICENSE`.

- Danh sách từ: rút gọn từ [@vntk/dictionary](https://github.com/vntk/dictionary), MIT, Copyright (c) 2017 Vietnamese Natural Language Processing (VNTK). Toàn văn ở `lib/LICENSE-vntk-dictionary.txt`.
- Phông chữ Archivo theo giấy phép SIL Open Font License, xem `fonts/LICENSE-archivo.txt`.

## English

Phụ Đề Việt is an offline, single-file subtitle fixer for Vietnamese. It re-splits .srt/.vtt lines and cues without breaking multi-syllable words, names or numbers with units, using a bundled word list, a shortest-path segmenter and dynamic programming for break points. It also flags cues that are too fast to read, repairs timing, handles batches and exports .srt, .vtt and .txt. Open `dist/phu-de-viet.html` in a modern browser. Nothing is uploaded. Run `npm install`, `npm test`, `npm run build` to work on it. MIT licensed. Word segmentation is list-based, so ambiguous phrases can be grouped wrongly, and split timings are estimates.
