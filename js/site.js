/* Better Health Space Hospital Foundation: small interactive pieces.
   The page reads fully without this file. */
{
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const seen = (el, fn, opt) => new IntersectionObserver(e => fn(e[e.length - 1].isIntersecting), opt).observe(el);

/* 1. Living mosaic: tiles turn by themselves and under the pointer */
for (const box of $$('.live')) {
  const tiles = $$('.r', box); let on = false;
  const turn = t => { t._a = (t._a || 0) + 90; t.style.transform = `rotate(${t._a}deg)`; };
  tiles.forEach(t => t.closest('svg').addEventListener('pointerenter', () => calm || turn(t)));
  seen(box, v => { on = v; });
  if (!calm) setInterval(() => { if (on && !document.hidden) turn(tiles[Math.random() * tiles.length | 0]); }, 520);
}

/* 2. The 990: people gather into a number, a queue, then a heart */
const scene = $('.scene');
if (scene) {
  const N = 990, cv = $('canvas', scene), cx = cv.getContext('2d'), says = $$('.say', scene);
  const colours = ['#ff6a5b', '#ffc23d', '#ff8fb8', '#63c7f5', '#4fd6a5', '#dff03a', '#ffffff'];
  const sprites = colours.map(c => {
    const s = document.createElement('canvas'); s.width = 48; s.height = 64; const g = s.getContext('2d'); g.fillStyle = c;
    g.beginPath(); g.arc(24, 14, 12, 0, 7); g.fill();
    g.beginPath(); g.moveTo(4, 62); g.lineTo(4, 46); g.arc(20, 46, 16, Math.PI, 1.5 * Math.PI); g.lineTo(28, 30); g.arc(28, 46, 16, 1.5 * Math.PI, 0); g.lineTo(44, 62); g.closePath(); g.fill();
    return s;
  });
  const people = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), c: (i * 5 + (i / 7 | 0)) % 7, k: .035 + Math.random() * .05, p: Math.random() * 6.3 }));
  let W = 0, H = 0, sets = null, stage = -1, bed = null, live = false, raf = 0, size = 10, want = 10, mx = -999, my = -999, bedA = 0;

  /* Pick exactly 990 evenly spread points inside a drawn shape */
  const sample = (w, h, paint) => {
    const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; paint(g);
    const d = g.getImageData(0, 0, w, h).data; let pts = [], step = Math.sqrt(w * h / N);
    for (; step > 2; step *= .97) { pts = []; for (let r = 0, y = step / 2; y < h; y += step, r++) for (let x = step / 2 + (r % 2 ? step / 2 : 0); x < w; x += step) if (d[((y | 0) * w + (x | 0)) * 4 + 3] > 128) pts.push([x, y]); if (pts.length >= N) break; }
    return { step, pts: Array.from({ length: N }, (_, i) => pts[i * pts.length / N | 0]) };
  };
  const layout = () => {
    const r = cv.getBoundingClientRect(); if (r.width < 50) return;
    W = r.width; H = r.height; const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wide = W > 900, bx = wide ? W * .43 : W * .05, by = wide ? H * .15 : H * .43, bw = (wide ? W * .53 : W * .9) | 0, bh = (wide ? H * .77 : H * .52) | 0;
    const place = s => ({ size: s.step * 1.02, pts: s.pts.map(([x, y]) => [x + bx, y + by]).sort((a, b) => a[0] - b[0] || a[1] - b[1]) });
    const digits = place(sample(bw, bh, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 200; const set = () => { g.font = `700 ${f}px "Instrument Sans", Arial, sans-serif`; }; set(); f *= bw * .98 / g.measureText('990').width; set(); const tall = Math.min(1.75, Math.max(1, bh * .92 / (f * .74))); g.translate(bw / 2, bh / 2); g.scale(1, tall); g.fillText('990', 0, f * .04); }));
    const heart = place(sample(bw, bh, g => { const s = Math.min(bw / 100, bh / 92), x = bw / 2, y = bh / 2 - 46 * s; g.beginPath(); g.moveTo(x, y + 92 * s); g.bezierCurveTo(x - 20 * s, y + 74 * s, x - 50 * s, y + 56 * s, x - 50 * s, y + 27 * s); g.bezierCurveTo(x - 50 * s, y - 6 * s, x - 12 * s, y - 8 * s, x, y + 16 * s); g.bezierCurveTo(x + 12 * s, y - 8 * s, x + 50 * s, y - 6 * s, x + 50 * s, y + 27 * s); g.bezierCurveTo(x + 50 * s, y + 56 * s, x + 20 * s, y + 74 * s, x, y + 92 * s); g.fill(); }));
    /* One line, folded back and forth, with the bed at its head */
    const b = Math.min(bw * .34, 230), top = b * .5, qh = bh - top - 14, R = Math.max(5, Math.round(Math.sqrt(N / 1.45 * qh / bw))), gap = qh / R, sp = (R * bw + bw - b * 1.12) / N, q = [];
    for (let i = 0; i < N; i++) { let d = i * sp; const first = bw - b * 1.12; if (d < first) q.push([bx + b * 1.12 + d, by + top - gap * .2]); else { d -= first; const row = d / bw | 0, t = d % bw; q.push([row % 2 ? bx + t : bx + bw - t, by + top + gap * (row + .8)]); } }
    bed = { x: bx, y: by, w: b };
    sets = [digits, { size: Math.min(gap * .92, sp * 1.75), pts: q }, heart];
    if (!people.ok) { people.forEach(p => { p.x *= W; p.y *= H; }); people.ok = 1; }
    go(stage, true);
  };
  const go = (s, force) => {
    if (s === stage && !force) return; stage = s;
    says.forEach((e, i) => { e.classList.toggle('on', i === Math.max(0, s)); e.inert = i !== Math.max(0, s); });
    if (!sets) return; const set = sets[Math.max(0, s)]; want = set.size;
    const order = people.slice().sort((a, b) => s === 1 ? a.y - b.y : a.x - b.x || a.y - b.y);
    order.forEach((p, i) => { p.tx = set.pts[i][0]; p.ty = set.pts[i][1]; });
    if (calm) { people.forEach(p => { p.x = p.tx; p.y = p.ty; }); size = want; bedA = s === 1 ? 1 : 0; draw(0); } else wake();
  };
  const rr = (x, y, w, h, r, c) => { cx.fillStyle = c; cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); cx.fill(); };
  const draw = t => {
    cx.clearRect(0, 0, W, H);
    if (bedA > .01) { const { x, y, w } = bed, u = w / 100; cx.globalAlpha = bedA; rr(x, y, 5 * u, 42 * u, 2.5 * u, '#fff'); rr(x + 93 * u, y + 16 * u, 5 * u, 26 * u, 2.5 * u, '#fff'); rr(x + 4 * u, y + 22 * u, 91 * u, 12 * u, 2 * u, '#63c7f5'); rr(x + 7 * u, y + 11 * u, 24 * u, 11 * u, 4 * u, '#ffc23d'); rr(x + 34 * u, y + 9 * u, 58 * u, 13 * u, [5 * u, 9 * u, 0, 0], '#ff6a5b'); cx.globalAlpha = 1; }
    for (const p of people) { const mv = Math.min(1, (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y)) / 30), bob = calm ? 0 : Math.sin(t / (mv > .2 ? 70 : 520) + p.p) * (mv > .2 ? size * .16 : size * .05); cx.drawImage(sprites[p.c], p.x - size * .375, p.y - size * .5 + bob, size * .75, size); }
  };
  const tick = t => {
    raf = 0; if (!live || !sets) return; size += (want - size) * .06; bedA += ((stage === 1 ? 1 : 0) - bedA) * .08;
    const reach = W > 900 ? 95 : 60;
    for (const p of people) { let tx = p.tx, ty = p.ty; const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy); if (d < reach) { const f = (reach - d) / (d || 1); tx = p.x + dx * f; ty = p.y + dy * f; } p.x += (tx - p.x) * (d < reach ? .22 : p.k); p.y += (ty - p.y) * (d < reach ? .22 : p.k); }
    draw(t);
    /* On phones, rest once everyone has arrived */
    if (W < 900 && mx < -900 && Math.abs(want - size) < .05 && people.every(p => Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) < .6)) return;
    raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && live && !calm) raf = requestAnimationFrame(tick); };
  const onScroll = () => { const r = scene.getBoundingClientRect(); if (!r.height || r.top > innerHeight || r.bottom < 0) return; if (r.top > innerHeight * .6) return; const p = Math.max(0, -r.top) / Math.max(1, r.height - innerHeight); go(p < .3 ? 0 : p < .68 ? 1 : 2); };
  addEventListener('scroll', onScroll, { passive: true });
  scene.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; wake(); });
  for (const n of ['pointerleave', 'pointerup', 'pointercancel']) scene.addEventListener(n, () => { mx = my = -999; wake(); });
  seen(scene, v => { live = v; if (v) { onScroll(); wake(); } });
  new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 120 || !sets) layout(); }).observe(cv);
  if (document.fonts) document.fonts.ready.then(() => { if (W) layout(); });
  go(0, true);
}

