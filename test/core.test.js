const { test } = require('node:test'), assert = require('node:assert/strict'), C = require('../core.js');
const O = { maxChars: 42, maxLines: 2 }, D = { maxChars: 20, maxLines: 2 }, cue = (start, end, text, i) => ({ start, end, text, o: [i || 0, i || 0] });
const one = (text, o, ms) => C.resplit([cue(0, ms || 6000, text)], Object.assign({}, O, o)).cues, flat = (l) => l.map((c) => C.flat(c.text)).join(' ');
const whole = (cues, phrase) => cues.some((c) => c.text.split('\n').some((l) => l.includes(phrase)));

test('đọc .srt thường, CRLF và BOM', () => {
  const r = C.parse('\uFEFF1\r\n00:00:01,000 --> 00:00:02,500\r\nXin chào\r\ncác bạn\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nTạm biệt\r\n');
  assert.equal(r.cues.length, 2); assert.deepEqual([r.cues[0].start, r.cues[0].end, r.cues[0].text], [1000, 2500, 'Xin chào\ncác bạn']); assert.equal(r.format, 'srt');
});
test('thiếu số thứ tự, thiếu dòng trống, millis dùng dấu chấm hoặc thiếu số 0', () => {
  const r = C.parse('00:00:01.5 --> 00:00:02.25\nMột\n00:00:03.000 --> 00:00:04.000\nHai\n3\n1:02:05,1 --> 1:02:06\nBa');
  assert.deepEqual(r.cues.map((c) => c.start), [1500, 3000, 3725100]); assert.equal(r.cues[0].end, 2250); assert.equal(r.cues[0].text, 'Một');
});
test('câu chỉ gồm một con số không bị nhầm là số thứ tự', () => {
  const r = C.parse('1\n00:00:01,000 --> 00:00:02,000\nNăm\n2024\n\n2\n00:00:03,000 --> 00:00:04,000\nHết');
  assert.equal(r.cues[0].text, 'Năm\n2024'); assert.equal(r.cues[1].text, 'Hết');
});
test('.vtt: bỏ NOTE và STYLE, giữ vị trí, giải mã ký tự, ghi lại đọc được', () => {
  const r = C.parse('WEBVTT\n\nSTYLE\n::cue{color:red}\n\nNOTE ghi chú\n\nmo-dau\n00:01.000 --> 00:03.000 align:start position:10%\nTom &amp; Jerry &lt;3\n\n00:04.000 --> 00:05.000\nHai');
  assert.equal(r.format, 'vtt'); assert.equal(r.cues.length, 2); assert.equal(r.cues[0].text, 'Tom & Jerry <3'); assert.equal(r.cues[0].set, 'align:start position:10%');
  const s = C.serialize(r.cues, 'vtt'); assert.match(s, /^WEBVTT\n\n1\n00:00:01\.000 --> 00:00:03\.000 align:start position:10%\nTom &amp; Jerry &lt;3\n/); assert.equal(C.parse(s).cues[0].text, 'Tom & Jerry <3');
});
test('ghi .srt đánh lại số, CRLF, BOM; .txt mỗi câu một dòng', () => {
  const c = [cue(0, 1000, 'Một\nhai'), cue(3661001, 3662000, 'Ba')]; assert.equal(C.serialize(c, 'srt'), '1\n00:00:00,000 --> 00:00:01,000\nMột hai\n\n2\n01:01:01,001 --> 01:01:02,000\nBa\n'.replace('Một hai', 'Một\nhai'));
  assert.ok(C.serialize(c, 'srt', { bom: true, crlf: true }).startsWith('\uFEFF1\r\n')); assert.equal(C.serialize(c, 'txt'), 'Một hai\nBa\n');
});
test('tệp rác cho 0 câu, không ném lỗi', () => { for (const s of ['', 'abc', '{"a":1}', '\u0000\u0001', '-->']) assert.equal(C.parse(s).cues.length, 0); });
test('giải mã UTF-16 và UTF-8', () => {
  const s = 'Đường phố', b = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(s, 'utf16le')]); assert.equal(C.decode(new Uint8Array(b)).replace('\uFEFF', ''), s); assert.equal(C.decode(new TextEncoder().encode(s)), s);
});
test('không tách từ ghép, tên riêng, số kèm đơn vị ở mọi khổ từ 12 ký tự', () => {
  const s = 'Hôm nay chúng tôi đến thành phố Huế để kinh doanh với số vốn 720 triệu rồi đi qua Thừa Thiên Huế và Đà Nẵng';
  for (let m = 17; m <= 50; m++) { const r = one(s, { maxChars: m }, 20000); assert.equal(flat(r), s); for (const p of ['thành phố', 'kinh doanh', '720 triệu', 'Thừa Thiên Huế', 'Đà Nẵng', 'chúng tôi']) assert.ok(whole(r, p), `${p} bị tách ở khổ ${m}`); for (const c of r) { assert.ok(c.text.split('\n').length <= 2); for (const l of c.text.split('\n')) assert.ok(l.length <= m, l); } }
});
test('ví dụ trong README', () => {
  const src = '1\n00:00:01,000 --> 00:00:05,900\nChúng tôi đến thành\nphố Huế vào một sáng tháng mười\nhai mưa phùn.\n'; const r = C.fixAll(C.parse(src).cues, O); assert.equal(C.serialize(r.cues, 'srt'), '1\n00:00:01,000 --> 00:00:05,900\nChúng tôi đến thành phố Huế\nvào một sáng tháng mười hai mưa phùn.\n');
  const d = C.fixAll(C.parse(src).cues, D); assert.deepEqual(d.cues.map((c) => c.text), ['Chúng tôi\nđến thành phố Huế', 'vào một sáng\ntháng mười hai', 'mưa phùn.']);
});
test('từ ghép bị cắt sang câu sau được nối lại, giờ hai đầu giữ nguyên', () => {
  const a = [cue(1000, 3000, 'tám cái bàn gỗ kê sát vỉa', 0), cue(3000, 5000, 'hè dưới gốc phượng già', 1)]; assert.equal(C.analyze(a, { ...O, cps: 17, keep: [] }).sum.cut, 1);
  const r = C.resplit(a, O).cues; assert.ok(whole(r, 'vỉa hè')); assert.equal(r[0].start, 1000); assert.equal(r[r.length - 1].end, 5000);
});
test('chữ hoa mở câu mới không bị nối nhầm vào tên riêng ở câu trước', () => {
  const a = [cue(0, 3000, 'Tôi ở thành phố Huế', 0), cue(3000, 6000, 'Rất vui được gặp các bạn hôm nay', 1), cue(6000, 9000, 'Quán này ở Đà Nẵng', 2), cue(9000, 12000, 'Sáng nay trời đẹp', 3), cue(12000, 14000, 'mọi người khen đẹp', 4), cue(14000, 16000, 'Trời lại đổ mưa', 5)]; assert.deepEqual(C.resplit(a, O).cues.map((c) => c.text), a.map((c) => c.text)); assert.equal(C.analyze(a, { ...O, cps: 17, keep: [] }).sum.cut, 0);
});
test('danh sách không tách của người dùng được ưu tiên', () => {
  const s = 'Bữa sáng của tôi có một bát mắm tép chưng nóng'; const k = 'bát mắm tép chưng'; for (let m = 17; m < 40; m++) assert.ok(whole(one(s, { maxChars: m, keep: ['Bát  mắm tép CHƯNG'] }), k), 'khổ ' + m);
});
test('cụm dài hơn cả dòng thì buộc phải chia, không treo', () => {
  const r = one('trí tuệ nhân tạo', { maxChars: 9 }); assert.equal(flat(r), 'trí tuệ nhân tạo'); for (const c of r) for (const l of c.text.split('\n')) assert.ok(l.length <= 9);
  assert.equal(flat(one('https://vi.du/mot-dia-chi-rat-dai-khong-co-dau-cach-nao-ca', { maxChars: 12 })), 'https://vi.du/mot-dia-chi-rat-dai-khong-co-dau-cach-nao-ca');
});
test('không để từ nối đứng cuối dòng khi còn chỗ khác, và ngắt sau dấu câu', () => {
  assert.equal(C.wrap('Trời tối dần, quán lại bắt đầu đông khách và rất vui', { maxChars: 42 }).split('\n').length, 2); for (const l of C.wrap('Món quà này là của người bạn thân nhất của tôi gửi', { maxChars: 30 }).split('\n').slice(0, -1)) assert.doesNotMatch(l, /(^| )(của|là|và)$/);
  assert.equal(C.wrap('Con gái cô học công nghệ thông tin, đang làm trang web cho quán.', O), 'Con gái cô học công nghệ thông tin,\nđang làm trang web cho quán.');
});
test('hội thoại hai người giữ mỗi lượt một dòng', () => {
  const s = '- Một tô bao nhiêu vậy cô?\n- Ba mươi lăm nghìn.'; assert.equal(one(s)[0].text, s); assert.equal(one('- Đi đâu đấy? - Đi chợ.')[0].text, '- Đi đâu đấy?\n- Đi chợ.'); assert.ok(one(s, D).every((c) => c.text !== '-'));
});
test('chia câu dài: giờ chia theo số tiếng, liền mạch, không đổi hai đầu', () => {
  const r = C.resplit([cue(2000, 12000, 'một hai ba bốn, năm sáu bảy tám, chín mười một hai, ba bốn năm sáu')], { maxChars: 18, maxLines: 1 }).cues; assert.ok(r.length >= 3); assert.equal(r[0].start, 2000); assert.equal(r[r.length - 1].end, 12000); for (let i = 1; i < r.length; i++) assert.equal(r[i].start, r[i - 1].end);
  const n = C.flat(r[0].text).split(' ').length, tot = flat(r).split(' ').length; assert.ok(Math.abs(r[0].end - r[0].start - (10000 * n) / tot) < 5);
});
test('bấm lần hai không đổi chữ; dọc rồi quay về ngang ra đúng như sửa ngang từ đầu', () => {
  const src = [cue(0, 4000, 'Đường phố vắng, chỉ có mấy gánh bún\nbò vừa nhóm bếp bên bờ sông', 0), cue(4200, 9000, 'Khách quen kể với nhau, rồi khách du\nlịch tìm tới, đông nhất là dịp Tết Nguyên đán.', 1)], T = (r) => r.cues.map((c) => c.text);
  const h = C.fixAll(src, O), v = C.fixAll(src, D); assert.deepEqual(T(C.fixAll(h.cues, O)), T(h)); assert.deepEqual(T(C.fixAll(v.cues, D)), T(v)); assert.deepEqual(T(C.fixAll(v.cues, O)), T(h));
});
test('gộp câu quá ngắn chưa trọn ý, giữ riêng câu đã trọn ý', () => {
  assert.equal(C.resplit([cue(0, 500, 'Quán của', 0), cue(500, 2500, 'cô nhỏ thôi', 1)], O).cues.length, 1); assert.equal(C.resplit([cue(0, 2000, 'Con đi nhé.', 0), cue(3000, 3500, 'Vâng.', 1), cue(5000, 7000, 'Cô quay vào trong nhà.', 2)], O).cues.length, 3);
});
test('câu khóa và chỗ người dùng tự ngắt không bị động tới', () => {
  const l = { ...cue(0, 3000, 'đến thành\nphố', 0), lock: true }; assert.equal(C.fixAll([l], O).cues[0].text, 'đến thành\nphố'); const b = [cue(0, 1000, 'tôi ở thành', 0), { ...cue(1000, 2000, 'phố Huế', 0), brk: true }]; assert.equal(C.resplit(b, O).cues.length, 2);
});
test('thẻ <i> bắc qua chỗ chia câu vẫn đủ đóng mở', () => { const r = one('<i>Để mở được quán này, cô đã vay 720 triệu đồng của người thân và ngân hàng.</i>', D); assert.ok(r.length > 1); for (const c of r) assert.match(c.text, /^<i>[\s\S]+<\/i>$/); });
test('tốc độ đọc và ngưỡng', () => { const c = cue(0, 1000, 'x'.repeat(10) + '\n' + 'x'.repeat(7)); assert.equal(C.cps(c), 18); assert.equal(C.analyze([c], { ...O, cps: 17, keep: [] }).sum.fast, 1); assert.equal(C.analyze([c], { ...O, cps: 18, keep: [] }).sum.fast, 0); assert.equal(C.cps(cue(5, 5, 'a')), Infinity); });
test('sửa giờ: hết chồng, đủ hở, không câu nào âm, kể cả dữ liệu lộn xộn', () => {
  let x = 7; const rnd = (n) => (x = (x * 1103515245 + 12345) % 2147483648) % n; for (let k = 0; k < 60; k++) { const c = Array.from({ length: 40 }, (_, i) => { const s = rnd(20000); return cue(s, s + rnd(3000) - 300, 'câu thử số ' + i, i); }), r = C.fixTiming(c, { gap: 80, minDur: 500 }); assert.equal(r.length, 40); for (let i = 0; i < 40; i++) { assert.ok(r[i].end > r[i].start && r[i].start >= 0); if (i) assert.ok(r[i].start - r[i - 1].end >= 80, `${r[i - 1].end} ${r[i].start}`); } }
});
test('câu đọc nhanh được kéo dài khi phía sau còn trống', () => { const r = C.fixTiming([cue(0, 1000, 'x'.repeat(34)), cue(5000, 6000, 'hết')], { cps: 17, gap: 80 }); assert.equal(r[0].end, 2000); assert.equal(r[1].start, 5000); });
test('dời giờ, đổi khung hình, khớp hai mốc', () => {
  const c = [cue(1000, 2000, 'a'), cue(100000, 101000, 'b')]; assert.deepEqual(C.shift(c, 500, 1).map((q) => q.start), [1000, 100500]); assert.equal(C.shift(c, -1500)[0].start, 0); assert.ok(C.shift(c, -1500)[0].end > 0);
  assert.equal(C.stretchFps(c, 25, 24000 / 1001)[1].start, 104271); const s = C.syncTwo(c, 1000, 2000, 100000, 200000); assert.deepEqual(s.map((q) => q.start), [2000, 200000]); assert.throws(() => C.syncTwo(c, 1, 5, 1, 9)); assert.throws(() => C.syncTwo(c, 1, 9, 5, 2));
});
test('dấu thanh kiểu cũ và mới, không đụng hoàn, quý, hoài', () => {
  assert.equal(C.tone('hòa thủy KHỎE Òa tòa', 'moi'), 'hoà thuỷ KHOẺ Oà toà'); assert.equal(C.tone('hoà thuỷ khoẻ', 'cu'), 'hòa thủy khỏe'); for (const m of ['cu', 'moi']) assert.equal(C.tone('hoàn quý hoài khuỷu ngoáy', m), 'hoàn quý hoài khuỷu ngoáy'); assert.equal(C.tone('hòa'.normalize('NFD'), 'cu'), 'hòa');
  assert.ok(C.units('văn hoá').length === 1 && C.units('văn hóa').length === 1);
});
test('bỏ thẻ, nốt nhạc, chú thích nhạc; câu chỉ có nhạc bị xóa', () => { assert.equal(C.clean('<i>Chào</i> {\\an8}bạn<br>♪ la la ♪ [Nhạc nền]'), 'Chào bạn\nla la'); assert.equal(C.clean('2 < 3 và 5 > 4'), '2 < 3 và 5 > 4'); const r = C.fixAll([cue(0, 900, '♪ [Nhạc] ♪', 0), cue(1000, 3000, 'Xin chào', 1)], O); assert.equal(r.cues.length, 1); assert.equal(r.removed, 1); });
test('tìm và thay: xuyên dòng, trọn từ, ký tự đặc biệt, $ không bị hiểu lầm', () => {
  const c = [cue(0, 1, 'ăn cơm\ntấm ở (Huế)'), cue(2, 3, 'Ăn năn')]; assert.equal(C.countFind(c, 'cơm tấm').hits, 1); assert.equal(C.countFind(c, 'ăn').hits, 3); assert.equal(C.countFind(c, 'ăn', { whole: true }).hits, 2); assert.equal(C.countFind(c, 'ăn', { cs: true, whole: true }).hits, 1); assert.equal(C.replaceAll(c, '(Huế)', '$& $1').cues[0].text, 'ăn cơm\ntấm ở $& $1'); const r = C.replaceAll(c, 'ăn năn', ''); assert.equal(r.cues.length, 1); assert.equal(r.removed, 1);
});
test('đọc giờ gõ tay', () => { assert.equal(C.parseTime('1:02,5'), 62500); assert.equal(C.parseTime('62.5'), 62500); assert.equal(C.parseTime('00:01:02,500'), 62500); assert.equal(C.parseTime('abc'), null); assert.equal(C.parseTime(''), null); });
test('chỉ có lời thì tạo được giờ tạm; bản lưu hỏng bị lọc', () => { const r = C.fromPlain('Một\n\nHai', 14); assert.equal(r.length, 2); assert.ok(r[1].start > r[0].end); assert.equal(C.safeCues('x'), null); assert.equal(C.safeCues([null, { start: 'a' }, { start: 0, end: 5, text: 'ok' }, { start: -1, end: 5, text: 'no' }]).length, 1); });
test('5.000 câu xử lý trong vài giây', () => { const S = ['Chúng tôi đến thành phố Huế vào một buổi sáng tháng mười hai trời mưa phùn', 'Cô Nguyễn Thị Mai mở quán bún bò với số vốn 720 triệu đồng vào năm 2024'], c = Array.from({ length: 5000 }, (_, i) => cue(i * 3000, i * 3000 + 2900, S[i % 2] + ' ' + i, i)), t = Date.now(), r = C.fixAll(c, D); C.analyze(r.cues, { ...D, cps: 17, keep: [] }); assert.ok(r.cues.length > 5000); assert.ok(Date.now() - t < 40000, Date.now() - t + ' ms'); });
