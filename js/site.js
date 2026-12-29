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

/* 5. Anatomy guide. The table below the figure holds the content; this draws it on the body. */
const lab = $('.anatomy');
if (lab) {
  const stage = $('.stage', lab), wires = $('.wires', lab), card = $('.chart-card', lab), bubble = $('.bubble', lab), beam = $('.beam', lab), scan = $('#scan'), note = $('#part-note'), box = $('#part');
  const NS = 'http://www.w3.org/2000/svg', IW = 864, IH = 1152;
  const own = (el, bn) => { const c = el.cloneNode(true); const b = $('[lang=bn]', c), t = b.textContent; b.remove(); return bn ? t : c.textContent.trim(); };
  const parts = $$('tbody tr', lab).map(r => { const d = r.dataset, [a, b, c, e] = r.children, l = $('a', c); return { id: d.id, x: +d.x, y: +d.y, z: +d.z, side: d.side, k: d.k, urgent: d.u, name: own(a), bn: own(a, 1), doc: own(b), docbn: own(b, 1), dep: l.textContent, href: l.getAttribute('href'), why: e.textContent.split(', '), find: (d.w + ' ' + [...r.children].map(x => x.textContent).join(' , ')).toLowerCase() }; });
  const onBody = parts.filter(p => p.z).sort((a, b) => a.y - b.y); let now = null, W = 0, H = 0, f = 1, ox = 0, timer = 0;
  for (const p of onBody) {
    p.label = document.createElement('button'); p.label.type = 'button'; p.label.className = 'tagline ' + p.k + ' ' + p.side; p.label.textContent = p.name; p.label.onclick = () => { stop(); show(p); }; stage.append(p.label);
    p.label.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !timer) show(p); });
    p.g = document.createElementNS(NS, 'g'); p.g.setAttribute('class', p.k); p.line = document.createElementNS(NS, 'polyline'); p.pin = document.createElementNS(NS, 'circle'); p.ring = document.createElementNS(NS, 'circle'); p.ring.setAttribute('class', 'echo'); p.pin.setAttribute('class', 'pin'); p.g.append(p.line, p.ring, p.pin); wires.append(p.g);
  }
  /* The breastbone hides the heart in the picture, so it lights up when chosen */
  const beat = document.createElementNS(NS, 'g'); beat.setAttribute('class', 'beatheart'); beat.innerHTML = '<path d="M0 26-27-1a17 17 0 0 1 27-21A17 17 0 0 1 27-1z"/>'; wires.prepend(beat);
  const layout = () => {
    const r = stage.getBoundingClientRect(); if (r.width < 50) return; W = r.width; H = r.height; f = H / IH; ox = (W - IW * f) / 2; wires.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const wide = W > 600, gap = 47;
    for (const s of ['L', 'R']) {
      const list = onBody.filter(p => p.side === s); let y = 0;
      list.forEach(p => { p.ly = Math.max(y, p.y * f); y = p.ly + gap; });
      for (let i = list.length - 1, max = H - 24; i >= 0; i--) { list[i].ly = Math.min(list[i].ly, max); max = list[i].ly - gap; }
    }
    for (const p of onBody) {
      p.px = ox + p.x * f; p.py = p.y * f; p.label.style.top = p.ly + 'px';
      for (const c of [p.pin, p.ring]) { c.setAttribute('cx', p.px); c.setAttribute('cy', p.py); } p.pin.setAttribute('r', wide ? 5 : 4.5); p.ring.setAttribute('r', 13);
      const lw = p.label.offsetWidth, a = p.side === 'L' ? lw + 6 : W - lw - 6, elbow = p.side === 'L' ? Math.min(a + 34, p.px - 12) : Math.max(a - 34, p.px + 12);
      p.line.setAttribute('points', wide ? `${a},${p.ly} ${elbow},${p.ly} ${p.px},${p.py}` : '');
    }
    const hp = onBody.find(p => p.id === 'heart'); beat.setAttribute('transform', `translate(${hp.px - 6 * f} ${hp.py}) scale(${f * 1.5}) rotate(18)`);
    if (now) place(now);
  };
  const place = p => {
    stage.classList.toggle('free', !p.z); if (!p.z) return;
    stage.style.setProperty('--x', p.px + 'px'); stage.style.setProperty('--y', p.py + 'px'); stage.style.setProperty('--r', Math.max(p.z * f * .9, 24) + 'px');
    bubble.innerHTML = ''; const b = document.createElement('b'); b.textContent = p.name; bubble.append(b, p.doc);
    const under = p.py < H * .2, half = 100; bubble.style.left = Math.min(W - half - 6, Math.max(half + 6, p.px)) + 'px'; bubble.style.top = p.py + (under ? 34 : -34) + 'px'; bubble.classList.toggle('under', under);
  };
  const show = p => {
    if (p === now) return; now = p; note.textContent = '';
    onBody.forEach(q => { q.label.classList.toggle('on', q === p); q.label.setAttribute('aria-pressed', q === p); q.g.classList.toggle('on', q === p); }); if (p.g) wires.append(p.g);
    $$('[data-go]', lab).forEach(b => { b.classList.toggle('on', b.dataset.go === p.id); b.setAttribute('aria-pressed', b.dataset.go === p.id); });
    card.className = 'chart-card ' + p.k; card.classList.toggle('icon', !p.z); lab.classList.toggle('heart-on', p.id === 'heart');
    if (p.z) { const S = $('.scope', card).clientWidth || 260, m = S / 2 / p.z, l = $('.lens', card).style; l.backgroundSize = `${IW * m}px auto`; l.backgroundPosition = `${S / 2 - p.x * m}px ${S / 2 - p.y * m}px`; }
    else { const i = $('.lens-icon', card); i.innerHTML = ''; i.append($(`[data-go="${p.id}"] .ico`, lab).cloneNode(true)); }
    $('h3', card).textContent = p.name; $('.who > .bn', card).textContent = p.bn; $('.doc', card).textContent = p.doc; $('.docbn', card).textContent = p.docbn; $('.dep', card).textContent = p.dep;
    $('.why', card).replaceChildren(...p.why.map(t => { const l = document.createElement('li'); l.textContent = t; return l; }));
    const u = $('.urgent', card); u.textContent = p.urgent; u.hidden = !p.urgent; $('a.btn', card).setAttribute('href', p.href);
    if (W) place(p);
  };
  /* Touch anywhere on the figure: the nearest part answers */
  const near = e => { const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, d = 1e9; for (const p of onBody) { const q = Math.hypot(p.px - x, p.py - y) / Math.max(p.z * f, 12); if (q < d) { d = q; best = p; } } return Math.abs(x - W / 2) < 280 * f ? best : null; };
  stage.addEventListener('click', e => { if (e.target.closest('button')) return; const p = near(e); if (p) { stop(); show(p); } });
  $$('[data-go]', lab).forEach(b => b.addEventListener('click', () => { stop(); show(parts.find(p => p.id === b.dataset.go)); if (innerWidth < 1000) card.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }));
  /* The scan: a beam travels down and each part reports as it passes */
  const stop = () => { clearTimeout(timer); timer = 0; stage.classList.remove('scanning'); $('span', scan).textContent = 'Scan the body'; };
  const run = i => { if (i >= onBody.length) return stop(); const p = onBody[i]; beam.style.top = p.py + 'px'; show(p); timer = setTimeout(run, 1700, i + 1); };
  scan.addEventListener('click', () => { if (timer) return stop(); stage.classList.add('scanning'); $('span', scan).textContent = 'Stop the scan'; if (innerWidth < 1000) stage.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); now = null; run(0); });
  /* Search over names, doctors, illnesses and everyday Bangla words */
  const look = () => {
    const q = box.value.trim().toLowerCase(); if (q.length < 2) { note.textContent = ''; return null; }
    const words = q.split(/\s+/).filter(w => w.length > 1), begins = (p, w) => p.find.split(/[^\p{L}\p{M}\p{N}-]+/u).some(t => t.startsWith(w));
    let best = null, top = 0; for (const p of parts) { const s = (p.find.includes(q) ? 3 : 0) + (p.name.toLowerCase().startsWith(q) || p.bn.startsWith(q) ? 4 : 0) + words.filter(w => begins(p, w)).length + (p.why.some(t => t.toLowerCase().includes(q)) ? 2 : 0) + (p.why.some(t => t.toLowerCase().startsWith(q)) ? 2 : 0); if (s > top) { top = s; best = p; } }
    if (best) { stop(); show(best); note.textContent = `${best.name}: ${best.doc}`; } else note.textContent = 'No match. Try a body part, such as kidney or চোখ.'; return best;
  };
  box.addEventListener('input', look); $('form', lab).addEventListener('submit', e => { e.preventDefault(); if (look() && innerWidth < 1000) { box.blur(); card.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); } });
  new ResizeObserver(() => { layout(); if (now) { const p = now; now = null; show(p); } }).observe(stage);
  if (document.fonts) document.fonts.ready.then(layout);
  show(onBody.find(p => p.id === 'heart'));
}
}
