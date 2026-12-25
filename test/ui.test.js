const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { load } = require('./dom.cjs'), dir = path.join(__dirname, '..'), C = require('../core.js');
const store = (init) => (w) => { const m = new Map(Object.entries(init || {})); Object.defineProperty(w, 'localStorage', { configurable: true, value: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m } }); };
const txt = (p, s) => p.$(s).textContent, all = (p, s) => [...p.document.querySelectorAll(s)], says = (p) => all(p, '.say').map((e) => e.textContent);
const give = async (p, sel, files) => { const i = p.$(sel); Object.defineProperty(i, 'files', { configurable: true, value: files.map(([n, t]) => new p.window.File([t], n)) }); i.dispatchEvent(new p.window.Event('change')); await p.tick(150); };
const blob = (p, b) => new Promise((ok) => { const r = new p.window.FileReader(); r.onload = () => ok(new Uint8Array(r.result)); r.readAsArrayBuffer(b); });
const key = (p, k, o, t) => { (t || p.document.body).dispatchEvent(new p.window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o })); return p.tick(); };
const SRT = '1\n00:00:01,000 --> 00:00:04,000\nTôi ở thành\nphố Huế\n\n2\n00:00:05,000 --> 00:00:08,000\nRất vui được gặp các bạn hôm nay\n';

