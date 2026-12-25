/* app.js: giao diện. Mọi phép tính phụ đề nằm trong core.js. */
(function () {
  'use strict';
  const C = window.PhuDeCore, M = window.Motion, $ = (s) => document.querySelector(s), KEY = 'phu-de-viet';
  const h = (tag, props, ...kids) => { const e = document.createElement(tag); for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } for (const c of kids) if (c != null && c !== false) e.append(c); return e; };
  const NS = 'http://www.w3.org/2000/svg', svg = (box, d, cls) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', box); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
  const icon = (d) => { const s = svg('0 0 24 24', d, 'ic'); for (const [k, v] of [['width', 22], ['height', 22], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', 1.8], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) s.setAttribute(k, v); return s; };
  const X = 'M6 6l12 12M18 6L6 18', nf = (n) => Math.round(n).toLocaleString('vi-VN'), f1 = (n) => (isFinite(n) ? n.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : 'quá nhanh');

  const SAMPLE = `1
00:00:01,000 --> 00:00:05,900
Chúng tôi đến thành
phố Huế vào một sáng tháng mười
hai mưa phùn.

2
00:00:06,300 --> 00:00:10,400
Đường phố vắng, chỉ có mấy gánh bún
bò vừa nhóm bếp bên bờ sông

3
00:00:10,500 --> 00:00:14,900
Cô Hạnh dậy từ ba giờ, nấu nồi nước dùng đầu tiên trong ngày.

4
00:00:14,600 --> 00:00:15,200
Quán của

5
00:00:15,200 --> 00:00:18,400
cô nhỏ thôi, tám cái bàn gỗ kê sát vỉa

6
00:00:18,400 --> 00:00:20,600
hè dưới gốc phượng già.

7
00:00:21,000 --> 00:00:21,500
Vâng.

8
00:00:21,700 --> 00:00:25,600
- Một tô bao nhiêu vậy cô?
- Ba mươi lăm nghìn, con ngồi đi.

9
00:00:26,000 --> 00:00:28,500
♪ [Nhạc nền] ♪

10
00:00:29,000 --> 00:00:34,600
<i>Để mở được quán này, cô đã vay 720
triệu đồng của người thân và ngân
hàng.</i>

11
00:00:35,000 --> 00:00:37,300
Năm đầu kinh
doanh lỗ liên tục, có tháng chỉ bán được hai mươi tô một ngày.

12
00:00:38,900 --> 00:00:43,800
Nhưng cô vẫn giữ nguyên công thức của
bà ngoại, không bớt một thứ gia vị nào.

13
00:00:44,200 --> 00:00:48,300
Nồi nước dùng phải có sả, mắm
ruốc và xương ống ninh suốt đêm.

14
00:00:48,700 --> 00:00:53,900
Khách quen kể với nhau, rồi khách du
lịch tìm tới, đông nhất là dịp Tết Nguyên
đán.

15
00:00:54,300 --> 00:00:57,900
Có đoàn đi từ Đà
Nẵng ra chỉ để ăn sáng.

16
00:00:58,200 --> 00:01:02,900
Đến Thừa Thiên
Huế mà chưa ngồi quán vỉa hè thì coi như chưa tới.

17
00:01:03,300 --> 00:01:07,700
Buổi chiều, cô dọn hàng rồi đi bộ qua cầu Trường
Tiền ngắm dòng sông.

18
00:01:08,000 --> 00:01:09,600
Tay nghề không tự nhiên mà có, phải làm đi làm lại mỗi ngày.

19
00:01:12,000 --> 00:01:16,300
Con gái cô học công nghệ thông
tin, đang làm trang web cho quán.

20
00:01:16,800 --> 00:01:21,600
Hai mẹ con dự tính sang năm 2027 sẽ
mở thêm một chỗ nữa ở quận
1.

21
00:01:22,000 --> 00:01:26,400
Trời tối dần, phố đi
bộ lên đèn, quán lại bắt đầu đông khách.

22
00:01:26,800 --> 00:01:30,600
Cảm ơn các bạn đã theo dõi, hẹn gặp lại trong tập sau.
`;

  /* ---------- Trạng thái ---------- */
  const DEF = { preset: 'ngang', shape: 'ngang', maxChars: 42, maxLines: 2, cps: 17, gap: 80, minDur: 800, keep: ['mắm ruốc'], steps: { split: true, merge: true, time: true, strip: true, nfc: true }, bom: false };
  let docs = [], cur = 0, sel = 0, set = structuredCloneSafe(DEF), t = 0, playing = false, hold = false, edit = null, tab = 'chia', all = false, marks = [null, null], uid = 1, ko = null, saveBad = false;
  const undo = [], redo = [];
  function structuredCloneSafe(o) { return JSON.parse(JSON.stringify(o)); }
  const doc = () => docs[cur] || null, small = () => window.innerWidth < 1080;
  const opt = () => ({ maxChars: set.maxChars, maxLines: set.maxLines, cps: set.cps, keep: set.keep, ko, gap: set.gap, minDur: set.minDur, steps: set.steps });
  const refreshKeep = () => { ko = C.keepSet(set.keep, set.maxChars); };
  const makeDoc = (name, r, sample) => ({ id: uid++, name, cues: r.cues, orig: r.cues, fmt: r.format || 'srt', sample: !!sample });

  // Bản đang xem: bình thường là bản đã sửa, khi giữ nút thì là bản gốc.
  const cache = new WeakMap();
  function look(cues) { let m = cache.get(cues); if (!m || m.ko !== ko || m.cps !== set.cps || m.ml !== set.maxLines) { m = { ko, cps: set.cps, ml: set.maxLines, A: C.analyze(cues, opt()) }; cache.set(cues, m); } return m.A; }
  function view() {
    const d = doc(); if (!d) return { cues: [], A: { rows: [], sum: {} }, i: -1 };
    if (!hold) return { cues: d.cues, A: look(d.cues), i: Math.min(sel, d.cues.length - 1) };
    const c = d.cues[sel]; let i = c && c.o && c.o[0] >= 0 ? c.o[0] : C.cueAt(d.orig, c ? c.start : 0); i = Math.max(0, Math.min(d.orig.length - 1, i)); return { cues: d.orig, A: look(d.orig), i };
  }

  /* ---------- Lưu ---------- */
  let saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 400); }
  function saveNow() { try { localStorage.setItem(KEY, JSON.stringify(pack())); saveBad = false; } catch (e) { if (!saveBad && docs.some((d) => !d.sample)) { saveBad = true; toast('Trình duyệt không cho lưu tự động. Nhớ tải tệp về trước khi đóng trang.'); } } }
  const pack = () => ({ app: KEY, v: 1, cur, set, docs: docs.map((d) => ({ name: d.name, fmt: d.fmt, sample: d.sample, cues: d.cues, orig: d.orig })) });
  function unpack(j) {
    if (!j || j.app !== KEY || !Array.isArray(j.docs)) return null; const list = [];
    for (const d of j.docs) { const cues = C.safeCues(d && d.cues), orig = C.safeCues(d && d.orig); if (!cues || !orig || !cues.length) continue; list.push({ id: uid++, name: String(d.name || 'phu-de').slice(0, 200), fmt: d.fmt === 'vtt' ? 'vtt' : 'srt', sample: d.sample === true, cues, orig: orig.length ? orig : cues }); }
    if (j.docs.length && !list.length) return null;
    const s = structuredCloneSafe(DEF), q = j.set || {}, n = (k, a, b) => { const v = Number(q[k]); if (isFinite(v) && q[k] != null) s[k] = Math.round(Math.min(b, Math.max(a, v))); };
    n('maxChars', 8, 80); n('maxLines', 1, 3); n('cps', 5, 40); n('gap', 0, 2000); n('minDur', 100, 5000); if (['ngang', 'doc', 'rieng'].includes(q.preset)) s.preset = q.preset; if (['ngang', 'doc'].includes(q.shape)) s.shape = q.shape;
    if (Array.isArray(q.keep)) s.keep = q.keep.filter((x) => typeof x === 'string' && C.key(x).includes(' ')).map((x) => x.slice(0, 80)).slice(0, 2000); if (q.steps) for (const k in s.steps) if (typeof q.steps[k] === 'boolean') s.steps[k] = q.steps[k]; s.bom = q.bom === true;
    return { docs: list, set: s, cur: Math.min(Math.max(0, j.cur | 0), Math.max(0, list.length - 1)) };
  }

  /* ---------- Lịch sử ---------- */
  const snap = () => ({ docs, cur, sel });
  function commit(next, o) { undo.push(snap()); if (undo.length > 120) undo.shift(); redo.length = 0; docs = next; if (o && o.sel != null) sel = o.sel; if (o && o.cur != null) cur = o.cur; after(o); }
  function jump(from, to) { if (!from.length) return; edit = null; const s = from.pop(), now = snap(); to.push(now); const go = () => { docs = s.docs; cur = Math.min(s.cur, Math.max(0, docs.length - 1)); sel = s.sel; clampSel(); seekSel(); render(); }; travel(go, { ms: 380 }); save(); hideToast(); }
  function after(o) { o = o || {}; clampSel(); const go = () => { if (!playing) seekSel(); render(); if (o.travel) { reveal(); renderList(); } }; if (o.travel) travel(go, o.travel); else go(); save(); if (o.msg) toast(o.msg, true); }
  const clampSel = () => { const d = doc(); sel = d ? Math.max(0, Math.min(sel, d.cues.length - 1)) : 0; };
  const swap = (cues, o) => commit(docs.map((d, i) => (i === cur ? Object.assign({}, d, { cues }) : d)), o);
  /** Áp một phép sửa lên tệp đang mở hoặc mọi tệp. fn(cues) -> { cues, ... }; trả các kết quả đã đổi. */
  function each(fn, o, msg) {
    const res = [], next = docs.map((d, i) => { if (i !== cur && !(all && docs.length > 1)) return d; const r = fn(d.cues); res.push(r); return r.cues === d.cues || same(r.cues, d.cues) ? d : Object.assign({}, d, { cues: r.cues }); }), changed = next.some((d, i) => d !== docs[i]);
    if (changed) commit(next, Object.assign({}, o, { msg: msg(res) })); return changed;
  }
  const same = (a, b) => a.length === b.length && a.every((c, i) => c === b[i] || (c.text === b[i].text && c.start === b[i].start && c.end === b[i].end));

  /* ---------- Thông báo ---------- */
  let toastT = 0, dropped = null;
  function toast(msg, canUndo) { dropped = null; const el = $('#toast'); $('#toastmsg').textContent = msg; $('#toastundo').hidden = !canUndo; const was = el.hidden; el.hidden = false; if (was) M.run(el, [{ opacity: 0, translate: small() ? '0 18px' : '0 -18px' }, { opacity: 1, translate: '0 0' }], { duration: 320 }); clearTimeout(toastT); toastT = setTimeout(hideToast, canUndo ? 9000 : 6000); }
  function hideToast() { clearTimeout(toastT); $('#toast').hidden = true; }
  function notice(msg) { const n = $('#notice'); n.replaceChildren(); n.hidden = !msg; if (msg) n.append(h('p', {}, msg), h('button', { type: 'button', 'aria-label': 'Đóng thông báo', onclick: () => notice('') }, icon(X))); }

  /* ---------- Vẽ chữ: mỗi tiếng một span, từ ghép có dấu nối ---------- */
  const TIE = 'M2 2c4 6.5 16 6.5 20 0', HR = 'M2 2c3 5 7 6.5 11 6.6', HL = 'M22 2c-3 5-7 6.5-11 6.6', real = (s) => /[\p{L}\p{N}]/u.test(s);
  function lines(box, row, prevTail) {
    // row.m.us: các cụm; row.ord: số thứ tự của tiếng đầu tiên trong cả tệp, dùng để dò từng tiếng bay đi đâu
    let ord = row.ord, li = -1, ln = null; const us = row.m.us;
    us.forEach((u, k) => {
      let un = null;
      u.words.forEach((w, j) => {
        const fresh = w.li !== li; if (fresh) { if (ln) box.append(ln, '\n'); ln = h('span', { class: 'ln' }); li = w.li; }
        const inner = h('span', { class: 'w' }, w.t); if (real(w.t)) inner.dataset.w = ord++;
        if (!j || fresh) { if (!fresh) ln.append(' '); un = h('span', { class: 'un' }); if (u.words.length > 1) un.dataset.u = k; ln.append(un); } else { const g = h('span', { class: 'gp' }, ' '); g.append(svg('0 0 24 8', TIE, 'tie')); un.append(g); }
        un.append(inner);
        const nx = u.words[j + 1]; if (nx && nx.li !== w.li) un.append(svg('0 0 24 8', HR, 'tie half rt')); if (j && fresh) un.append(svg('0 0 24 8', HL, 'tie half lt'));
        if (row.tail && k === us.length - 1 && j === u.words.length - 1) un.append(svg('0 0 24 8', HR, 'tie half rt')); if (prevTail && !k && !j) un.append(svg('0 0 24 8', HL, 'tie half lt'));
      });
    });
    if (ln) box.append(ln);
  }

  /* ---------- Màn chiếu ---------- */
  let shown = '';
  function renderStage(force) {
    const v = view(), box = $('#sub'), empty = !doc(); const c = v.cues[v.i], on = c && (!playing || (t >= c.start && t < c.end)), sig = on ? [v.i, hold, c.text, c.start, v.A.rows[v.i].tail, set.maxChars].join('|') : '';
    $('#leader').hidden = !empty; $('#screen').classList.toggle('empty', empty); $('#screen').classList.toggle('live-lead', empty); $('#origtag').hidden = !hold; $('#screen').dataset.shape = set.shape;
    if (!force && sig === shown) return; shown = sig; box.replaceChildren(); if (on) lines(box, v.A.rows[v.i], v.i && v.A.rows[v.i - 1].tail);
    renderRead(v);
  }
  function renderRead(v) {
    const el = $('#read'), c = v.cues[v.i]; el.replaceChildren(); if (!c) return; const r = v.A.rows[v.i];
    el.append('Câu ', h('b', {}, nf(v.i + 1)), '/' + nf(v.cues.length) + ', ', h(r.fast ? 'em' : 'b', {}, f1(r.m.cps)), ' ký tự/giây'); if (r.fast) el.append(', ', h('em', {}, 'đọc không kịp'));
    const cut = r.m.cut.concat(r.tail || []); if (cut.length) el.append(', tách đôi ', h('em', {}, '“' + cut.join('”, “') + '”'));
  }
  const shortT = (x) => C.formatTime(x, ',', true);

  /* ---------- Dải thời gian ---------- */
  const strip = $('#strip'), rib = $('#ribbon'), holes = [h('div', { class: 'holes t', 'aria-hidden': 'true' }), h('div', { class: 'holes b', 'aria-hidden': 'true' })]; strip.before(...holes);
  let rangeAt = null, pps = 40; const total = (c) => { let m = 0; for (let i = Math.max(0, c.length - 50); i < c.length; i++) m = Math.max(m, c[i].end); return m; };
  function renderRibbon(force) {
    const v = view(), time = hold && v.cues[v.i] ? v.cues[v.i].start : t, W = rib.clientWidth || window.innerWidth, half = (W / 2 / pps) * 1000; pps = small() ? 30 : 42;
    if (force || !rangeAt || Math.abs(time - rangeAt) > half * 0.8) {
      rangeAt = time; strip.replaceChildren(); let i = Math.max(0, C.cueAt(v.cues, time - half * 2) - 3); const lim = time + half * 2;
      for (; i < v.cues.length && v.cues[i].start < lim; i++) { const c = v.cues[i], r = v.A.rows[i], k = Math.min(1, r.m.cps / (set.cps * 1.6)), e = h('div', { class: 'cell' + (r.fast ? ' hot' : r.m.cps > set.cps * 0.85 ? ' near' : '') + (i === v.i ? ' on' : '') + (r.tail || r.m.cut.length ? ' cut' : '') }); e.dataset.i = i; e.style.cssText = `left:${((c.start / 1000) * pps).toFixed(1)}px;width:${(((c.end - c.start) / 1000) * pps).toFixed(1)}px;height:${(k * 100).toFixed(1)}%`; strip.append(e); }
    }
    for (const e of strip.children) e.classList.toggle('on', +e.dataset.i === v.i);
    const x = -(time / 1000) * pps; strip.style.transform = `translateX(${x.toFixed(2)}px)`; for (const q of holes) q.style.transform = `translateX(${(x % 26).toFixed(2)}px)`;
    const T = total(v.cues); $('#now').textContent = shortT(time); $('#total').textContent = '/ ' + shortT(T).split(',')[0]; $('#over-at').style.transform = `translateX(${T ? Math.min(100, (time / T) * 100).toFixed(3) : 0}%)`;
    rib.setAttribute('aria-valuemax', Math.round(T / 1000)); rib.setAttribute('aria-valuenow', Math.round(time / 1000)); rib.setAttribute('aria-valuetext', shortT(time));
  }
  let overFor = null;
  function renderOver() {
    const v = view(); if (overFor === v.A) return; overFor = v.A; const T = total(v.cues) || 1; let a = '', b = '', n = '', lx = -1;
    v.cues.forEach((c, i) => { const x = (c.start / T) * 1000, w = Math.max(0.6, ((c.end - c.start) / T) * 1000 - 0.5), r = v.A.rows[i], bad = r.fast || r.overlap || r.bad; if (r.cut) n += `M${(x + w - 1.5).toFixed(1)} -3h3v2.4h-3z`; if (!bad && v.cues.length > 1500 && x - lx < 0.9) return; lx = x; const p = `M${x.toFixed(1)} 0h${w.toFixed(1)}v10h-${w.toFixed(1)}z`; if (bad) b += p; else a += p; });
    $('#over-ok').setAttribute('d', a); $('#over-hot').setAttribute('d', b); $('#over-cut').setAttribute('d', n); $('#limitlab').textContent = `ngưỡng ${set.cps} ký tự/giây`;
  }

  /* ---------- Danh sách, chỉ vẽ phần nhìn thấy ---------- */
  const list = $('#list'), scr = $('#scroller'), padT = $('#padt'), padB = $('#padb'); let off = new Float64Array(1), offFor = null, live = new Map(); const seen = new WeakMap();
  const flagsOf = (r) => { const f = []; if (r.bad) f.push('Giờ kết thúc sớm hơn giờ bắt đầu'); if (r.overlap) f.push('Chồng giờ với câu sau'); if (r.fast) f.push('Đọc không kịp'); const cut = r.m.cut.concat(r.tail || []); if (cut.length) f.push('Tách đôi “' + cut.join('”, “') + '”'); if (r.long) f.push(r.m.lines.length > set.maxLines ? `${r.m.lines.length} dòng, quá ${set.maxLines}` : `Dòng dài ${Math.max(...r.m.lines)} ký tự, quá ${set.maxChars}`); return f; };
  const stateOf = (i, v) => (edit && edit.i === i && !hold ? 'e' : i === v.i ? 's' : 'n');
  function heightOf(i, v) { const c = v.cues[i], s = stateOf(i, v), m = seen.get(c); if (m && m[s]) return m[s]; const r = v.A.rows[i], per = small() ? (window.innerWidth < 640 ? 44 : 90) : 54; let n = 0; for (const L of r.m.lines) n += Math.max(1, Math.ceil(L / per)); return 50 + n * (window.innerWidth < 640 ? 24 : 25.5) + (flagsOf(r).length ? 25 : 0) + (s === 's' ? 54 : s === 'e' ? 220 : 0); }
  function offsets(v) { const n = v.cues.length; off = new Float64Array(n + 1); for (let i = 0; i < n; i++) off[i + 1] = off[i] + heightOf(i, v); offFor = v.cues; }
  const find = (y) => { let a = 0, b = off.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (off[m] <= y) a = m; else b = m - 1; } return Math.max(0, a); };
  function renderList(force) {
    const v = view(), n = v.cues.length; $('#cuecount').textContent = n ? `${nf(n)} câu` + (hold ? ' trong bản gốc' : '') : 'Chưa có câu nào'; $('#bug').hidden = hold || !v.A.rows.some(isBug);
    if (!n) { list.replaceChildren(h('li', { class: 'none' }, 'Mở hoặc dán một tệp phụ đề để bắt đầu.')); live.clear(); padT.style.height = padB.style.height = '0px'; offFor = null; return; }
    if (force || offFor !== v.cues) offsets(v);
    const sr = scr.getBoundingClientRect(), H = window.innerHeight, inner = !small(), base = inner ? sr.top - scr.scrollTop : sr.top, top = (inner ? Math.max(sr.top, 0) : 0) - base, bot = (inner && sr.height ? Math.min(sr.bottom, H) : H) - base;
    const a = Math.max(0, find(Math.max(0, top)) - 6), b = Math.min(n - 1, find(Math.max(0, bot)) + 6), next = new Map(), out = [];
    for (let i = a; i <= b; i++) { const c = v.cues[i], r = v.A.rows[i], s = stateOf(i, v), old = live.get(i); let e; if (old && old.c === c && old.r === r && old.s === s && old.hold === hold && !(force && s !== 'e')) e = old; else e = { c, r, s, hold, el: row(i, v, s) }; next.set(i, e); out.push(e.el); }
    live = next; let at = list.firstChild; if (at && at.classList.contains('none')) { list.replaceChildren(); at = null; }
    const want = new Set(out); for (const x of Array.from(list.children)) if (!want.has(x)) x.remove(); at = list.firstChild; for (const el of out) { if (el === at) at = at.nextSibling; else list.insertBefore(el, at); }
    let dirty = false; for (const [i, e] of next) { const q = e.el.offsetHeight; if (q > 0) { const m = seen.get(e.c) || {}; if (m[e.s] !== q) { if (Math.abs(off[i + 1] - off[i] - q) > 0.5) dirty = true; m[e.s] = q; seen.set(e.c, m); } } } if (dirty) offsets(v);
    padT.style.height = off[a] + 'px'; padB.style.height = off[n] - off[b + 1] + 'px'; list.setAttribute('start', a + 1);
  }
  const isBug = (r) => r.bad || r.overlap || r.fast || r.cut || r.long;
  function row(i, v, s) {
    const c = v.cues[i], r = v.A.rows[i], li = h('li', { class: 'row' + (r.fast ? ' fast' : ''), 'aria-current': s !== 'n' ? 'true' : null, 'aria-posinset': i + 1, 'aria-setsize': v.cues.length }); li.dataset.i = i;
    if (s === 'e') { li.append(editor(c, i)); return li; }
    const say = h('button', { class: 'say', type: 'button' }); lines(say, r, i && v.A.rows[i - 1].tail); const bar = h('i'); bar.style.width = Math.min(100, (r.m.cps / (set.cps * 1.6)) * 100).toFixed(0) + '%';
    li.append(h('div', { class: 'meta' }, h('span', { class: 'no' }, nf(i + 1)), h('b', {}, shortT(c.start)), h('span', {}, 'đến ' + shortT(c.end)), c.lock && h('span', { class: 'lk' }, 'giữ nguyên'), h('span', { class: 'meter', 'aria-hidden': 'true' }, bar), h('b', { class: 'rt2', title: 'ký tự mỗi giây' }, f1(r.m.cps))), say);
    const f = flagsOf(r); if (f.length) li.append(h('p', { class: 'flags' }, f.join('. ') + '.'));
    if (s === 's' && !hold) { const b = (label, act, extra) => h('button', Object.assign({ class: 'btn', type: 'button', 'data-act': act }, extra), label); li.append(h('div', { class: 'acts' }, b('Sửa', 'edit'), b('Tách đôi', 'split'), i < v.cues.length - 1 && b('Gộp với câu sau', 'merge'), b(c.lock ? 'Đang giữ nguyên' : 'Giữ nguyên dòng', 'lock', { 'aria-pressed': c.lock ? 'true' : 'false' }), b('Xóa', 'del'))); }
    return li;
  }
  function editor(c, i) {
    const cnt = h('p', { class: 'cnt', 'aria-live': 'polite' }), ta = h('textarea', { id: 'etext', rows: 3, value: edit.text, 'aria-label': 'Lời của câu ' + (i + 1), autocapitalize: 'off' }), a = h('input', { id: 'es', value: edit.a, autocomplete: 'off' }), b = h('input', { id: 'ee', value: edit.b, autocomplete: 'off' }), err = h('p', { class: 'err', role: 'alert', id: 'e-edit' });
    const upd = () => { edit.text = ta.value; edit.a = a.value; edit.b = b.value; const L = ta.value.split('\n').map((x) => C.flat(x).length), s = C.parseTime(a.value), e = C.parseTime(b.value), v = s != null && e != null && e > s ? C.cps({ start: s, end: e, text: ta.value }) : NaN; cnt.replaceChildren('Mỗi dòng: '); L.forEach((n, k) => cnt.append(k ? ' + ' : '', h(n > set.maxChars ? 'em' : 'span', {}, String(n)))); cnt.append(` ký tự (tối đa ${set.maxChars}). `); if (!isNaN(v)) cnt.append('Đọc ', h(v > set.cps ? 'em' : 'span', {}, f1(v)), ' ký tự/giây.'); };
    for (const x of [ta, a, b]) x.addEventListener('input', upd); upd();
    const box = h('div', { class: 'edit' }, ta, cnt, h('div', { class: 'line' }, h('div', { class: 'field sm' }, h('label', { htmlFor: 'es' }, 'Bắt đầu'), a), h('div', { class: 'field sm' }, h('label', { htmlFor: 'ee' }, 'Kết thúc'), b)), err, h('div', { class: 'line' }, h('button', { class: 'btn solid', type: 'button', 'data-act': 'done' }, 'Xong'), h('button', { class: 'btn', type: 'button', 'data-act': 'cut' }, 'Tách tại con trỏ'), h('button', { class: 'btn', type: 'button', 'data-act': 'cancel' }, 'Bỏ sửa')));
    box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); stopEdit(); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.target !== ta)) { if (e.target.closest('button')) return; e.preventDefault(); doneEdit(); } });
    return box;
  }
  /** Cuộn để câu đang chọn nằm trong khung nhìn. */
  function reveal(center) {
    const v = view(); if (v.i < 0) return; if (offFor !== v.cues) offsets(v); const y0 = off[v.i], y1 = off[v.i + 1];
    if (!small()) { const H = scr.clientHeight || 600; if (center || y0 < scr.scrollTop + 8 || y1 > scr.scrollTop + H - 8) scr.scrollTop = Math.max(0, y0 - H * 0.3); }
    else if (tab === 'cau') { const r = scr.getBoundingClientRect(); if (r.top > window.innerHeight * 0.6) return; const stick = set.shape === 'ngang' ? $('#screen').offsetHeight : 0, y = r.top + y0, yb = r.top + y1; if (y < stick || yb > window.innerHeight - 90) window.scrollTo(0, window.scrollY + y - stick - 40); }
  }

  /* ---------- Bàn điều khiển ---------- */
  function renderDesk() {
    const d = doc(), el = $('#diag'); el.replaceChildren(); const fix = $('#fix'); fix.disabled = !d; $('#save').disabled = !d; for (const s of ['#prev', '#play', '#next', '#hold']) $(s).disabled = !d;
    $('#undo').disabled = !undo.length; $('#redo').disabled = !redo.length; $('#allwrap').hidden = docs.length < 2; $('#all').checked = all; $('#alllab').textContent = `Áp dụng cho cả ${docs.length} tệp`; $('#fixlab').textContent = all && docs.length > 1 ? `Sửa cả ${docs.length} tệp` : 'Sửa cả tệp';
    for (const r of document.querySelectorAll('[name=preset]')) r.checked = r.value === set.preset;
    if (!d) { el.append('Mở một tệp phụ đề để xem có từ nào bị tách đôi, câu nào đọc không kịp.'); return; }
    const S = look(d.cues).sum, p = [], add = (n, txt, k) => n && p.push(h('button', { type: 'button', onclick: () => nextBug(k), title: 'Tới chỗ kế tiếp' }, nf(n) + ' ' + txt)); add(S.cut, 'từ ghép bị tách đôi', 'cut'); add(S.fast, 'câu đọc không kịp', 'fast'); add(S.long, `câu quá khổ ${set.maxLines} dòng × ${set.maxChars} ký tự`, 'long'); add(S.overlap, 'chỗ chồng giờ', 'overlap'); add(S.bad, 'câu sai giờ', 'bad');
    if (!p.length) el.append(h('span', { class: 'good' }, 'Tệp này ổn: '), 'không từ ghép nào bị tách, câu nào cũng kịp đọc.'); else { el.append('Tệp này có '); p.forEach((b, i) => el.append(i ? (i === p.length - 1 ? ' và ' : ', ') : '', b)); el.append('.'); }
  }
  function renderFiles() {
    const box = $('#files'); box.replaceChildren(...docs.map((d, i) => { const r = h('div', { class: 'reel' }, h('button', { class: 'nm', type: 'button', 'aria-pressed': i === cur ? 'true' : 'false', onclick: () => pickFile(i), title: d.name }, h('b', {}, d.name), h('span', {}, (d.sample ? 'dữ liệu mẫu, ' : '') + nf(d.cues.length) + ' câu')), h('button', { class: 'cl', type: 'button', 'aria-label': (d.sample ? 'Bỏ dữ liệu mẫu ' : 'Đóng tệp ') + d.name, title: d.sample ? 'Bỏ dữ liệu mẫu' : 'Đóng tệp', onclick: () => closeFile(i) }, icon(X))); if (i === cur) r.dataset.on = ''; return r; }));
  }
  function renderSet() {
    for (const [id, k] of [['#chars', 'maxChars'], ['#lines', 'maxLines'], ['#cps', 'cps'], ['#gap', 'gap'], ['#mind', 'minDur']]) if (document.activeElement !== $(id)) $(id).value = set[k];
    for (const e of document.querySelectorAll('[data-s]')) e.checked = set.steps[e.dataset.s]; $('#bom').checked = set.bom;
    $('#presethint').textContent = { ngang: 'Khổ ngang cho YouTube, tivi: 42 ký tự, 2 dòng.', doc: 'Khổ dọc cho TikTok, Reels, Shorts: 18 đến 22 ký tự, 1 hoặc 2 dòng.', rieng: 'Bạn đang dùng số tự chọn.' }[set.preset];
    $('#dictsize').textContent = `Đã có sẵn ${nf(C.size)} từ ghép, cộng tên riêng viết hoa và số kèm đơn vị như “720 triệu”. Thêm cụm nào ở đây thì cụm đó luôn nằm trọn một dòng.`;
    $('#chips').replaceChildren(...set.keep.map((w) => h('li', {}, h('span', {}, w), h('button', { type: 'button', 'aria-label': 'Bỏ cụm ' + w, onclick: () => dropKeep(w) }, icon(X)))));
    for (const i of [0, 1]) $('#q' + (i + 1)).textContent = marks[i] ? `Mốc ${i + 1}: đang ở ${shortT(marks[i].t)}, “${marks[i].x}”` : '';
  }
  function renderTabs() { if (!small() && tab === 'cau') tab = 'chia'; document.body.dataset.tab = tab; for (const b of document.querySelectorAll('[role=tab]')) { const on = b.id === 't-' + tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } for (const p of document.querySelectorAll('.panel')) p.classList.toggle('on', p.id === tab); }
  function render() { if (hold && !doc()) hold = false; renderFiles(); renderDesk(); renderSet(); renderStage(true); renderRibbon(true); renderOver(); renderList(true); countFind(); }
  function seekSel() { const d = doc(), c = d && d.cues[sel]; t = c ? c.start : 0; }

  /* ---------- Chuyển động chính: từng tiếng bay từ chỗ cũ sang dòng mới ---------- */
  const grab = (box) => { const m = new Map(), H = window.innerHeight; for (const e of box.querySelectorAll('[data-w]')) { const r = e.getBoundingClientRect(); if (r.bottom > -40 && r.top < H + 40) m.set(e.dataset.w, { r, x: e.textContent, e }); } return m; };
  function fly(box, was, o) {
    const now = [...box.querySelectorAll('[data-w]')].map((e) => ({ e, r: e.getBoundingClientRect() })), H = window.innerHeight, used = new Set(); let k = 0;
    for (const { e, r } of now) { if (r.bottom < -40 || r.top > H + 40) continue; const a = was.get(e.dataset.w), d = o.each ? Math.min(k++, 30) * o.each : 0;
      if (a && a.x === e.textContent) { used.add(e.dataset.w); const x = a.r.left - r.left, y = a.r.top - r.top, s = r.height ? a.r.height / r.height : 1; if (Math.abs(x) + Math.abs(y) > 1) M.run(e, [{ transform: `translate(${x}px,${y}px) scale(${s.toFixed(3)})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: o.ms, delay: d, easing: M.ease.soft }); }
      else M.run(e, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: o.ms * 0.6, delay: d + o.ms * 0.35 }); }
    return used;
  }
  let flashT = 0;
  function travel(change, o) {
    o = Object.assign({ ms: 620 }, o); if (M.reduced) { change(); return; }
    document.querySelectorAll('.ghost').forEach((g) => g.remove()); const S = $('#sub'), a = grab(S), b = small() && tab !== 'cau' ? new Map() : grab(list), fs = getComputedStyle(S).fontSize; change();
    const kept = fly(S, a, { ms: o.ms, each: o.snap ? 16 : 0 }); if (b.size) fly(list, b, { ms: o.ms, each: 0 });
    if (!o.snap) return;
    // tiếng nào sang câu sau thì bay xuống ô kế tiếp trên dải thời gian
    const nextCell = strip.querySelector('.on + .cell') || strip.querySelector('.on'), q = nextCell && nextCell.getBoundingClientRect(); let k = 0;
    if (q && kept.size) for (const [w, p] of a) { if (kept.has(w)) continue; const g = h('span', { class: 'ghost', 'aria-hidden': 'true' }, p.x); g.style.fontSize = fs; document.body.append(g); const an = M.run(g, [{ transform: `translate(${p.r.left}px,${p.r.top}px)`, opacity: 1 }, { opacity: 0.9, offset: 0.7 }, { transform: `translate(${q.left + Math.min(q.width - 8, k * 7)}px,${q.top + q.height / 2}px) scale(.2)`, opacity: 0 }], { duration: 720, delay: 60 + k * 26, easing: M.ease.inOut }); k++; an.finished.then(() => g.remove(), () => g.remove()); }
    // từ ghép chụm lại rồi nét nối vẽ ra bên dưới
    snapTies(S, o.ms * 0.72); M.stagger(strip.children, [{ transform: 'scaleY(.2)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { each: 14, duration: 460 });
    list.classList.add('flash'); list.querySelectorAll('.tie path').forEach((p) => M.run(p, [{ strokeDashoffset: 30 }, { strokeDashoffset: 0 }], { duration: 420, delay: o.ms * 0.8 })); clearTimeout(flashT); flashT = setTimeout(() => list.classList.remove('flash'), 2600);
  }
  function snapTies(box, delay) {
    box.querySelectorAll('[data-u]').forEach((u, i) => { const ws = u.querySelectorAll('.w'), d = delay + i * 70; if (ws.length < 2) return; const mid = (ws.length - 1) / 2;
      ws.forEach((w, j) => M.run(w, [{ translate: `${((j - mid) * 0.2).toFixed(2)}em 0` }, { translate: '0 0' }], { duration: 420, delay: d, easing: M.ease.spring }));
      u.querySelectorAll('.tie path').forEach((p, j) => M.run(p, [{ strokeDashoffset: 30 }, { strokeDashoffset: 0 }], { duration: 380, delay: d + 90 + j * 60 })); });
  }

  /* ---------- Chiếu và tua ---------- */
  let raf = 0, last = 0;
  function play(on) {
    const d = doc(); if (!d || on === playing) return; if (on && edit) stopEdit(); playing = on; document.body.classList.toggle('playing', on); $('#shot').classList.toggle('live', on); $('#play').setAttribute('aria-label', on ? 'Dừng' : 'Chiếu thử'); $('#play').title = on ? 'Dừng (phím cách)' : 'Chiếu thử (phím cách)';
    if (on) { if (t >= total(d.cues)) t = 0; last = performance.now(); raf = requestAnimationFrame(step); } else { cancelAnimationFrame(raf); renderStage(true); }
  }
  function step(now) {
    if (!playing) return; const d = doc(); if (!d) { play(false); return; } t += Math.min(250, now - last); last = now; const T = total(d.cues); if (t >= T) { t = T; follow(); play(false); return; } follow(); raf = requestAnimationFrame(step);
  }
  function follow() { const d = doc(), i = Math.max(0, C.cueAt(d.cues, t)); if (i !== sel) { sel = i; offFor = null; renderList(); reveal(); renderList(); } renderStage(); renderRibbon(); }
  function select(i, o) { const d = doc(); if (!d) return; i = Math.max(0, Math.min(d.cues.length - 1, i)); if (edit && edit.i !== i) { if (!doneEdit()) return; } sel = i; seekSel(); offFor = null; renderStage(); renderRibbon(); renderList(); if (!o || o.reveal !== false) { reveal(); renderList(); } }
  function seek(x) { const d = doc(); if (!d) return; t = Math.max(0, Math.min(total(d.cues), x)); const i = Math.max(0, C.cueAt(d.cues, t)); if (i !== sel) { if (edit && !doneEdit()) return; sel = i; offFor = null; renderList(); reveal(); renderList(); } renderStage(); renderRibbon(); }
  function nextBug(kind) { const d = doc(); if (!d) return; const R = look(d.cues).rows, n = R.length; for (let k = 1; k <= n; k++) { const i = (sel + k) % n; if (kind ? R[i][kind] : isBug(R[i])) { if (small() && kind) setTab('cau'); select(i); M.run($('#sub'), [{ opacity: 0.2 }, { opacity: 1 }], { duration: 180 }); return; } } }
  function setHold(on) { if (on === hold || (on && !doc())) return; if (on && edit && !doneEdit()) return; if (on) play(false); const go = () => { hold = on; offFor = null; renderStage(true); renderRibbon(true); renderOver(); renderList(true); reveal(true); renderList(); $('#hold').setAttribute('aria-pressed', on); $('#hold span').textContent = on ? 'Đang xem bản gốc' : 'Giữ để xem bản gốc'; }; travel(go, { ms: 300 }); }

  /* ---------- Sửa từng câu ---------- */
  function startEdit(i) { const d = doc(); if (!d || hold) return; play(false); const c = d.cues[i]; if (sel !== i) select(i); edit = { i, text: c.text, a: C.formatTime(c.start), b: C.formatTime(c.end) }; offFor = null; renderList(); reveal(); renderList(); const ta = $('#etext'); if (ta) { ta.focus({ preventScroll: true }); M.run(ta.parentNode, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 220 }); } }
  function stopEdit() { if (!edit) return; edit = null; offFor = null; renderList(); focusRow(); }
  const focusRow = () => { const b = list.querySelector('[aria-current] .say'); if (b) b.focus({ preventScroll: true }); };
  function doneEdit(cutAt) {
    if (!edit) return true; const d = doc(), c = d.cues[edit.i], a = C.parseTime(edit.a), b = C.parseTime(edit.b), txt = C.clean(C.nfc(edit.text), { tags: false, music: false }), E = (m) => { const e = $('#e-edit'); if (e) e.textContent = m; else { sel = edit.i; seekSel(); offFor = null; renderList(); reveal(true); renderList(); const e2 = $('#e-edit'); if (e2) e2.textContent = m; } return false; };
    if (a == null || b == null) return E('Giờ chưa đúng dạng. Ghi như 00:01:02,500 hoặc 1:02,5.'); if (b <= a) return E('Giờ kết thúc phải sau giờ bắt đầu.'); if (!txt) return E('Câu đang trống. Gõ lời vào, hoặc bỏ sửa rồi bấm Xóa.');
    const i = edit.i; let nc = c.text === txt && c.start === a && c.end === b ? c : Object.assign({}, c, { text: txt, start: a, end: b }), put = [nc]; if (cutAt != null) { put = C.splitCue(nc, opt(), [edit.text.slice(0, cutAt), edit.text.slice(cutAt)]); if (put.length < 2) return E('Đặt con trỏ giữa câu, ngay chỗ muốn tách.'); }
    edit = null; if (put.length === 1 && nc === c) { offFor = null; renderList(); focusRow(); return true; }
    let cues = d.cues.slice(); cues.splice(i, 1, ...put); let at = i; if (a !== c.start) { cues = cues.map((x, k) => [x, k]).sort((x, y) => x[0].start - y[0].start || x[1] - y[1]).map((x) => x[0]); at = cues.indexOf(put[0]); }
    swap(cues, { sel: at, travel: put.length > 1 ? { ms: 420, snap: false } : null }); focusRow(); return true;
  }
  const act = {
    edit: (i) => startEdit(i), done: () => doneEdit(), cancel: () => stopEdit(), cut: () => { const ta = $('#etext'); doneEdit(ta ? ta.selectionStart : 0); },
    split: (i) => { const d = doc(), r = C.splitCue(d.cues[i], opt()); if (r.length < 2) { toast('Câu này chỉ có một tiếng, không tách được.'); return; } const q = d.cues.slice(); q.splice(i, 1, ...r); swap(q, { travel: { ms: 460, snap: true }, msg: 'Đã tách làm hai câu, giờ chia theo số tiếng.' }); },
    merge: (i) => { const d = doc(); if (!d.cues[i + 1]) return; const q = d.cues.slice(); q.splice(i, 2, C.mergeCues(d.cues[i], d.cues[i + 1], opt())); swap(q, { travel: { ms: 460 }, msg: 'Đã gộp hai câu.' }); },
    lock: (i) => { const q = doc().cues.slice(), c = Object.assign({}, q[i]); if (c.lock) delete c.lock; else c.lock = true; q[i] = c; swap(q); focusRow(); },
    del: (i) => { const q = doc().cues.slice(); q.splice(i, 1); if (!q.length) { closeFile(cur); return; } swap(q, { travel: { ms: 320 }, msg: `Đã xóa câu ${i + 1}.` }); },
  };

  /* ---------- Sửa cả tệp ---------- */
  function fix() {
    if (!doc() || (edit && !doneEdit())) return; if (hold) setHold(false); play(false); const btn = $('#fix'), big = (all ? docs.reduce((n, d) => n + d.cues.length, 0) : doc().cues.length) > 1200;
    const run = () => {
      const c = doc().cues[sel], from = c ? c.start : 0, o0 = c && c.o ? c.o[0] : -1, before = all ? docs.reduce((n, d) => n + d.cues.length, 0) : doc().cues.length; let first = true, at = 0;
      const did = each((cues) => { const r = C.fixAll(cues, opt()); if (cues === doc().cues && first) { first = false; at = r.cues.findIndex((x) => o0 >= 0 && x.o && x.o[0] <= o0 && x.o[1] >= o0); if (at < 0) at = Math.max(0, C.cueAt(r.cues, from)); } return r; }, { get sel() { return at; }, travel: { ms: 660, snap: true } }, (res) => { const n = res.reduce((s, r) => s + r.cues.length, 0), k = res.reduce((s, r) => s + r.kept, 0), f = res.reduce((s, r) => s + look(r.cues).sum.fast, 0); return `${n === before ? `Đã sửa ${nf(n)} câu` : n < before ? `Đã sắp ${nf(before)} câu lại còn ${nf(n)}` : `Đã chia ${nf(before)} câu thành ${nf(n)}`}${k ? `, giữ liền ${nf(k)} từ ghép` : ''}.${f ? ` Còn ${nf(f)} câu đọc không kịp: rút bớt lời hoặc cho câu dài giờ hơn.` : ''}`; });
      btn.classList.remove('busy'); if (!did) toast('Tệp đã đúng khổ, không có gì phải sửa.'); renderDesk();
    };
    if (big) { btn.classList.add('busy'); $('#fixlab').textContent = 'Đang sửa…'; setTimeout(run, 40); } else run();
  }

  /* ---------- Tệp ---------- */
  function pickFile(i) { if (i === cur || (edit && !doneEdit())) return; play(false); hold = false; cur = i; sel = 0; marks = [null, null]; seekSel(); scr.scrollTop = 0; render(); save(); M.run($('#sub'), [{ opacity: 0 }, { opacity: 1 }], { duration: 240 }); M.stagger(list.children, [{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { each: 18, duration: 320 }); }
  function closeFile(i) { edit = null; play(false); hold = false; const d = docs[i], next = docs.filter((_, k) => k !== i); commit(next, { cur: Math.max(0, Math.min(i < cur ? cur - 1 : cur, next.length - 1)), sel: i === cur ? 0 : sel, msg: d.sample ? 'Đã bỏ dữ liệu mẫu.' : `Đã đóng ${d.name}.` }); if (!docs.length) M.run($('#leader'), [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], { duration: 620 }); }
  function addDocs(list2, msg) { play(false); hold = false; edit = null; marks = [null, null]; const keep = docs.filter((d) => !d.sample), next = keep.concat(list2); all = list2.length > 1 ? true : all && next.length > 1; scr.scrollTop = 0; commit(next, { cur: keep.length, sel: 0, msg }); M.run($('#sub'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 120 }); M.stagger(list.children, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { each: 22, duration: 380 }); }
  const read = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(new Uint8Array(r.result)); r.onerror = () => no(r.error); r.readAsArrayBuffer(f); });
  async function openFiles(files) {
    files = Array.from(files || []); if (!files.length) return; const good = [], bad = [];
    for (const f of files) {
      if (f.size > 12e6) { bad.push(`${f.name}: nặng quá 12 MB, chắc không phải phụ đề.`); continue; }
      try { const text = C.decode(await read(f)); if (/\.json$/i.test(f.name)) { if (restoreText(text)) return; bad.push(`${f.name}: không phải bản sao lưu của Phụ Đề Việt.`); continue; }
        const r = C.parse(text); if (r.cues.length) good.push(makeDoc(f.name, r)); else bad.push(`${f.name}: không thấy mốc giờ nào dạng 00:00:01,000 --> 00:00:03,000. Mở thử bằng Notepad, hoặc xuất lại tệp .srt.`); } catch (e) { bad.push(`${f.name}: không đọc được. Thử chép lời rồi dùng nút Dán.`); }
    }
    notice(bad.join(' ')); if (good.length) { const n = good.reduce((s, d) => s + d.cues.length, 0); addDocs(good, `Đã mở ${good.length > 1 ? good.length + ' tệp' : good[0].name}, ${nf(n)} câu.`); }
  }
  const stem = (d) => d.name.replace(/\.(srt|vtt|txt)$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').trim() || 'phu-de', fmt = () => (document.querySelector('[name=fmt]:checked') || {}).value || 'srt';
  const out = (d, f, plainNl) => C.serialize(d.cues, f, { bom: set.bom && !plainNl, crlf: f === 'srt' && !plainNl });
  function drop(data, name, type) { const u = URL.createObjectURL(new Blob([data], { type })), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  const TYPE = { srt: 'application/x-subrip', vtt: 'text/vtt', txt: 'text/plain;charset=utf-8' };
  function openSave() { if (!doc() || (edit && !doneEdit())) return; play(false); const d = doc(); $('#savewhat').textContent = `${d.name}, ${nf(d.cues.length)} câu.`; $('#dlall').hidden = docs.length < 2; $('#dlall').textContent = `Tải cả ${docs.length} tệp (.zip)`; $('#copymsg').textContent = ''; $('#copybox').hidden = true; $('#e-restore').textContent = ''; dlg('#d-save'); }
  function dlg(id) { const d = $(id); if (d.open) return; if (d.showModal) d.showModal(); else d.setAttribute('open', ''); M.run(d, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 340 }); }
  async function copy() { const s = out(doc(), fmt(), true); try { await navigator.clipboard.writeText(s); $('#copymsg').textContent = 'Đã chép. Dán vào chỗ bạn cần.'; } catch (e) { const b = $('#copybox'); b.hidden = false; b.value = s; b.focus(); b.select(); $('#copymsg').textContent = 'Trình duyệt chặn chép tự động. Phần chữ bên dưới đã được bôi đen, bấm Ctrl+C.'; } }
  function restoreText(text) { let j = null; try { j = unpack(JSON.parse(text)); } catch (e) { /* báo lỗi bên dưới */ } if (!j) return false; play(false); hold = false; edit = null; set = j.set; refreshKeep(); all = false; commit(j.docs, { cur: j.cur, sel: 0, msg: `Đã khôi phục ${j.docs.length} tệp.` }); return true; }

  /* ---------- Cài đặt ---------- */
  function setPreset(p) { set.preset = p; if (p === 'ngang') { set.shape = p; set.maxChars = 42; set.maxLines = 2; } if (p === 'doc') { set.shape = p; set.maxChars = 20; set.maxLines = 2; } changed(); }
  function changed() { refreshKeep(); offFor = null; render(); reveal(); renderList(); save(); }
  function setNum(k, v, a, b) { v = Math.round(Number(v)); if (!isFinite(v)) { renderSet(); return; } set[k] = Math.min(b, Math.max(a, v)); if (k === 'maxChars' || k === 'maxLines') { const c = set.maxChars, l = set.maxLines; if (set.preset === 'ngang' && (c !== 42 || l !== 2)) set.preset = 'rieng'; if (set.preset === 'doc' && (c < 18 || c > 22 || l > 2)) set.preset = 'rieng'; } changed(); }
  const LIM = { chars: ['maxChars', 8, 80], lines: ['maxLines', 1, 3], cps: ['cps', 5, 40], gap: ['gap', 0, 2000], mind: ['minDur', 100, 5000] };
  function addKeep(w) { const x = C.nfc(w).replace(/\s+/g, ' ').trim().slice(0, 80), k = C.key(x), e = $('#e-keep'); e.textContent = ''; if (!k.includes(' ')) { e.textContent = 'Cụm cần ít nhất hai tiếng, ví dụ “mắm ruốc”.'; return; } if (set.keep.some((q) => C.key(q) === k)) { e.textContent = 'Cụm này đã có trong danh sách.'; return; } if (x.length > set.maxChars) e.textContent = `Cụm dài ${x.length} ký tự, hơn khổ ${set.maxChars}, nên vẫn phải ngắt khi chia dòng.`; set.keep = set.keep.concat(x); $('#keep').value = ''; changed(); const c = $('#chips').lastElementChild; M.run(c, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: M.ease.spring }); }
  function dropKeep(w) { const was = set.keep; set.keep = was.filter((x) => x !== w); changed(); toast(`Đã bỏ “${w}” khỏi danh sách.`, true); dropped = () => { set.keep = was; changed(); }; }
  function setTab(x) { if (tab === x) return; tab = x; renderTabs(); if (x === 'cau') { offFor = null; renderList(true); } else M.run($('#' + x), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); }
  function countFind() { const d = doc(), q = $('#find').value, el = $('#fcount'); if (!q.trim() || !d) { el.textContent = ''; return { at: [] }; } const r = C.countFind(d.cues, q, { cs: $('#cs').checked, whole: $('#whole').checked }); el.textContent = r.hits ? `${nf(r.hits)} chỗ khớp trong ${nf(r.at.length)} câu.` : 'Không thấy chỗ nào khớp.'; return r; }

  /* ---------- Nối sự kiện ---------- */
  const on = (s, e, f) => $(s).addEventListener(e, f);
  function wire() {
    on('#undo', 'click', () => jump(undo, redo)); on('#redo', 'click', () => jump(redo, undo)); on('#toastundo', 'click', () => { if (dropped) { dropped(); dropped = null; hideToast(); } else jump(undo, redo); });
    on('#open', 'click', () => $('#file').click()); on('#lead-open', 'click', () => $('#file').click()); on('#file', 'change', (e) => { const f = Array.from(e.target.files || []); openFiles(f).then(() => { try { e.target.value = ''; } catch (x) { /* jsdom */ } }); });
    const paste = () => { $('#e-paste').textContent = ''; $('#pplain').hidden = true; dlg('#d-paste'); $('#ptext').focus(); }; on('#paste', 'click', paste); on('#lead-paste', 'click', paste); on('#lead-sample', 'click', () => addDocs([sample()], 'Đã mở dữ liệu mẫu.'));
    on('#pok', 'click', () => { const v = $('#ptext').value; if (!v.trim()) { $('#e-paste').textContent = 'Chưa có gì để mở. Dán nội dung phụ đề vào ô trên.'; return; } const r = C.parse(v); if (!r.cues.length) { $('#e-paste').textContent = 'Không thấy mốc giờ dạng 00:00:01,000 --> 00:00:03,000. Nếu đây chỉ là lời, có thể tạo giờ tạm rồi chỉnh sau.'; $('#pplain').hidden = false; return; } pasted(r); });
    on('#pplain', 'click', () => pasted({ cues: C.fromPlain($('#ptext').value, set.cps - 3), format: 'srt' })); const pasted = (r) => { $('#d-paste').close(); $('#ptext').value = ''; addDocs([makeDoc('phu-de-dan.' + r.format, r)], `Đã mở ${nf(r.cues.length)} câu.`); };
    on('#save', 'click', openSave); on('#bom', 'change', (e) => { set.bom = e.target.checked; save(); });
    on('#dl', 'click', () => { const d = doc(), f = fmt(); drop(out(d, f), `${stem(d)}-da-sua.${f}`, TYPE[f]); $('#copymsg').textContent = `Đã tải ${stem(d)}-da-sua.${f}.`; });
    on('#dlall', 'click', () => { const f = fmt(), used = new Set(); drop(window.XlsxLite.zip(docs.map((d) => { let n = stem(d), k = 2; while (used.has(n)) n = `${stem(d)}-${k++}`; used.add(n); return [`${n}-da-sua.${f}`, out(d, f)]; })), 'phu-de-da-sua.zip', 'application/zip'); $('#copymsg').textContent = `Đã tải ${docs.length} tệp trong một tệp .zip.`; }); on('#copy', 'click', copy);
    on('#backup', 'click', () => drop(JSON.stringify(pack()), 'phu-de-viet-sao-luu.json', 'application/json')); on('#restore', 'click', () => $('#rfile').click()); on('#rfile', 'change', async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; let ok = false; try { ok = restoreText(C.decode(await read(f))); } catch (x) { ok = false; } if (ok) $('#d-save').close(); else $('#e-restore').textContent = 'Tệp này không phải bản sao lưu của Phụ Đề Việt, hoặc đã hỏng. Chọn tệp phu-de-viet-sao-luu.json.'; try { e.target.value = ''; } catch (x) { /* jsdom */ } });
    on('#play', 'click', () => play(!playing)); on('#prev', 'click', () => select(sel - 1)); on('#next', 'click', () => select(sel + 1)); on('#bug', 'click', () => nextBug()); on('#fix', 'click', fix); on('#all', 'change', (e) => { all = e.target.checked; renderDesk(); });
    const H = $('#hold'); H.addEventListener('pointerdown', (e) => { if (e.button) return; try { H.setPointerCapture(e.pointerId); } catch (x) { /* không sao */ } setHold(true); }); for (const e of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) H.addEventListener(e, () => setHold(false)); H.addEventListener('contextmenu', (e) => e.preventDefault());
    H.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) setHold(true); } }); H.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setHold(false); } }); window.addEventListener('blur', () => setHold(false));
    for (const r of document.querySelectorAll('[name=preset]')) r.addEventListener('change', () => { if (r.checked) { setPreset(r.value); if (r.value === 'rieng' && !small()) setTab('chia'); } });
    for (const id in LIM) on('#' + id, 'change', (e) => setNum(LIM[id][0], e.target.value === '' ? NaN : e.target.value, LIM[id][1], LIM[id][2])); for (const b of document.querySelectorAll('[data-step]')) b.addEventListener('click', () => { const [id, n] = b.dataset.step.split(','); setNum(LIM[id][0], set[LIM[id][0]] + +n, LIM[id][1], LIM[id][2]); });
    for (const e of document.querySelectorAll('[data-s]')) e.addEventListener('change', () => { set.steps[e.dataset.s] = e.checked; save(); });
    const tabs = [...document.querySelectorAll('[role=tab]')]; for (const b of tabs) { b.addEventListener('click', () => setTab(b.id.slice(2))); b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); e.stopPropagation(); const v = tabs.filter((x) => small() || x.id !== 't-cau'), q = v[(v.indexOf(b) + d + v.length) % v.length]; setTab(q.id.slice(2)); q.focus(); }); }
    // danh sách
    list.addEventListener('click', (e) => { const li = e.target.closest('.row'); if (!li || hold) return; const i = +li.dataset.i, b = e.target.closest('[data-act]'); if (b) { act[b.dataset.act](i); return; } if (e.target.closest('.edit')) return; play(false); const y = li.getBoundingClientRect().top; select(i, { reveal: false }); const now = list.querySelector(`[data-i="${i}"]`), dy = now ? now.getBoundingClientRect().top - y : 0; if (Math.abs(dy) > 1) { if (small()) window.scrollBy(0, dy); else scr.scrollTop += dy; } if (e.detail === 0) focusRow(); }); list.addEventListener('dblclick', (e) => { const li = e.target.closest('.row'); if (li && !e.target.closest('.edit,.acts')) startEdit(+li.dataset.i); });
    let tick = 0; const scroll = () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; renderList(); }); }; scr.addEventListener('scroll', scroll, { passive: true }); window.addEventListener('scroll', scroll, { passive: true }); let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { renderTabs(); offFor = null; renderRibbon(true); renderList(); }, 120); });
    // dải thời gian: kéo để tua, chạm để nhảy
    let drag = null; rib.addEventListener('pointerdown', (e) => { if (!doc() || e.button) return; play(false); drag = { x: e.clientX, t, moved: false }; try { rib.setPointerCapture(e.pointerId); } catch (x) { /* không sao */ } }); rib.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; if (drag.moved) seek(drag.t - (dx / pps) * 1000); });
    rib.addEventListener('pointerup', (e) => { if (drag && !drag.moved) { const r = rib.getBoundingClientRect(); const x0 = t; seek(t + ((e.clientX - r.left - r.width * 0.3) / pps) * 1000); M.run(strip, [{ transform: `translateX(${-(x0 / 1000) * pps}px)` }, { transform: strip.style.transform }], { duration: 320 }); } drag = null; }); rib.addEventListener('pointercancel', () => { drag = null; }); rib.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); seek(t + d * 1000); });
    const ov = $('#over'); let od = false; const oseek = (e) => { const r = ov.getBoundingClientRect(), d = doc(); if (d && r.width) seek(((e.clientX - r.left) / r.width) * total(d.cues)); }; ov.addEventListener('pointerdown', (e) => { play(false); od = true; try { ov.setPointerCapture(e.pointerId); } catch (x) { /* không sao */ } oseek(e); }); ov.addEventListener('pointermove', (e) => { if (od) oseek(e); }); for (const e of ['pointerup', 'pointercancel']) ov.addEventListener(e, () => { od = false; });
    // thời gian
    const sh = (sign) => { const e = $('#e-shift'), v = parseFloat($('#shift').value.trim().replace(',', '.')); e.textContent = ''; if (!isFinite(v) || !/^[\d.,\s]+$/.test($('#shift').value)) { e.textContent = 'Ghi số giây, ví dụ 0,5 hoặc 12.'; return; } if (!v || !doc()) return; const from = $('#fromsel').checked ? sel : 0, ms = Math.round(v * 1000) * sign, hit = doc().cues.slice(from).filter((c) => c.start + ms < 0).length; each((c) => ({ cues: C.shift(c, ms, c === doc().cues ? from : 0) }), {}, () => `Đã dời ${from ? `từ câu ${from + 1}` : 'cả tệp'} ${sign < 0 ? 'sớm' : 'muộn'} hơn ${String(v).replace('.', ',')} giây.${hit ? ` ${hit} câu chạm mốc 0 nên bị dồn lại.` : ''}`); };
    on('#early', 'click', () => sh(-1)); on('#late', 'click', () => sh(1)); on('#shift', 'keydown', (e) => { if (e.key === 'Enter') sh(1); });
    const fr = (v) => ({ 23.976: 24000 / 1001, 29.97: 30000 / 1001 })[v] || +v; on('#fps', 'click', () => { const a = $('#fa').value, b = $('#fb').value, e = $('#e-fps'); e.textContent = a === b ? 'Hai tốc độ đang giống nhau, không cần đổi.' : ''; if (a !== b && doc()) each((c) => ({ cues: C.stretchFps(c, fr(a), fr(b)) }), {}, () => `Đã đổi giờ từ ${a} sang ${b} hình/giây.`); });
    for (const i of [0, 1]) on('#m' + (i + 1), 'click', () => { const d = doc(); if (!d) return; const c = d.cues[sel]; marks[i] = { t: c.start, x: C.flat(c.text).slice(0, 60) }; if (!$('#n' + (i + 1)).value) $('#n' + (i + 1)).value = C.formatTime(c.start, ',', true); renderSet(); $('#n' + (i + 1)).focus(); });
    on('#sync', 'click', () => { const e = $('#e-sync'), a = C.parseTime($('#n1').value), b = C.parseTime($('#n2').value); e.textContent = ''; if (!marks[0] || !marks[1]) { e.textContent = 'Chọn đủ hai câu mốc đã: bấm một câu trong danh sách rồi bấm “Lấy câu đang chọn”.'; return; } if (a == null || b == null) { e.textContent = 'Giờ đúng cần dạng 01:45,000 hoặc 00:01:45,000.'; return; } try { const q = C.syncTwo(doc().cues, marks[0].t, a, marks[1].t, b); marks = [null, null]; swap(q, { msg: 'Đã khớp giờ theo hai mốc.' }); } catch (x) { e.textContent = x.message; } });
    on('#timing', 'click', () => { if (doc() && !each((c) => ({ cues: C.fixTiming(c, opt()) }), {}, () => 'Đã gỡ chồng giờ và chỉnh khoảng hở.')) toast('Giờ đã ổn, không có gì phải sửa.'); });
    // chữ
    for (const i of ['#find', '#cs', '#whole']) { on(i, 'input', countFind); on(i, 'change', countFind); } on('#fnext', 'click', () => { const r = countFind(); if (!r.at.length) return; const i = r.at.find((x) => x > sel); select(i == null ? r.at[0] : i); });
    on('#freplace', 'click', () => { const q = $('#find').value; if (!q.trim() || !doc()) { $('#fcount').textContent = 'Gõ chữ cần tìm trước.'; return; } if (!each((c) => C.replaceAll(c, q, $('#rep').value, { cs: $('#cs').checked, whole: $('#whole').checked }), {}, (r) => `Đã thay ${nf(r.reduce((s, x) => s + x.hits, 0))} chỗ.`)) countFind(); });
    const txt = (f, msg) => { if (doc() && !each((c) => C.mapText(c, f), {}, (r) => msg.replace('#', nf(r.reduce((s, x) => s + x.changed, 0))) + (r.some((x) => x.removed) ? ` Bỏ ${nf(r.reduce((s, x) => s + x.removed, 0))} câu chỉ có nhạc.` : ''))) toast('Không có câu nào cần đổi.'); }; on('#tone-cu', 'click', () => txt((s) => C.tone(s, 'cu'), 'Đã đổi # câu sang kiểu hòa, thủy.')); on('#tone-moi', 'click', () => txt((s) => C.tone(s, 'moi'), 'Đã đổi # câu sang kiểu hoà, thuỷ.')); on('#striptags', 'click', () => txt((s) => C.clean(s), 'Đã dọn # câu.')); on('#tonfc', 'click', () => txt(C.nfc, 'Đã đưa # câu về Unicode dựng sẵn.'));
    on('#keepform', 'submit', (e) => { e.preventDefault(); addKeep($('#keep').value); });
    // kéo thả
    let deep = 0; const S = $('#screen'); window.addEventListener('dragenter', (e) => { e.preventDefault(); deep++; S.classList.add('dropping'); }); window.addEventListener('dragover', (e) => e.preventDefault()); window.addEventListener('dragleave', () => { if (--deep <= 0) { deep = 0; S.classList.remove('dropping'); } }); window.addEventListener('drop', (e) => { e.preventDefault(); deep = 0; S.classList.remove('dropping'); if (e.dataTransfer) openFiles(e.dataTransfer.files); });
    window.addEventListener('keydown', (e) => {
      const tg = e.target, typing = tg.matches && tg.matches('input:not([type=radio]):not([type=checkbox]),textarea,select'), k = e.key.toLowerCase(); if (document.querySelector('dialog[open]')) return;
      if ((e.ctrlKey || e.metaKey) && !typing && (k === 'z' || k === 'y')) { e.preventDefault(); if (k === 'y' || e.shiftKey) jump(redo, undo); else jump(undo, redo); return; } if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ' && !(tg.matches && tg.matches('button:not(.say),input,summary'))) { e.preventDefault(); play(!playing); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || (tg.matches && tg.matches('.say') && (e.key === 'ArrowUp' || e.key === 'ArrowDown'))) { if (tg.matches && tg.matches('input')) return; e.preventDefault(); const say = tg.matches && tg.matches('.say'); select(sel + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1)); if (say) focusRow(); } else if (e.key === 'Enter' && (tg === document.body || (tg.matches && tg.matches('[aria-current] .say')))) { e.preventDefault(); startEdit(sel); } else if (k === 'o' && !e.repeat) setHold(true);
    }); window.addEventListener('keyup', (e) => { if (e.key.toLowerCase() === 'o') setHold(false); if (e.key === ' ' && e.target.matches && e.target.matches('.say')) e.preventDefault(); }); window.addEventListener('pagehide', () => { clearTimeout(saveT); saveNow(); });
  }
  const sample = () => makeDoc('mot-ngay-o-hue.srt', C.parse(SAMPLE), true);

  /* ---------- Mở màn ---------- */
  let stored = null; try { stored = unpack(JSON.parse(localStorage.getItem(KEY))); } catch (e) { stored = null; }
  if (stored) { docs = stored.docs; set = stored.set; cur = stored.cur; } else docs = [sample()];
  refreshKeep(); if (small()) tab = 'cau'; seekSel(); wire(); renderTabs(); render();
  if (docs.length && !M.reduced) {
    M.run($('#shot'), [{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 760, easing: M.ease.inOut }); M.stagger(document.querySelectorAll('#sub .w'), [{ opacity: 0 }, { opacity: 1 }], { each: 22, delay: 420, duration: 220 });
    M.stagger(strip.children, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { each: 16, delay: 260, duration: 420 }); M.stagger(list.children, [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { each: 24, delay: 180, duration: 420 }); M.run($('.desk'), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { delay: 320, duration: 420 });
  }
})();
