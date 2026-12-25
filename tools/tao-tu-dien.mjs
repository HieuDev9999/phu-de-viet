// Tạo data.js từ các danh sách từ của @vntk/dictionary (MIT) và tools/them.txt. Chạy: npm run words
// Lấy trọn Viet22K.txt và các mục từ của dictionary.json; hai danh sách còn lại chỉ dùng để thêm từ có mặt ở từ hai nơi trở lên.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url), here = import.meta.dirname, Core = require('../core.js');
const dir = process.argv[2] || join(dirname(require.resolve('@vntk/dictionary/package.json')), 'data');
const doc = (f) => readFileSync(join(dir, f), 'utf8'), txt = (f) => doc(f).split(/\r?\n/);
// Mục hiếm gặp nhưng hay trùng ngẫu nhiên trong câu thường, nên bỏ để khỏi giữ nhầm.
const bo = new Set('của lạ|đã là|ở năm|ở mùa|những là|những như|người ở|có của|bị chú|cái đã|con con|ở không|khi khu|khi mạn|đã rồi|đã đời|là là|bị thịt|để của|để chế|đã giận|thì phải|sẽ hay|sẽ biết|đang thì|một hai|không đối|những ai|người làm|cho hay|là lượt|mà cả|có học|có nhân|con so|con một|em em|được lời|được nước|được mùa|đến nơi|đi tới|ra vào|và cơm|từ nay|về già|về sau|đi sau|vào hùa|nhà ở|nhà người|nói ra|đi ra|bắt đầu từ|người em|người anh|để không|điểm không|số không'.split('|').map(Core.key));
const set = new Set(), them = readFileSync(join(here, 'them.txt'), 'utf8').split('\n').filter((l) => !l.startsWith('#')).join(',').split(',');
const lists = [txt('Viet22K.txt'), Object.keys(JSON.parse(doc('dictionary.json'))), txt('Viet11K.txt'), txt('Viet39K.txt'), txt('Viet74K.txt')].map((l) => new Set(l.map((w) => w.normalize('NFC')).filter((w) => /^\p{Ll}[\p{L} ]+$/u.test(w)).map(Core.key).filter((w) => /^\S+( \S+){1,3}$/.test(w) && !bo.has(w))));
const vote = new Map(); lists.forEach((l, i) => l.forEach((w) => vote.set(w, (vote.get(w) || 0) + (i < 2 ? 2 : 1))));
vote.forEach((v, w) => { if (v > 1) set.add(w); });
for (const w of them) set.add(Core.key(w));
const tree = new Map(); let n = 0;
for (const w of [...set].sort()) { const p = w.split(' '); if (p.length < 2 || p.length > 5) continue; if (!tree.has(p[0])) tree.set(p[0], []); tree.get(p[0]).push(p.slice(1).join(' ')); n++; }
const s = [...tree].map(([a, b]) => a + ':' + b.join(',')).join('|');
writeFileSync(join(here, '..', 'data.js'), `/* ${n} từ ghép tiếng Việt, 2 đến 5 âm tiết. Rút gọn từ các danh sách từ của @vntk/dictionary
   (MIT, Copyright (c) 2017 Vietnamese Natural Language Processing (VNTK), xem lib/LICENSE-vntk-dictionary.txt)
   cộng danh sách bổ sung trong tools/them.txt. Dạng: âm-đầu:phần-sau,phần-sau|âm-đầu:...

${readFileSync(join(here, '..', 'lib', 'LICENSE-vntk-dictionary.txt'), 'utf8').trim()} */
(function (root, v) { if (typeof module === 'object' && module.exports) module.exports = v; else root.PhuDeWords = v; })(typeof self !== 'undefined' ? self : this, '${s}');
`); console.log(n, 'từ,', (s.length / 1024).toFixed(0), 'K ký tự');
