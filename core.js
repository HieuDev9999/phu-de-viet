/* core.js: toàn bộ phần xử lý phụ đề, không đụng tới giao diện. Chạy được trong Node và trình duyệt. MIT.
   Một câu (cue) là đối tượng bất biến: { start, end, text, o:[từ,đến], set?, brk?, lock? }
   start/end tính bằng mili giây, o là vị trí câu gốc tương ứng, brk = người dùng cố ý ngắt trước câu này, lock = giữ nguyên cách ngắt dòng. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) { let w = ''; try { w = require('./data.js'); } catch (e) { /* lúc tạo từ điển chưa có data.js */ } module.exports = make(w); }
  else root.PhuDeCore = make(root.PhuDeWords || '');
})(typeof self !== 'undefined' ? self : this, function (packed) {
  'use strict';
  const words = (s) => new Set(s.split('|'));

  /* ---------- Chữ: Unicode, vị trí dấu, thẻ ---------- */
  const TAG = /<\/?(?:i|b|u|s|c|v|em|strong|font|span|ruby|rt|lang|p|div)\b[^>\n]*>|<\d{1,2}:[\d:.]+>|\{\\[^}\n]*\}/gi;
  const WORD = /(?:<\/?(?:i|b|u|s|c|v|em|strong|font|span|ruby|rt|lang|p|div)\b[^>\n]*>|<\d{1,2}:[\d:.]+>|\{\\[^}\n]*\}|\S)+/gi;
  const plain = (s) => (/[<{]/.test(s) ? s.replace(TAG, '') : s);
  const flat = (s) => plain(s).replace(/\s+/g, ' ').trim();
  const nfc = (s) => s.normalize('NFC');
  const PAIR = [];
  for (const [o, n] of [['òa', 'oà'], ['óa', 'oá'], ['ỏa', 'oả'], ['õa', 'oã'], ['ọa', 'oạ'], ['òe', 'oè'], ['óe', 'oé'], ['ỏe', 'oẻ'], ['õe', 'oẽ'], ['ọe', 'oẹ'], ['ùy', 'uỳ'], ['úy', 'uý'], ['ủy', 'uỷ'], ['ũy', 'uỹ'], ['ụy', 'uỵ']])
    for (const f of [(x) => x, (x) => x[0].toUpperCase() + x[1], (x) => x.toUpperCase()]) PAIR.push([f(o), f(n)]);
  const OLD = new Map(PAIR), NEW = new Map(PAIR.map(([a, b]) => [b, a]));
  const reOld = new RegExp([...OLD.keys()].join('|'), 'g'), reNew = new RegExp([...NEW.keys()].join('|'), 'g'), LET = /\p{L}/u;
  /** mode 'cu': hòa, thủy, khỏe. mode 'moi': hoà, thuỷ, khoẻ. Vần có âm cuối (hoàn, hoài) và "quý" không đổi. */
  function tone(text, mode) {
    const s = nfc(text), map = mode === 'moi' ? OLD : NEW;
    return s.replace(mode === 'moi' ? reOld : reNew, (m, at) => {
      const next = s[at + 2], prev = s[at - 1]; if (next && LET.test(next)) return m;
      if (/q/i.test(prev || '') && /u/i.test(m.normalize('NFD')[0])) return mode === 'moi' ? map.get(m) : m; // "qúy" sai thành "quý", còn "quý" giữ nguyên
      return map.get(m);
    });
  }
  const NOTE = /[[(（【]\s*(?:tiếng\s+)?(?:nhạc|music|applause|laughter|laughs|vỗ tay|cười|sound|im lặng|silence)[^\])）】]*[\])）】]/giu;
  /** Bỏ thẻ định dạng, nốt nhạc và chú thích kiểu [Nhạc], (tiếng vỗ tay). */
  function clean(text, o) {
    let s = text; const opt = Object.assign({ tags: true, music: true }, o);
    if (opt.tags) s = s.replace(/<br\s*\/?>/gi, '\n').replace(TAG, '');
    if (opt.music) s = s.replace(NOTE, '').replace(/[♩♪♫♬♭♯]+/g, '');
    return tidy(s);
  }
  const tidy = (s) => s.split('\n').map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim()).filter(Boolean).join('\n');

  /* ---------- Từ điển và tách từ ---------- */
  const strip = (w) => w.replace(/^[^\p{L}\p{N}]+/u, '').replace(/[^\p{L}\p{N}%°]+$/u, '');
  /** Khóa tra từ điển: chữ thường, NFC, dấu kiểu cũ, bỏ dấu câu hai đầu. */
  const key = (s) => tone(plain(s).toLowerCase(), 'cu').split(/\s+/).map(strip).filter(Boolean).join(' ');
  const DICT = new Map(), MAXW = 5; let size = 0;                             // âm đầu -> tập các phần sau, kèm tập âm thứ hai để loại nhanh
  if (packed) for (const g of packed.split('|')) { const i = g.indexOf(':'), rest = g.slice(i + 1).split(','), two = new Set(rest); for (const r of rest) { const c = r.indexOf(' '); if (c > 0 && !two.has(r.slice(0, c))) two.add('>' + r.slice(0, c)); } DICT.set(g.slice(0, i), two); size += rest.length; }
  const inDict = (a, b) => { const g = DICT.get(a); return !!g && g.has(b); };
  // Từ mà người đọc cần thấy tiếp vế sau, nên không để đứng cuối dòng.
  const HANG = words('của|và|là|những|các|để|với|thì|mà|một|mọi|mỗi|từng|cho|ở|trong|ngoài|trên|dưới|không|chưa|chẳng|rất|đã|đang|sẽ|vẫn|còn|cũng|bị|được|nên|vì|nếu|khi|do|bởi|từ|tại|về|đến|tới|vào|như|hay|hoặc|nhưng|cái|con|chiếc|cuốn|ngôi|căn|bức|tấm|vị|sự|việc|cuộc|càng|hãy|đừng|phải|muốn|có|theo|bằng|qua|giữa|cùng|gần|khoảng|hơn|nhất|lại|mới|chỉ|tuy|dù|rằng|sang|lúc|đều|quá|hơi|thật|khá|vừa|ra|lên|xuống|cứ|chính|này là|đó là|có thể|không thể|bởi vì|trong khi|đến khi|sau khi|trước khi|cho đến'.replace(/\|(?:nhất|lại|ra|lên|xuống|quá|mới)(?=\|)/g, ''));
  // Từ mở đầu một vế mới: ngắt ngay trước nó thì đọc thuận.
  const LEAD = words('và|nhưng|vì|để|mà|thì|nếu|khi|nên|rồi|hoặc|hay|của|cho|với|trong|ở|từ|tại|vào|là|bởi|do|cùng|như|sau|trước|trên|dưới|ngoài|sẽ|đã|đang|được|bị|bởi vì|cho nên|tuy nhiên|trong khi|sau khi|trước khi|cho đến|để mà|sau đó|trong đó');
  // Từ dính vế trước: không để đứng đầu dòng.
  const TAIL = words('ạ|nhé|nha|nhỉ|à|ư|hả|hở|đi|này|kia|đó|ấy|nữa|rồi|quá|lắm|thôi|luôn|chứ|đấy|vậy|nào|đâu|gì|sao|nhất|hết|cả|xong|được');
  const START = words('ở|tại|đến|tới|từ|về|và|nhưng|khi|nếu|vì|để|là|của|cho|với|trong|ngoài|trên|dưới|sau|trước|còn|cả|có|không|rồi|thì|mà|như|theo|qua|sang|cùng|các|những|một|mỗi|mọi|này|đây|đó|kia|ông|bà|anh|chị|em|cô|chú|bác|cậu|dì|bé|cụ|thầy|tôi|mình|bạn|họ|nó|chúng|người|xin|chào|thưa|dạ|vâng|ừ|à|ôi|hãy|đừng|đi|gặp|thăm|xem|nghe|hỏi|gọi|mời|cảm|hôm|ngày|năm|tháng|tuần|mùa|lúc|giờ|gần|quanh|riêng|ngay|dù|tuy|bởi|do|nên|chỉ|đã|đang|sẽ|hồi|xưa|nay|nhà|quê|vùng|món');
  const TITLE = words('ông|bà|anh|chị|em|cô|chú|bác|cậu|dì|bé|cụ|thầy|tỉnh|huyện|xã|phường|quận|đường|phố|chợ|sông|núi|cầu|chùa|hồ|đảo|làng|nước|vịnh|biển|người|thành phố|thị xã|thị trấn');
  const NUMW = words('một|hai|ba|bốn|tư|năm|lăm|sáu|bảy|bẩy|tám|chín|mười|mươi|trăm|nghìn|ngàn|vạn|triệu|tỷ|tỉ|linh|lẻ|rưỡi|mốt'), BIG = words('mười|mươi|trăm|nghìn|ngàn|vạn|triệu|tỷ|tỉ');
  const MAG = words('trăm|chục|nghìn|ngàn|vạn|triệu|tỷ|tỉ|k|tr'), UNIT = words('đồng|đô|vnd|vnđ|đ|usd|euro|bảng|yên|won|tệ|%|km|m|cm|mm|kg|g|gram|gam|ký|lít|ml|mét|cây|tấn|tạ|yến|giờ|phút|giây|tiếng|ngày|tuần|tháng|năm|tuổi|độ|người|lần|cái|con|chiếc|km/h|m2|m²|ha|hecta|rưỡi|ký tự|gb|mb|tb|fps|px|inch|phần trăm');
  const ORD = words('ngày|tháng|năm|quận|số|tập|phần|chương|tầng|lớp|thứ|mùng|mồng|phường|khóa|kỳ|bài|điều|lúc|quý|top|lần|cấp|loại|bước|mục|câu|dòng|trang|thế kỷ');
  const DIG = /^\d[\d.,:/x×-]*(?:%|°c?|[a-z]{1,3}\d?)?$/i, SENT = /[.!?…]["'”’)\]»]*$/, COMMA = /[,;:–—-]["'”’)\]»]*$/, DASH = /^\s*(?:<[^>]*>)*[-–—]\s*\S/;
  const VOW = /[aeiouyàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]+/g;
  /** Số âm tiết khi đọc: mỗi cụm nguyên âm một tiếng, mỗi chữ số một tiếng. */
  function syllables(w) { const s = plain(w).toLowerCase().normalize('NFC'); let n = 0; const v = s.match(VOW), d = s.match(/\d/g); if (v) n += v.length; if (d) n += d.length; return n || (/[\p{L}\p{N}]/u.test(s) ? 1 : 0); }

  // Cùng một tiếng lặp lại hàng nghìn lần trong một tệp dài, nên nhớ kết quả.
  const seen = new Map();
  function look(raw) {
    let w = seen.get(raw); if (w) return w; const p = plain(raw), k = key(raw), bare = strip(p), lead = k ? p.slice(0, p.indexOf(bare[0])) : '';
    w = { raw, p, k, len: p.length, syl: syllables(raw), cap: /^\p{Lu}/u.test(bare), up: bare.length > 1 && bare === bare.toUpperCase() && bare !== bare.toLowerCase(), sent: SENT.test(p), comma: COMMA.test(p), endP: k ? !!p.slice(lead.length + bare.length) : true, startP: k ? !!lead : true };
    if (seen.size > 30000) seen.clear(); seen.set(raw, w); return w;
  }
  /** Cắt chữ thành từng tiếng, kèm thông tin cần cho việc chọn chỗ ngắt. */
  function tokens(text, extra) {
    const out = []; let first = true;
    nfc(text).split('\n').forEach((line, li) => {
      const speaker = DASH.test(line); let start = true;
      const raws = line.match(WORD) || []; if (raws.length > 1 && /^[-–—]$/.test(plain(raws[0]))) raws.splice(0, 2, raws[0] + ' ' + raws[1]); // gạch đầu dòng dính liền tiếng đầu
      for (const raw of raws) {
        const w = Object.assign({}, look(raw), { li, forced: start && speaker && !first, speaker: start && speaker });
        out.push(extra ? Object.assign(w, extra) : w); start = false; first = false;
      }
    });
    return out;
  }
  /** Ghép tiếng thành từ: quy hoạch động, ít cụm nhất thì thắng. Trả { id: cụm của từng tiếng, units, cost }. */
  function segment(ws, opt) {
    const n = ws.length, keep = (opt && opt.keep) || null, maxKeep = (opt && opt.maxKeep) || 0, cand = Array.from({ length: n }, () => []);
    const glue = (i) => i + 1 < n && !ws[i].endP && !ws[i + 1].startP && !ws[i + 1].forced;
    let caps = 0, ups = 0; for (const w of ws) { if (w.cap) caps++; if (w.up) ups++; }
    const names = !(n >= 5 && caps / n > 0.6) && !(ups > 1 && ups / n > 0.5);
    for (let i = 0; i < n; i++) {
      const w = ws[i]; if (!w.k) { cand[i].push([1, 0, 'dau']); continue; }
      cand[i].push([1, HANG.has(w.k) || LEAD.has(w.k) || TAIL.has(w.k) ? 1 : 1.1, 'don']);
      if (glue(i)) {
        const g = DICT.get(w.k), b = ws[i + 1].k;
        if (g && (g.has(b) || g.has('>' + b))) { let r = b; if (g.has(r)) cand[i].push([2, 1, 'ghep']); for (let j = i + 1; j - i + 1 < MAXW && glue(j); j++) { r += ' ' + ws[j + 1].k; if (g.has(r)) cand[i].push([j - i + 2, 1, 'ghep']); } }
        if (maxKeep) { let k = w.k; for (let j = i; j - i + 1 < maxKeep && glue(j); j++) { k += ' ' + ws[j + 1].k; if (keep.has(k)) cand[i].push([j - i + 2, 0.3, 'rieng']); } }
      }
      if (names && w.cap && !(i && ws[i - 1].cap && glue(i - 1) && !ws[i].cs) || (names && w.cap && i === 1 && START.has(ws[0].k))) {
        let j = i; while (glue(j) && ws[j + 1].cap && !ws[j + 1].cs) j++; let a = i;
        if ((!i || w.cs || ws[i - 1].sent || ws[i - 1].endP || w.speaker) && START.has(w.k)) a++;
        const L = j - a + 1; if (L >= 2 && L <= 4) cand[a].push([L, 0.6, 'ten']);
      }
      number(ws, i, glue, cand);
    }
    const best = new Float64Array(n + 1), pick = new Array(n);
    const lim = (opt && opt.max) || 0; if (lim) for (let i = 0; i < n; i++) if (cand[i].length > 1) cand[i] = cand[i].filter((c) => { if (c[0] < 2) return true; let L = c[0] - 1; for (let j = i; j < i + c[0]; j++) L += ws[j].len; return L <= lim; }); // cụm dài hơn cả một dòng thì buộc phải chia nhỏ
    for (let i = n - 1; i >= 0; i--) { best[i] = Infinity; for (const c of cand[i]) { const v = best[i + c[0]] + c[1]; if (v < best[i] - 1e-9 || (Math.abs(v - best[i]) < 1e-9 && c[0] > pick[i][0])) { best[i] = v; pick[i] = c; } } }
    const id = new Int32Array(n), units = []; for (let i = 0; i < n;) { const c = pick[i]; for (let j = 0; j < c[0]; j++) id[i + j] = units.length; units.push({ i, n: c[0], kind: c[2] }); i += c[0]; }
    return { id, units, cost: n ? best[0] : 0 };
  }
  function number(ws, i, glue, cand) {
    let j = i, pre = false;
    if (i && glue(i - 1) && NUMW.has(ws[i - 1].k) && NUMW.has(ws[i].k)) return; // không bắt đầu một số từ giữa số khác
    if (ORD.has(ws[i].k) && glue(i) && (DIG.test(ws[i + 1].k) || (NUMW.has(ws[i + 1].k) && !BIG.has(ws[i].k)))) { j = i + 1; pre = true; } else if (!DIG.test(ws[i].k) && !NUMW.has(ws[i].k)) return;
    const dig = DIG.test(ws[j].k); let big = BIG.has(ws[j].k), count = 1;
    if (!dig) while (glue(j) && NUMW.has(ws[j + 1].k) && count < 6) { if (ws[j + 1].k === 'năm' && glue(j + 1) && (DIG.test(ws[j + 2].k) || /^(nay|sau|tới|trước)$/.test(ws[j + 2].k))) break; j++; count++; if (BIG.has(ws[j].k)) big = true; }
    if (!dig && count > 1 && !big) return;                                   // "hai ba" có thể là hai từ khác nhau
    let q = j; while (q > i && MAG.has(ws[q].k)) q--; if (q > i) cand[i].push([q - i + 1, 0.9, 'so']);
    if (dig) while (glue(j) && MAG.has(ws[j + 1].k)) { j++; big = true; }
    if (glue(j) && UNIT.has(ws[j + 1].k) && !pre) {
      const u = ws[j + 1].k, date = (u === 'tháng' || u === 'năm') && glue(j + 1) && (DIG.test(ws[j + 2].k) || (u === 'tháng' && NUMW.has(ws[j + 2].k)));
      const weak = !dig && !big && !/^(triệu|nghìn|tỷ|đồng|km|kg|phút|giờ|giây|tiếng|tuổi|ngày|tuần|tháng|năm|mét|lít)$/.test(u);
      if (!date && !weak) { j++; if (/^(?:ki-?l[oô]-?)?mét$/.test(u) && glue(j) && /^(vuông|khối)$/.test(ws[j + 1].k)) j++; if (u === 'giờ' && glue(j) && (DIG.test(ws[j + 1].k) || ws[j + 1].k === 'rưỡi')) { j++; if (glue(j) && ws[j + 1].k === 'phút') j++; } }
    } else if (pre && ws[i].k === 'lúc' && glue(j) && ws[j + 1].k === 'giờ') { j++; if (glue(j) && (DIG.test(ws[j + 1].k) || ws[j + 1].k === 'rưỡi')) { j++; if (glue(j) && ws[j + 1].k === 'phút') j++; } }
    if (j > i) cand[i].push([j - i + 1, 0.6, 'so']);
  }
  /** Danh sách "không tách" của người dùng thành bộ tra nhanh. */
  function keepSet(list, max) { const s = new Set(); let m = 0; for (const x of list || []) { const k = key(String(x)), L = k ? k.split(' ').length : 0; if (L > 1) { s.add(k); if (L > m) m = L; } } return { keep: s, maxKeep: m, max: max || 0 }; }

  /** Điểm phạt khi ngắt sau tiếng thứ i. inside = nằm giữa từ ghép. */
  function breakCost(ws, seg, i) {
    const a = ws[i], b = ws[i + 1]; if (!b) return { line: 0, cue: 0 };
    if (b.forced) return { line: 0, cue: 0 };
    if (seg.id[i] === seg.id[i + 1]) { return { line: 1e5, cue: 1e5 }; }
    if (!a.k && a.speaker) return { line: 400, cue: 400 };
    if (!b.k && !/^["'“‘(\[«]/.test(b.p)) return { line: 400, cue: 400 };      // dấu câu đứng riêng thì theo vế trước
    let line, cue; const ua = unitKey(ws, seg, i), ub = unitKey(ws, seg, i + 1);
    if (a.sent) { line = 0; cue = 0; } else if (a.comma || a.endP) { line = 8; cue = 14; } else if (HANG.has(ua)) { line = 90; cue = 170; } else if (LEAD.has(ub)) { line = 16; cue = 36; } else { line = 30; cue = 62; }
    if (!a.endP) {
      if (TITLE.has(ua) && b.cap) { line += 45; cue += 80; }
      if (TAIL.has(ub)) { line += 40; cue += 90; }
      if (inDict(a.k, b.k)) { line += 30; cue += 50; }               // hai cách ghép đều có lý: tránh ngắt ở đây
      if (NUMW.has(ua) || DIG.test(ua)) { line += 30; cue += 50; }
    }
    if (b.src && !HANG.has(ua)) cue *= 0.3;                                                    // người nói đã nghỉ ở đây trong bản gốc
    return { line, cue };
  }
  function unitKey(ws, seg, i) { const u = seg.units[seg.id[i]]; if (u.n === 1) return ws[i].k; let k = ''; for (let j = u.i; j < u.i + u.n; j++) k += (k ? ' ' : '') + ws[j].k; return k; }

  /** Quy hoạch động chọn chỗ xuống dòng và chỗ sang câu mới. Trả mảng câu, mỗi câu là mảng dòng [đầu, cuối]. */
  function layout(ws, seg, o, oneCue) {
    const n = ws.length, max = Math.max(4, o.maxChars | 0 || 42), ml = oneCue ? 99 : Math.max(1, o.maxLines | 0 || 2), cap = max * Math.min(ml, 4);
    const P = new Float64Array(n + 1); for (let i = 0; i < n; i++) P[i + 1] = P[i] + ws[i].len + 1;
    const len = (i, j) => P[j + 1] - P[i] - 1, bk = ws.map((_, i) => breakCost(ws, seg, i));
    const F = new Float64Array(n + 1).fill(Infinity), from = new Int32Array(n + 1), how = new Array(n + 1); F[0] = 0;
    for (let i = 0; i < n; i++) {
      if (F[i] === Infinity || (oneCue && i)) { if (oneCue && i) break; continue; }
      // g[m] : Map cuối dòng -> { cost, prev, len }
      let layer = new Map([[i - 1, { c: 0, len: 0, prev: null }]]);
      for (let m = 1; m <= ml && layer.size; m++) {
        const next = new Map();
        for (const [e, st] of layer) for (let j = e + 1; j < n; j++) {
          if (j > e + 1 && ws[j].forced) break;
          const L = len(e + 1, j); let c = st.c; if (L > max) { if (j > e + 1) break; c += 1e6; }
          if (m > 1) { const d = (st.len - L) / max; c += 40 + bk[e].line + d * d * (d > 0 ? 78 : 60); }
          const old = next.get(j); if (!old || c < old.c) next.set(j, { c, len: L, prev: st, s: e + 1, e: j });
        }
        for (const [j, st] of next) {
          if (oneCue && j < n - 1) continue;
          const all = len(i, j), room = Math.max(0, 1 - all / cap); let c = F[i] + st.c + 120 + (oneCue ? 0 : room * room * 34) + (j < n - 1 ? bk[j].cue : 0);
          if (!oneCue && (i || j < n - 1) && ws.syl === undefined && all < 9) c += 60;
          if (c < F[j + 1]) { F[j + 1] = c; from[j + 1] = i; how[j + 1] = st; }
        }
        layer = next;
      }
    }
    const res = []; for (let e = n; e > 0; e = from[e]) { const lines = []; for (let s = how[e]; s && s.e !== undefined; s = s.prev) lines.unshift([s.s, s.e]); res.unshift(lines); }
    return res;
  }
  const rawText = (ws, lines) => lines.map(([a, b]) => ws.slice(a, b + 1).map((w) => w.raw).join(' ')).join('\n');

  /** Ngắt dòng một đoạn chữ, không chia thành nhiều câu. */
  function wrap(text, o) { const ws = tokens(joinSoft(text)); if (!ws.length) return ''; const lay = layout(ws, segment(ws, keepSet(o && o.keep, o && o.maxChars)), o || {}, true); return rawText(ws, lay[0]); }
  // "- Đi đâu đấy? - Đi chợ." viết liền một dòng vẫn là hai lượt lời.
  const turns = (t) => (DASH.test(t) ? t.replace(/([.!?…]['"”’)]*)\s+(?=[-–—]\s*\p{Lu})/gu, '$1\n') : t);
  const isDialog = (t0) => { const t = turns(t0), l = t.split('\n').filter((x) => x.trim()); return l.length > 1 && l.filter((x) => DASH.test(x)).length > 1; };
  // Nối các dòng, chỉ giữ chỗ xuống dòng trước lượt lời mới "- ..." của hội thoại.
  const joinSoft = (t) => { const d = isDialog(t); return (d ? turns(t) : t).split('\n').map((l) => l.trim()).filter(Boolean).reduce((s, l) => (!s ? l : s + (d && DASH.test(l) ? '\n' : ' ') + l), ''); };

  /** Từ ghép nằm vắt qua hai câu liền nhau? Chỉ tính khi ghép lại rõ ràng hợp lý hơn để rời. */
  function cutBetween(a, b, ko, capInfo) {
    if (!a || !b || b.brk || b.start - a.end > 1000 || b.start < a.start || isDialog(a.text) || isDialog(b.text)) return '';
    const x = tokens(joinSoft(a.text)).slice(-5), y = tokens(joinSoft(b.text)).slice(0, 5), t = x[x.length - 1], h = y[0];
    if (!t || !h || !t.k || !h.k || t.endP || h.startP || (h.cap && !h.up && !t.cap)) return '';
    // chữ hoa đầu câu thường chỉ là mở câu mới; chỉ coi là tên riêng nối tiếp khi hai câu sát nhau và chữ đó không phải từ thường
    if (!capInfo || b.start - a.end > 200 || START.has(h.k) || HANG.has(h.k) || LEAD.has(h.k) || (y[1] && inDict(h.k, y[1].k))) h.cs = true; const k = t.k + ' ' + h.k, near = inDict(t.k, h.k) || ko.maxKeep || (t.cap && h.cap) || /\d/.test(k) || NUMW.has(t.k) || ORD.has(t.k) || x.length > 1 || y.length > 1; if (!near) return '';
    const all = x.concat(y), s = segment(all, ko), i = x.length - 1; if (s.id[i] !== s.id[i + 1]) return '';
    if (s.cost + 0.5 > segment(x, ko).cost + segment(y, ko).cost) return '';
    const u = s.units[s.id[i]]; return all.slice(u.i, u.i + u.n).map((w) => strip(w.p)).join(' ');
  }
  // Nếu nhiều câu viết hoa chữ đầu thì chữ hoa ở đầu câu không nói lên tên riêng.
  const capInformative = (cues) => { let c = 0, n = 0; for (const q of cues) { const m = /\p{L}/u.exec(plain(q.text)); if (m) { n++; if (m[0] !== m[0].toLowerCase()) c++; } } return n >= 4 && c / n < 0.5; };

  const kin = (a, b) => !!(a.o && b.o && a.o[1] >= 0 && a.o[1] === b.o[0]);
  /** Chia lại dòng và câu cho cả tệp. o: { maxChars, maxLines, keep, merge, joinCut } */
  function resplit(cues, o) {
    o = Object.assign({ maxChars: 42, maxLines: 2, merge: true, joinCut: true, tinyMs: 700, tinySyl: 2 }, o);
    const ko = o.ko || keepSet(o.keep, o.maxChars), capInfo = capInformative(cues), cap = o.maxChars * o.maxLines, out = []; let kept = 0;
    const L = cues.map((c) => flat(c.text).length), tiny = cues.map((c) => c.end - c.start < o.tinyMs || flat(c.text).split(' ').reduce((n, w) => n + syllables(w), 0) <= o.tinySyl), dia = cues.map((c) => isDialog(c.text));
    // joined[i]: nối câu i với câu i+1 trước khi chia lại
    const joined = cues.map((a, i) => {
      const b = cues[i + 1]; if (!b || a.lock || b.lock || b.brk) return false;
      if (kin(a, b)) return true;                                       // hai nửa của cùng một câu gốc
      if (DASH.test(b.text)) return false;                                                                                    // lượt lời mới
     
      if (dia[i] || dia[i + 1] || b.start - a.end > 500) return o.joinCut && !!tailOf(a, b, ko, capInfo);
      const wa = flat(a.text).split(' '), end = key(wa[wa.length - 1]), open = !SENT.test(wa[wa.length - 1]) && !COMMA.test(wa[wa.length - 1]);
      if (o.joinCut && open && HANG.has(end)) return true;                                                                    // câu dừng ở "của", "và"... thì đi liền với câu sau
      return o.joinCut && !!tailOf(a, b, ko, capInfo);
    });
    // mảnh của cùng một câu gốc thì xét ngắn dài theo cả câu, để bấm lần hai không ra kết quả khác
    for (let i = 0; i < cues.length; i++) { let e = i; while (joined[e] && cues[e].o && cues[e + 1].o && cues[e].o[1] === cues[e + 1].o[0]) e++; if (e > i) { const syl = cues.slice(i, e + 1).reduce((n, c) => n + syllables2(c.text), 0), t = syl <= o.tinySyl || cues[e].end - cues[i].start < o.tinyMs; for (; i < e; i++) tiny[i] = t; tiny[e] = t; } }
    if (o.merge) {
      let run = 0;
      for (let i = 0; i < cues.length; i++) {
        run = i && joined[i - 1] ? run + 1 + L[i] : L[i];
        const a = cues[i], b = cues[i + 1]; if (joined[i] || !b || !(tiny[i] || tiny[i + 1]) || a.lock || b.lock || b.brk || dia[i] || dia[i + 1] || DASH.test(b.text)) continue;
        const gap = b.start - a.end; if (gap > 500 || (run + 1 + L[i + 1] > cap && (SENT.test(flat(a.text)) || COMMA.test(flat(a.text))))) continue;
        // hai câu đã trọn ý thì để riêng, miễn còn chỗ kéo cho đủ giờ đọc
        if (SENT.test(flat(a.text)) && SENT.test(flat(b.text))) { const k = tiny[i] ? i : i + 1, room = (cues[k + 1] ? cues[k + 1].start : Infinity) - (cues[k - 1] ? cues[k - 1].end : 0); if (room >= (o.minDur || 800) + 2 * (o.gap || 0)) continue; }
        // câu ngắn đứng giữa: theo bên chưa hết ý, không rõ thì theo bên gần hơn
        if (tiny[i + 1] && !tiny[i] && SENT.test(flat(a.text))) { const c = cues[i + 2]; if (c && !c.lock && !c.brk && !dia[i + 2] && c.start - b.end <= Math.max(gap, 0) && L[i + 1] + 1 + L[i + 2] <= cap) continue; }
        joined[i] = true;
      }
    }
    for (let i = 0; i < cues.length;) {
      let e = i; while (joined[e]) e++;
      if (cues[i].lock) { out.push(cues[i]); i = e + 1; continue; }
      const ws = [];
      for (let q = i; q <= e; q++) {
        const c = cues[q], part = tokens(joinSoft(c.text)), tot = part.reduce((n, w) => n + w.syl, 0) || part.length || 1, dur = c.end - c.start; let at = 0;
        part.forEach((w, j) => { w.t0 = c.start + Math.round((dur * at) / tot); at += w.syl; w.t1 = j === part.length - 1 ? c.end : c.start + Math.round((dur * at) / tot); w.c = c; if (!j) { w.src = q > i && !kin(cues[q - 1], c); w.cs = q > i && !kin(cues[q - 1], c) && !tailOf(cues[q - 1], c, ko, capInfo); if (q > i && DASH.test(c.text)) w.forced = true; } ws.push(w); });
      }
      if (!ws.length) { out.push(cues[i]); i = e + 1; continue; }
      const seg = segment(ws, ko); for (const u of seg.units) if (u.n > 1) kept++;
      const made = layout(ws, seg, o).map((lines, k) => { const a = ws[lines[0][0]], b = ws[lines[lines.length - 1][1]]; const c = { start: a.t0, end: b.t1, text: rawText(ws, lines), o: [a.c.o ? a.c.o[0] : -1, b.c.o ? b.c.o[1] : -1] }; if (a.c.set) c.set = a.c.set; if (!k && cues[i].brk) c.brk = true; return c; });
      if (made.length > 1 && /[<{]/.test(made.map((c) => c.text).join(''))) rebalance(made);
      for (const c of made) out.push(c); i = e + 1;
    }
    return { cues: out, kept };
  }
  // Một thẻ <i> mở ở câu trước và đóng ở câu sau: đóng rồi mở lại để mỗi câu tự đủ thẻ.
  function rebalance(list) {
    let open = [];
    for (const c of list) { const pre = open.map((t) => t.tag).join(''); for (const m of c.text.match(TAG) || []) { const n = (/^<\/?([a-z]+)/i.exec(m) || [])[1]; if (!n) continue; if (m[1] === '/') { const at = open.map((t) => t.n).lastIndexOf(n.toLowerCase()); if (at >= 0) open.splice(at, 1); } else open.push({ n: n.toLowerCase(), tag: m }); } c.text = pre + c.text + open.slice().reverse().map((t) => `</${t.n}>`).join(''); }
  }
  /** Tách một câu làm hai ở chỗ hợp lý nhất gần giữa. */
  function splitCue(c, o, at) {
    const ko = keepSet(o && o.keep, o && o.maxChars), ws = tokens(at ? c.text : joinSoft(c.text)); if (ws.length < 2) return [c];
    let k = -1;
    if (at) { const head = tokens(at[0]).length; if (head < 1 || head >= ws.length) return [c]; k = head - 1; }
    else { const seg = segment(ws, ko), T = ws.reduce((n, w) => n + w.len, 0); let run = 0, best = Infinity; for (let i = 0; i < ws.length - 1; i++) { run += ws[i].len; const d = run / T - 0.5, v = breakCost(ws, seg, i).cue + d * d * 900; if (v < best) { best = v; k = i; } } }
    const tot = ws.reduce((n, w) => n + w.syl, 0) || 1, mid = c.start + Math.round(((c.end - c.start) * ws.slice(0, k + 1).reduce((n, w) => n + w.syl, 0)) / tot);
    const t = (a, b) => (at ? tidy(a ? at[1] : at[0]) : wrap(ws.slice(a, b).map((w) => w.raw).join(' '), o)), list = [Object.assign({}, c, { end: mid, text: t(0, k + 1) }), Object.assign({}, c, { start: mid, text: t(k + 1), brk: true })];
    if (/[<{]/.test(c.text)) rebalance(list); return list;
  }
  const mergeCues = (a, b, o) => { const c = Object.assign({}, a, { end: Math.max(a.end, b.end), text: isDialog(a.text) || isDialog(b.text) ? tidy(a.text + '\n' + b.text) : wrap(a.text + ' ' + b.text, o) }); if (a.o && b.o) c.o = [Math.min(a.o[0], b.o[0]), Math.max(a.o[1], b.o[1])]; delete c.lock; return c; };

  /* ---------- Đo và chẩn đoán ---------- */
  const cps = (c) => { const n = flat(c.text).length, d = (c.end - c.start) / 1000; return n ? (d > 0 ? n / d : Infinity) : 0; };
  /** Các từ ghép của một câu kèm chỗ xuống dòng: [{ words, kind, cut }] */
  function units(text, ko) { const ws = tokens(text), s = segment(ws, ko); return s.units.map((u) => { const w = ws.slice(u.i, u.i + u.n); return { words: w.map((x) => ({ t: x.p, li: x.li })), kind: u.kind, cut: w[0].li !== w[w.length - 1].li }; }); }
  const memo = new WeakMap(), tails = new WeakMap();
  function tailOf(a, b, ko, info) { const m = tails.get(a); if (m && m.b === b && m.ko === ko && m.info === info) return m.v; const v = cutBetween(a, b, ko, info); tails.set(a, { b, ko, info, v }); return v; }
  function analyze(cues, o) {
    const ko = o.ko || keepSet(o.keep, o.maxChars), capInfo = capInformative(cues), rows = new Array(cues.length), sum = { cut: 0, fast: 0, overlap: 0, long: 0, bad: 0 }; let ord = 0;
    for (let i = 0; i < cues.length; i++) {
      const c = cues[i], nx = cues[i + 1]; let m = memo.get(c);
      if (!m || m.ko !== ko || m.max !== o.maxChars) { const us = units(c.text, ko); m = { ko, max: o.maxChars, us, cut: us.filter((u) => u.cut).map((u) => u.words.map((w) => strip(w.t)).join(' ')), chars: flat(c.text).length, cps: cps(c), lines: c.text.split('\n').map((l) => flat(l).length), n: us.reduce((a, u) => a + u.words.filter((w) => /[\p{L}\p{N}]/u.test(w.t)).length, 0) }; memo.set(c, m); }
      const tail = nx ? tailOf(c, nx, ko, capInfo) : '', r = { m, ord, tail, cut: m.cut.length + (tail ? 1 : 0), fast: m.cps > o.cps + 1e-9, long: Math.max(0, ...m.lines) > o.maxChars || m.lines.length > o.maxLines, bad: c.end <= c.start, overlap: !!nx && nx.start < c.end };
      ord += m.n; rows[i] = r; sum.cut += r.cut; if (r.fast) sum.fast++; if (r.long) sum.long++; if (r.overlap) sum.overlap++; if (r.bad) sum.bad++;
    }
    return { rows, sum };
  }

  /* ---------- Thời gian ---------- */
  /** Sắp thứ tự, gỡ chồng giờ, giữ khoảng hở và độ dài tối thiểu, kéo dài câu đọc nhanh khi còn chỗ trống. */
  function fixTiming(cues, o) {
    o = Object.assign({ gap: 80, minDur: 800, cps: 17, relax: true }, o); const gap = Math.max(0, o.gap), FLOOR = 300, w = (c) => Math.max(1, syllables2(c.text));
    const a = cues.map((c, i) => ({ c, i, s: Math.max(0, c.start), e: Math.max(0, c.end) })).sort((x, y) => x.s - y.s || x.i - y.i); if (!a.length) return cues.slice();
    for (const x of a) if (x.e <= x.s) x.e = x.s + 1;
    for (let i = 0; i < a.length - 1; i++) {
      const p = a[i], q = a[i + 1]; if (p.e <= q.s - gap) continue; const room = q.s - gap - p.s;
      if (room >= Math.min(FLOOR, p.e - p.s) && room > 0) { p.e = q.s - gap; continue; }
      const E = Math.max(p.e, q.e, p.s + gap + 2 * FLOOR), tot = E - p.s - gap, wp = w(p.c), wq = w(q.c), d = Math.min(tot - FLOOR, Math.max(FLOOR, Math.round((tot * wp) / (wp + wq)))); p.e = p.s + d; q.s = p.e + gap; q.e = E;
    }
    // các mảnh của cùng một câu gốc: nếu cả cụm đọc quá nhanh mà phía sau còn trống thì giãn đều cả cụm
    if (o.relax && o.cps > 0) for (let i = 0; i < a.length; i++) {
      let e = i, n = flat(a[i].c.text).length; while (e + 1 < a.length && a[e].c.o && a[e + 1].c.o && a[e].c.o[1] >= 0 && a[e].c.o[1] === a[e + 1].c.o[0] && !a[e + 1].c.brk) { e++; n += flat(a[e].c.text).length; }
      if (e > i) { const s0 = a[i].s, now = a[e].e - s0 - gap * (e - i), want = Math.ceil((n / o.cps) * 1000), room = (e + 1 < a.length ? a[e + 1].s - gap : Infinity) - s0 - gap * (e - i), to = Math.min(room, want); if (now > 0 && to > now) { const k = to / now; let t = s0; for (let q = i; q <= e; q++) { const d = Math.max(1, Math.floor((a[q].e - a[q].s) * k)); a[q].s = t; a[q].e = t + d; t += d + gap; } } i = e; }
    }
    for (let i = 0; i < a.length; i++) {
      const x = a[i], lim = i + 1 < a.length ? a[i + 1].s - gap : Infinity, n = flat(x.c.text).length, want = Math.max(o.minDur, o.relax && o.cps > 0 ? Math.ceil((n / o.cps) * 1000) : 0);
      if (x.e - x.s < want) x.e = Math.max(x.e, Math.min(lim, x.s + want));
      if (x.e - x.s < o.minDur) x.s = Math.min(x.s, Math.max(i ? a[i - 1].e + gap : 0, x.e - o.minDur));
    }
    return a.map((x) => (x.s === x.c.start && x.e === x.c.end ? x.c : Object.assign({}, x.c, { start: x.s, end: x.e })));
  }
  function syllables2(t) { return flat(t).split(' ').reduce((n, x) => n + syllables(x), 0); }
  const mapTime = (cues, f, from) => cues.map((c, i) => { if (i < (from || 0)) return c; const s = Math.max(0, Math.round(f(c.start))), e = Math.max(s + 1, Math.round(f(c.end))); return s === c.start && e === c.end ? c : Object.assign({}, c, { start: s, end: e }); });
  const shift = (cues, ms, from) => mapTime(cues, (t) => t + ms, from);
  /** Phụ đề làm cho video tốc độ a hình/giây, nay dùng với video b hình/giây. */
  const stretchFps = (cues, a, b) => mapTime(cues, (t) => (t * a) / b);
  /** Hai điểm mốc: lúc t1 phải thành n1, lúc t2 phải thành n2. */
  function syncTwo(cues, t1, n1, t2, n2) { if (t1 === t2) throw new Error('Hai câu mốc phải khác giờ nhau.'); const k = (n2 - n1) / (t2 - t1); if (!(k > 0)) throw new Error('Giờ mới của câu mốc sau phải muộn hơn câu mốc trước.'); return mapTime(cues, (t) => n1 + (t - t1) * k); }

  /* ---------- Tìm và thay ---------- */
  function finder(find, o) {
    const q = nfc(find).trim(); if (!q) return null; const src = q.split(/\s+/).map((s) => s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&')).join('\\s+'), re = new RegExp(src, 'gu' + (o && o.cs ? '' : 'i'));
    const edge = (s, at, L) => !(o && o.whole) || !((s[at - 1] && /[\p{L}\p{N}]/u.test(s[at - 1])) || (s[at + L] && /[\p{L}\p{N}]/u.test(s[at + L]))); return { re, edge };
  }
  function countFind(cues, find, o) { const f = finder(find, o); let hits = 0; const at = []; if (f) cues.forEach((c, i) => { const s = nfc(c.text); let n = 0; for (const m of s.matchAll(f.re)) if (f.edge(s, m.index, m[0].length)) n++; if (n) { hits += n; at.push(i); } }); return { hits, at }; }
  function replaceAll(cues, find, rep, o) {
    const f = finder(find, o); let hits = 0, removed = 0; if (!f) return { cues, hits, removed }; const out = [];
    for (const c of cues) { const s = nfc(c.text); let n = 0; const t = s.replace(f.re, (m, ...r) => { const at = r.find((x) => typeof x === 'number'); if (!f.edge(s, at, m.length)) return m; n++; return nfc(rep); }); if (!n) { out.push(c); continue; } hits += n; const v = tidy(t); if (v) out.push(Object.assign({}, c, { text: v })); else removed++; }
    return { cues: out, hits, removed };
  }
  function mapText(cues, f) { let changed = 0, removed = 0; const out = []; for (const c of cues) { const t = f(c.text); if (t === c.text) out.push(c); else if (tidy(t)) { changed++; out.push(Object.assign({}, c, { text: t })); } else removed++; } return { cues: out, changed, removed }; }

  /** Nút "Sửa cả tệp": lần lượt làm các bước được chọn. */
  function fixAll(cues, o) {
    let list = cues, removed = 0; const s = Object.assign({ split: true, merge: true, time: true, nfc: true, strip: true }, o.steps);
    if (s.nfc) list = mapText(list, nfc).cues;
    if (s.strip) { const r = mapText(list, (t) => clean(t)); list = r.cues; removed = r.removed; }
    let kept = 0; if (s.split) { const r = resplit(list, Object.assign({}, o, { merge: s.merge })); list = r.cues; kept = r.kept; }
    if (s.time) list = fixTiming(list, o);
    return { cues: list, kept, removed };
  }

  /* ---------- Đọc và ghi tệp ---------- */
  const T = '(?:(\\d{1,3})\\s*:\\s*)?(\\d{1,2})\\s*:\\s*(\\d{1,2})(?:\\s*[.,:]\\s*(\\d{1,3}))?', LINE = new RegExp('^\\s*' + T + '\\s*-{1,2}>\\s*' + T + '(.*)$'), ONE = new RegExp('^\\s*' + T + '\\s*$');
  const ms = (h, m, s, f) => (+(h || 0) * 3600 + +m * 60 + +s) * 1000 + (f ? +f.padEnd(3, '0') : 0);
  /** "1:02,5", "00:01:02.500" hoặc "62.5" thành mili giây; sai thì null. */
  function parseTime(s) { const v = String(s).trim(), m = ONE.exec(v); if (m) return ms(m[1], m[2], m[3], m[4]); return /^\d+(?:[.,]\d+)?$/.test(v) ? Math.round(parseFloat(v.replace(',', '.')) * 1000) : null; }
  function formatTime(t, sep, short) { t = Math.max(0, Math.round(t)); const p = (n, k) => String(n).padStart(k || 2, '0'), h = Math.floor(t / 36e5), b = `${p(Math.floor(t / 6e4) % 60)}:${p(Math.floor(t / 1000) % 60)}${sep || ','}${p(t % 1000, 3)}`; return short && !h ? b : `${p(h)}:${b}`; }
  function parse(input) {
    const src = String(input).replace(/^\uFEFF/, '').replace(/\u0000/g, '').replace(/\r\n?/g, '\n'), vtt = /^\s*WEBVTT/.test(src), L = src.split('\n'), cues = [], warn = []; let skipped = 0;
    let cur = null, last = 0; const at = [];
    L.forEach((l, i) => { if (l.includes('>') && LINE.test(l)) at.push(i); });
    at.forEach((i, k) => {
      const m = LINE.exec(L[i]), start = ms(m[1], m[2], m[3], m[4]), end = ms(m[5], m[6], m[7], m[8]); let to = k + 1 < at.length ? at[k + 1] : L.length; const body = [];
      if (vtt) { for (let j = i + 1; j < to && L[j].trim(); j++) body.push(L[j]); }
      else {
        // dòng số thứ tự nằm ngay trên mốc giờ kế tiếp
        if (k + 1 < at.length && /^\s*\d+\s*$/.test(L[to - 1]) && to - 1 > i) { const n = +L[to - 1], own = /^\s*\d+\s*$/.test(L[i - 1] || '') ? +L[i - 1] : NaN; if (to - 1 === i + 1 || !L[to - 2].trim() || n === own + 1) to--; }
        for (let j = i + 1; j < to; j++) body.push(L[j]);
      }
      let text = body.join('\n').replace(/&nbsp;/gi, ' ').replace(/[\u200b\u200e\u200f\u2060]/g, ''); if (vtt) text = text.replace(/&lrm;|&rlm;/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      text = tidy(text); if (!text) { skipped++; return; }
      cur = { start, end, text, o: [cues.length, cues.length] }; const set = (m[9] || '').trim(); if (vtt && set) cur.set = set; cues.push(cur); if (start < last) warn.order = true; last = start;
    });
    return { cues, format: vtt ? 'vtt' : 'srt', skipped };
  }
  function serialize(cues, format, o) {
    o = o || {}; const nl = o.crlf ? '\r\n' : '\n', bom = o.bom ? '\uFEFF' : ''; let s;
    if (format === 'txt') s = cues.map((c) => (isDialog(c.text) ? plain(c.text) : flat(c.text))).join('\n') + '\n';
    else if (format === 'vtt') s = 'WEBVTT\n\n' + cues.map((c, i) => `${i + 1}\n${formatTime(c.start, '.')} --> ${formatTime(c.end, '.')}${c.set ? ' ' + c.set : ''}\n${escVtt(tidy(c.text))}\n`).join('\n');
    else s = cues.map((c, i) => `${i + 1}\n${formatTime(c.start)} --> ${formatTime(c.end)}\n${tidy(c.text)}\n`).join('\n');
    return bom + (nl === '\n' ? s : s.replace(/\n/g, nl));
  }
  const escVtt = (s) => { let out = '', at = 0; const e = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); for (const m of s.matchAll(TAG)) { if (m[0][0] === '{') continue; out += e(s.slice(at, m.index)) + m[0]; at = m.index + m[0].length; } return out + e(s.slice(at)); };
  /** Đọc byte của tệp: UTF-8, UTF-16 có BOM, hoặc bảng mã Windows tiếng Việt cũ. */
  function decode(u8) {
    const D = (n, f) => new TextDecoder(n, { fatal: !!f }).decode(u8);
    if (u8[0] === 0xff && u8[1] === 0xfe) return D('utf-16le'); if (u8[0] === 0xfe && u8[1] === 0xff) return D('utf-16be');
    try { return D('utf-8', true); } catch (e) { try { return nfc(D('windows-1258')); } catch (e2) { return D('utf-8'); } }
  }
  /** Chỉ có lời, chưa có giờ: tạo giờ tạm theo tốc độ đọc. */
  function fromPlain(text, speed) { let t = 0; const cues = []; for (const l of tidy(nfc(String(text)).replace(/\r\n?/g, '\n')).split('\n')) { if (!l) continue; const d = Math.max(1000, Math.round((flat(l).length / (speed || 14)) * 1000)); cues.push({ start: t, end: t + d, text: l, o: [cues.length, cues.length] }); t += d + 100; } return cues; }

  /** Kiểm tra dữ liệu câu lấy từ bản lưu, bỏ những gì không hợp lệ. */
  function safeCues(list) {
    if (!Array.isArray(list)) return null; const out = [], num = (x) => typeof x === 'number' && isFinite(x) && x >= 0 && x < 4e8;
    for (const c of list) { if (!c || typeof c.text !== 'string' || !num(c.start) || !num(c.end)) continue; const t = tidy(c.text); if (!t) continue; const q = { start: Math.round(c.start), end: Math.round(c.end), text: t, o: Array.isArray(c.o) && num(c.o[0]) && num(c.o[1]) ? [c.o[0] | 0, c.o[1] | 0] : [-1, -1] }; if (c.brk) q.brk = true; if (c.lock) q.lock = true; if (typeof c.set === 'string') q.set = c.set.replace(/[\r\n]/g, ' '); out.push(q); }
    return out;
  }
  /** Câu đang chiếu ở thời điểm t (tìm nhị phân theo giờ bắt đầu). */
  function cueAt(cues, t) { let a = 0, b = cues.length - 1, r = -1; while (a <= b) { const m = (a + b) >> 1; if (cues[m].start <= t) { r = m; a = m + 1; } else b = m - 1; } return r; }

  return { parse, serialize, decode, fromPlain, safeCues, parseTime, formatTime, tone, nfc, clean, plain, flat, key, strip, syllables, segment, tokens, units, keepSet, wrap, resplit, splitCue, mergeCues, cutBetween, analyze, cps, fixTiming, shift, stretchFps, syncTwo, countFind, replaceAll, mapText, fixAll, cueAt, size };
});