/* 3. What has left the country while this page was open: $5 billion a year */
const tk = $('#ticker');
if (tk) {
  const start = Date.now(), f = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }); let on = false;
  const show = () => { tk.textContent = '$' + f.format((Date.now() - start) / 1000 * 5e9 / 31536000); };
  seen(tk, v => { on = v; show(); }); setInterval(() => on && show(), calm ? 1000 : 90);
}

/* 4. Problem explorer: the chosen colour floods the section */
const flood = $('.flood');
if (flood) {
  const tabs = $$('[role=tab]', flood), panes = $$('.prob', flood); let timer = 0;
  const pick = (n, focus) => {
    const b = tabs[n], k = b.className, r = flood.getBoundingClientRect(), q = $('.dot', b).getBoundingClientRect();
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
    panes.forEach((p, i) => p.classList.toggle('on', i === n)); if (focus) b.focus();
    $$('.wash', flood).slice(0, -1).forEach(w => w.remove());
    const w = document.createElement('i'); w.className = 'wash ' + k; w.style.setProperty('--x', q.left + q.width / 2 - r.left + 'px'); w.style.setProperty('--y', q.top + q.height / 2 - r.top + 'px');
    flood.prepend(w); flood.append(w); clearTimeout(timer);
    flood.style.setProperty('--on', getComputedStyle(b).getPropertyValue('--on'));
    timer = setTimeout(() => { flood.className = 'flood ' + k; flood.style.removeProperty('--on'); $$('.wash', flood).forEach(x => x.remove()); }, calm ? 0 : 720);
  };
  tabs.forEach((t, n) => { t.tabIndex = n ? -1 : 0; t.addEventListener('click', () => pick(n)); t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pick((n + d + 8) % 8, true); } }); });
}

/* 5. Body map */
const finder = $('.finder');
if (finder) {
  const res = $('.result', finder), all = $$('[data-c]', finder); let now = '';
  const pick = c => {
    if (c === now) return; now = c; const li = $(`.pick [data-c="${c}"]`, finder);
    all.forEach(a => a.classList.toggle('on', a.dataset.c === c)); res.className = 'result ' + li.dataset.k;
    $('h3', res).textContent = $('b', li).textContent; $('p', res).textContent = li.dataset.lead; $('a', res).setAttribute('href', li.getAttribute('href'));
  };
  $$('.figure a', finder).forEach(a => { a.addEventListener('click', e => { e.preventDefault(); pick(a.dataset.c); }); a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && pick(a.dataset.c)); });
  $$('.pick a', finder).forEach(a => { a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && pick(a.dataset.c)); a.addEventListener('focus', () => pick(a.dataset.c)); });
  pick('cardiology');
}
}