test('mở ra có dữ liệu mẫu, thấy ngay từ ghép bị tách, bấm một nút là sửa xong, hoàn tác được', async () => {
  const p = await load(dir, { before: store() }); assert.match(txt(p, '#files'), /dữ liệu mẫu/); assert.match(txt(p, '#diag'), /từ ghép bị tách đôi/); assert.match(txt(p, '#sub'), /thành\s+phố Huế/); assert.ok(p.$('#sub .tie.half'));
  const was = says(p)[0]; await p.click('#fix'); assert.doesNotMatch(txt(p, '#diag'), /bị tách/); assert.equal(p.$('#sub .tie.half'), null); assert.ok(p.$('#sub .gp .tie')); assert.match(txt(p, '#toastmsg'), /giữ liền \d+ từ ghép/); assert.match(says(p)[0], /^Chúng tôi đến thành phố Huế\n/);
  await p.click('#toastundo'); assert.equal(says(p)[0], was); await p.click('#redo'); assert.match(says(p)[0], /thành phố Huế/); await p.click('#undo'); assert.deepEqual(p.errors, []); p.close();
});
test('giữ nút để xem bản gốc, thả ra về bản đã sửa', async () => {
  const p = await load(dir, { before: store() }); await p.click('#fix'); const now = txt(p, '#sub'); const H = p.$('#hold'), ev = (t) => { H.dispatchEvent(new p.window.MouseEvent(t, { bubbles: true })); return p.tick(); };
  await ev('pointerdown'); assert.notEqual(txt(p, '#sub'), now); assert.equal(H.getAttribute('aria-pressed'), 'true'); assert.equal(p.$('#origtag').hidden, false); await ev('pointerup'); assert.equal(txt(p, '#sub'), now); assert.equal(H.getAttribute('aria-pressed'), 'false');
  await key(p, 'o'); assert.notEqual(txt(p, '#sub'), now); p.document.body.dispatchEvent(new p.window.KeyboardEvent('keyup', { key: 'o', bubbles: true })); assert.equal(txt(p, '#sub'), now); assert.deepEqual(p.errors, []); p.close();
});
test('mở nhiều tệp, sửa cả loạt, tải .zip và .srt', async () => {
  const p = await load(dir, { before: store() }); await give(p, '#file', [['a.srt', SRT], ['b.vtt', 'WEBVTT\n\n00:01.000 --> 00:03.000\nđi qua thành\nphố'], ['hong.srt', 'không có gì']]);
  assert.equal(all(p, '.reel').length, 2); assert.match(txt(p, '#notice'), /hong\.srt: không thấy mốc giờ/); assert.match(txt(p, '#fix'), /cả 2 tệp/); await p.click('#fix'); await p.click('.reel:nth-child(2) .nm'); assert.match(txt(p, '#sub'), /đi qua thành phố/);
  await p.click('#save'); assert.equal(p.$('#dlall').hidden, false); await p.click('#dlall'); const z = await blob(p, p.window.__blobs.at(-1)); assert.equal(z[0], 0x50); assert.ok(Buffer.from(z).includes('a-da-sua.srt')); await p.click('.reel:nth-child(1) .nm'); await p.click('#dl');
  const s = Buffer.from(await blob(p, p.window.__blobs.at(-1))).toString('utf8'); assert.ok(s.startsWith('1\r\n00:00:01,000 --> ')); assert.match(s, /thành phố Huế/); assert.equal(C.parse(s).cues.length, 2); assert.deepEqual(p.errors, []); p.close();
});
test('sửa một câu: báo lỗi giờ sai tại chỗ, lưu được, tách tại con trỏ, gộp, xóa, khóa', async () => {
  const p = await load(dir, { before: store() }); await give(p, '#file', [['a.srt', SRT]]); await p.click('[data-act=edit]'); await p.type('#es', 'abc'); await p.click('[data-act=done]'); assert.match(txt(p, '#e-edit'), /Giờ chưa đúng/); await p.type('#es', '1,5'); await p.type('#etext', 'Tôi ở Huế lâu rồi'); await p.click('[data-act=done]'); assert.equal(says(p)[0], 'Tôi ở Huế lâu rồi'); assert.match(txt(p, '.row'), /00:01,500/);
  await p.click('[data-act=edit]'); const ta = p.$('#etext'); ta.selectionStart = ta.selectionEnd = 9; await p.click('[data-act=cut]'); assert.deepEqual(says(p).slice(0, 2), ['Tôi ở Huế', 'lâu rồi']); await p.click('[data-act=merge]'); assert.equal(says(p)[0], 'Tôi ở Huế lâu rồi'); await p.click('[data-act=lock]'); assert.match(txt(p, '.row'), /giữ nguyên/); await p.click('[data-act=split]'); assert.equal(says(p).length, 3); await p.click('[data-act=del]'); assert.equal(says(p).length, 2);
  await key(p, 'z', { ctrlKey: true }); assert.equal(says(p).length, 3); await key(p, 'z', { ctrlKey: true, shiftKey: true }); assert.equal(says(p).length, 2); assert.deepEqual(p.errors, []); p.close();
});
test('bỏ dữ liệu mẫu, màn hình trống, dán nội dung, dán chỉ có lời', async () => {
  const p = await load(dir, { before: store() }); await p.click('.reel .cl'); assert.equal(p.$('#leader').hidden, false); assert.equal(p.$('#fix').disabled, true); await p.click('#lead-paste'); await p.click('#pok'); assert.match(txt(p, '#e-paste'), /Chưa có gì/); await p.type('#ptext', 'Dòng một\nDòng hai'); await p.click('#pok'); assert.match(txt(p, '#e-paste'), /Không thấy mốc giờ/); await p.click('#pplain'); assert.deepEqual(says(p), ['Dòng một', 'Dòng hai']); assert.equal(p.$('#leader').hidden, true); await p.click('#undo'); assert.equal(p.$('#leader').hidden, false); assert.deepEqual(p.errors, []); p.close();
});
test('thời gian: dời, đổi khung hình, hai mốc, báo lỗi tại chỗ', async () => {
  const p = await load(dir, { before: store() }); await give(p, '#file', [['a.srt', SRT]]); const at = () => all(p, '.meta b:not(.rt2)').map((e) => e.textContent); await p.type('#shift', 'x'); await p.click('#late'); assert.match(txt(p, '#e-shift'), /Ghi số giây/); await p.type('#shift', '0,5'); await p.click('#late'); assert.deepEqual(at(), ['00:01,500', '00:05,500']); await p.click('#early'); await p.click('#fps'); assert.equal(at()[0], '00:01,043'); await p.click('#undo');
  await p.click('#sync'); assert.match(txt(p, '#e-sync'), /đủ hai câu mốc/); await p.click('#m1'); await p.type('#n1', '00:02,000'); await p.click('#next'); await p.click('#m2'); await p.type('#n2', '00:10,000'); await p.click('#sync'); assert.deepEqual(at(), ['00:02,000', '00:10,000']); assert.deepEqual(p.errors, []); p.close();
});
test('tìm và thay, đổi kiểu dấu', async () => {
  const p = await load(dir, { before: store() }); await give(p, '#file', [['a.srt', SRT.replace('Rất vui', 'Hoà bình')]]); await p.type('#find', 'huế'); assert.match(txt(p, '#fcount'), /1 chỗ khớp/); await p.type('#rep', 'Vinh'); await p.click('#freplace'); assert.match(says(p)[0], /Vinh/); await p.click('#tone-cu'); assert.match(says(p)[1], /Hòa bình/); p.close();
});
test('khổ dọc: đổi hình màn chiếu, câu nào cũng vừa khổ; danh sách không tách', async () => {
  const p = await load(dir, { before: store() }); const r = p.$('[value=doc]'); r.checked = true; r.dispatchEvent(new p.window.Event('change')); await p.tick(); assert.equal(p.$('#screen').dataset.shape, 'doc'); assert.equal(p.$('#chars').value, '20'); await p.click('#fix'); assert.doesNotMatch(txt(p, '#diag'), /quá khổ|bị tách/); for (const s of says(p)) for (const l of s.split('\n')) assert.ok(l.length <= 20, l);
  await p.type('#keep', 'một'); p.$('#keepform').dispatchEvent(new p.window.Event('submit', { cancelable: true, bubbles: true })); assert.match(txt(p, '#e-keep'), /ít nhất hai tiếng/); await p.type('#keep', 'gánh bún bò'); p.$('#keepform').dispatchEvent(new p.window.Event('submit', { cancelable: true, bubbles: true })); assert.match(txt(p, '#chips'), /gánh bún bò/); await p.click('#chips li:last-child button'); assert.doesNotMatch(txt(p, '#chips'), /gánh bún bò/); await p.click('#toastundo'); assert.match(txt(p, '#chips'), /gánh bún bò/); assert.deepEqual(p.errors, []); p.close();
});
test('lưu tự động và mở lại; sao lưu, khôi phục; bản hỏng bị từ chối', async () => {
  const p = await load(dir, { before: store() }); await give(p, '#file', [['a.srt', SRT]]); await p.click('#fix'); await p.tick(500); const raw = p.window.localStorage._m.get('phu-de-viet'); assert.ok(raw); await p.click('#save'); await p.click('#backup'); const bak = Buffer.from(await blob(p, p.window.__blobs.at(-1))).toString(); await give(p, '#rfile', [['x.json', '{"app":"khac"}']]); assert.match(txt(p, '#e-restore'), /không phải bản sao lưu/); p.close();
  const q = await load(dir, { before: store({ 'phu-de-viet': raw }) }); assert.match(txt(q, '#files'), /a\.srt/); assert.match(says(q)[0], /thành phố Huế/); await q.click('.reel .cl'); await give(q, '#rfile', [['x.json', bak]]); assert.match(txt(q, '#files'), /a\.srt/); assert.deepEqual(q.errors, []); q.close();
  const r = await load(dir, { before: store({ 'phu-de-viet': '{hỏng' }) }); assert.match(txt(r, '#files'), /dữ liệu mẫu/); r.close();
});
test('trình duyệt chặn lưu trữ thì vẫn dùng được; chép hỏng thì hiện chữ để chép tay', async () => {
  const p = await load(dir, { before: (w) => Object.defineProperty(w, 'localStorage', { get() { throw new Error('chặn'); } }) }); await give(p, '#file', [['a.srt', SRT]]); await p.click('#fix'); await p.tick(500); assert.match(txt(p, '#toastmsg'), /không cho lưu/); await p.click('#save'); await p.click('#copy'); assert.equal(p.$('#copybox').hidden, false); assert.match(p.$('#copybox').value, /thành phố Huế/); assert.deepEqual(p.errors, []); p.close();
});
test('HTML trong phụ đề và tên tệp chỉ là chữ', async () => {
  const p = await load(dir, { before: store() }), bad = '<img src=x onerror="window.hack=1"><script>window.hack=1</script>'; await give(p, '#file', [['<img src=x>.srt', SRT.replace('Tôi ở', bad)]]); assert.equal(p.$('#sub img, #list img, #list script, #files img'), null); assert.match(says(p)[0], /<img src=x/); await p.click('#fix'); assert.equal(p.window.hack, undefined); assert.deepEqual(p.errors, []); p.close();
});
test('5.000 câu: chỉ vẽ một ít hàng, chọn câu cuối vẫn được', async () => {
  const p = await load(dir, { before: store() }); await give(p, '#file', [['dai.srt', Array.from({ length: 5000 }, (_, i) => `${i + 1}\n${C.formatTime(i * 2000)} --> ${C.formatTime(i * 2000 + 1500)}\nCâu số ${i + 1} ở thành\nphố\n`).join('\n')]]); await p.tick(300); assert.match(txt(p, '#cuecount'), /5\.000 câu/); assert.ok(all(p, '.row').length < 80); await p.click('#prev'); await p.click('#fix'); await p.tick(3000); assert.doesNotMatch(txt(p, '#diag'), /tách đôi/); assert.ok(all(p, '.row').length < 80); assert.deepEqual(p.errors, []); p.close();
});
test('đường chuyển động chạy không lỗi khi trình duyệt có hoạt ảnh, bấm dồn dập vẫn đúng', async () => {
  let runs = 0; const p = await load(dir, { reduced: false, before: (w) => { store()(w); w.Element.prototype.animate = function () { runs++; return { finished: Promise.resolve(), cancel() {}, finish() {} }; }; w.Element.prototype.getBoundingClientRect = function () { return { left: Math.random() * 300, top: 100 + Math.random() * 300, right: 400, bottom: 420, width: 40, height: 20 }; }; } });
  await p.tick(100); assert.ok(runs > 10); for (let i = 0; i < 4; i++) { p.$('#fix').click(); p.$('#undo').click(); p.$('#next').click(); p.$('#play').click(); } p.$('#fix').click(); await p.tick(200); assert.equal(all(p, '.ghost').length, 0); assert.doesNotMatch(txt(p, '#diag'), /bị tách/); assert.deepEqual(p.errors, []); p.close();
});
test('chiếu thử: giờ chạy, câu đổi theo, bấm lần nữa thì dừng', async () => {
  const p = await load(dir, { before: store() }); await give(p, '#file', [['a.srt', '1\n00:00:00,000 --> 00:00:00,200\nMột\n\n2\n00:00:00,250 --> 00:00:00,500\nHai\n']]); await p.click('#play'); assert.ok(p.document.body.classList.contains('playing')); await p.tick(330); assert.match(txt(p, '#sub'), /Hai/); await p.tick(500); assert.ok(!p.document.body.classList.contains('playing')); assert.equal(p.$('.row[aria-current]').dataset.i, '1'); assert.deepEqual(p.errors, []); p.close();
});
test('mọi ô nhập có nhãn, mọi nút có tên; bản dist không gọi ra mạng', async () => {
  const p = await load(dir, { before: store() }); for (const e of all(p, 'input,select,textarea')) assert.ok(e.closest('label') || e.getAttribute('aria-label') || p.document.querySelector(`label[for="${e.id}"]`), e.id || e.outerHTML); for (const b of all(p, 'button')) assert.ok(b.textContent.trim() || b.getAttribute('aria-label'), b.outerHTML); p.close();
  const d = fs.readFileSync(path.join(dir, 'dist', 'phu-de-viet.html'), 'utf8'); assert.doesNotMatch(d, /(?:src|href)="https?:|url\(['"]?https?:|<script[^>]+src=|<link[^>]+stylesheet|fetch\(|XMLHttpRequest/); assert.ok(d.includes('PhuDeCore') && d.includes('data:font/woff2'));
});
