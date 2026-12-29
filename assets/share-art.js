/* Draws the pictures people can share: the quiz result (quiz.js) and the member card (card.js), as a story
   (1080×1920), a square post (1080×1080) or a link preview (1200×630, saved as files by tools/build-share.mjs).
   Everything is drawn in the visitor's own browser. Nothing is uploaded or stored.

   Quiz result: 27 stars, one for each member state, join the campaign's gold ring until it is closed as far as the
   score goes. The others shine in the open sky, so every score gives a different picture and a low one is no
   less handsome than a high one. No star stands for a particular country.
   Member card: the member's own gold star in the middle of the ring, with a trail of light from their country.
   The fine engraving around it comes from their invite code, so no two are the same.
   As with the logo, white stars on a gold ring: never a bare circle of gold stars on blue, which is the EU flag.

   ShareArt.ready([words])       load the map and the fonts that these words need
   ShareArt.quiz(canvas, o)      o: format, pct (null = keep the score hidden), pre, post, ask (words), url, scale
   ShareArt.member(canvas, o)    o: format, line, accent (words), name, country, countryName, seed, scale
   Both return a function that redraws the picture part-way through its opening animation, from 0 to 1. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, N = 27;
  const SIZES = { story: [1080, 1920], square: [1080, 1080], link: [1200, 630] };
  const css = getComputedStyle(document.documentElement), family = (v, d) => css.getPropertyValue(v).trim() || d;
  const DISPLAY = family('--display', '"Unbounded",sans-serif'), BODY = family('--body', '"Bricolage Grotesque",sans-serif'), SERIF = family('--serif', '"Instrument Serif",serif');
  const WHITE = ['#FFFFFF', '#E4ECFF', '#9FB5EE'], GOLD = ['#FFF3B0', '#FFCC00', '#CF8500']; // light, middle and shaded side of a star

  // ── small helpers ─────────────────────────────────────────────────────────
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3), easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const blend = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
  const mix = (a, b, t) => 'rgb(' + blend(rgb(a), rgb(b), t) + ')';
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const pen = (canvas, k) => { const c = canvas.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); return c; };

  // ── stars and light ───────────────────────────────────────────────────────
  const starPoints = (x, y, r, rot, sx, inner) => Array.from({ length: 10 }, (_, i) => {
    const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r;
    return [x + Math.cos(a) * q * sx, y + Math.sin(a) * q];
  });
  const trace = (c, pts) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); };
  // a star cut like a gem, each facet lit from the upper left; sx narrows it as it turns away from the viewer
  function gem(c, x, y, r, rot, tone, sx = 1, inner = .42) {
    const p = starPoints(x, y, r, rot, sx, inner);
    trace(c, p); c.closePath(); c.fillStyle = tone[1]; c.fill();
    p.forEach((a, i) => {
      const b = p[(i + 1) % 10], lit = (Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2 + 2.2) + 1) / 2;
      trace(c, [[x, y], a, b]); c.closePath();
      c.fillStyle = lit > .5 ? mix(tone[1], tone[0], lit * 2 - 1) : mix(tone[2], tone[1], lit * 2); c.fill();
    });
  }
  const glows = {};
  function glow(c, x, y, r, col, a) { // a soft round light, added to what is already there
    const s = glows[col] || (glows[col] = (() => {
      const s = layer(128, 128), g = s.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      [[0, .9], [.12, .55], [.3, .2], [.6, .05], [1, 0]].forEach(([o, v]) => gr.addColorStop(o, 'rgba(' + col + ',' + v + ')'));
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return s;
    })());
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.drawImage(s, x - r, y - r, 2 * r, 2 * r); c.restore();
  }
  const whiteStar = (c, s) => { glow(c, s.x, s.y, s.r * (s.on ? 1.8 : 3), s.on ? '255,236,180' : '190,210,255', s.on ? .3 : .5); gem(c, s.x, s.y, s.r, s.rot, WHITE, s.sx); };

  // ── Europe from orbit, in points of light ─────────────────────────────────
  // europe-map.js is a flat equal-area map centred on 10°E 52°N. ball() puts a point of it back on the globe.
  const ball = (x, y) => { const e = (x - 383) / 1324.17, n = (476.41 - y) / 1324.17, q = Math.hypot(e, n) || 1e-9, a = 2 * Math.asin(Math.min(1, q / 2)), s = Math.sin(a) / q; return [e * s, n * s, Math.cos(a)]; };
  let dotList = null;
  function dots() { // paint each country in its own colour off screen, then read the colours back on a grid
    if (dotList) return dotList;
    const M = window.EUROPE_MAP, g = layer(M.w, M.h).getContext('2d', { willReadFrequently: true });
    M.c.forEach((r, i) => { g.fillStyle = 'rgb(' + (i + 1) + ',' + (254 - i) + ',0)'; g.fill(new Path2D(r[1])); });
    const px = g.getImageData(0, 0, M.w, M.h).data, out = [], step = 9, add = (x, y, cc, fade, extra) => out.push({ q: ball(x, y), x, y, cc, fade, extra });
    const at = (x, y) => { const k = (y * M.w + x) * 4; return px[k + 3] > 250 && px[k] + px[k + 1] === 255 ? M.c[px[k] - 1][0] : ''; };
    const land = (x, y) => { x = Math.round(x); y = Math.round(y); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) { const cc = at(x + dx, y + dy); if (cc) return cc; } return ''; }; // colours are mixed on a border: look beside it
    const fade = (x, y) => clamp((M.w - x) / 170) * clamp((M.h - y) / 60); // the map stops at its edges, so let the land fade out before them
    for (let j = 0, y = 4; y < M.h - 3; y += step * .866, j++) for (let x = j % 2 ? 4 + step / 2 : 4; x < M.w - 3; x += step) { const cc = land(x, y); if (cc) add(x, y, cc, fade(x, y)); }
    // islands too small for the grid get a point; every small country gets a few that show only when it is the one lit up
    for (const r of M.c) if (r[8] < 420 && out.filter(d => d.cc === r[0]).length < 4) {
      if (!out.some(d => Math.hypot(d.x - r[2], d.y - r[3]) < 8)) add(r[2], r[3], r[0], 1);
      for (const [dx, dy] of [[0, 0], [4, 0], [-4, 0], [2, 3.5], [-2, 3.5]].slice(0, r[8] < 30 ? 1 : 5)) add(r[2] + dx, r[3] + dy, r[0], 1, true);
    }
    return (dotList = out);
  }
  // a camera south of Europe looking north over it; top is where the horizon should be in the picture
  function camera({ height, south, f, cx, top }) {
    const H = 1 + height, py = -Math.sin(south) * H, pz = Math.cos(south) * H, l = Math.hypot(py, 1 - pz), fy = -py / l, fz = (1 - pz) / l; // looks at the map's centre
    const flat = q => { const y = q[1] - py, z = q[2] - pz, d = y * fy + z * fz; return [q[0] / d, (y * -fz + z * fy) / -d, d]; };
    const r = Math.sqrt(1 - 1 / (H * H)), edge = Array.from({ length: 241 }, (_, i) => { const a = i / 240 * TAU; return flat([Math.cos(a) * r, py / (H * H) + Math.sin(a) * r * pz / H, pz / (H * H) - Math.sin(a) * r * py / H]); });
    const cy = top - f * Math.min(...edge.map(p => p[1])), put = p => [cx + f * p[0], cy + f * p[1], p[2]];
    const facing = q => (q[1] * py + q[2] * pz - 1) / Math.hypot(q[0], py - q[1], pz - q[2]); // 1 = seen from straight above, 0 = on the horizon
    return { edge: edge.map(put), at: q => put(flat(q)), facing, mid: put(flat([0, 0, 0])), f, top };
  }
  // boxes over the ground and the glow above it, for scatter(): a staircase along the horizon
  const ground = (cam, W, H, gap) => Array.from({ length: Math.ceil(W / 60) }, (_, i) => [i * 60, Math.min(H, ...cam.edge.filter(p => p[0] > i * 60 - 40 && p[0] < i * 60 + 100).map(p => p[1])) - gap, i * 60 + 60, H]);
  // warm: 0 = blue moonlight, 1 = gold sunrise
  const daylight = (cold, t) => (t < .5 ? blend(cold, [236, 242, 255], t * 2) : blend([236, 242, 255], [255, 210, 70], t * 2 - 1));
  function earth(c, W, H, k, cam, { warm, lightX, country }) {
    const z = cam.f / 2320, air = daylight([96, 156, 255], .15 + warm * .75);
    c.save(); trace(c, cam.edge); c.fillStyle = '#001A5C'; c.shadowColor = 'rgba(' + air + ',.9)'; c.shadowBlur = 90 * k; c.fill(); c.shadowBlur = 26 * k; c.fill(); c.restore();
    c.save(); trace(c, cam.edge); c.clip();
    const g = c.createLinearGradient(0, cam.top, 0, cam.top + 620 * z); [[0, '#1F52C4'], [.12, '#07277F'], [.5, '#001A5E'], [1, '#00113F']].forEach(s => g.addColorStop(...s));
    c.fillStyle = g; c.fillRect(0, cam.top - 5, W, H - cam.top + 10);
    const inks = {}; // points of the same brightness are filled together
    for (const { q, cc, fade, extra } of dots()) {
      const own = cc === country, flat = cam.facing(q); if (flat < .02 || (extra && !own)) continue;
      const [x, y, d] = cam.at(q); if (x < -9 || x > W + 9 || y > H + 9) continue;
      const lit = Math.round(clamp(1.08 - Math.hypot((x - lightX) / (640 * z), (y - cam.top) / (520 * z))) * 16) / 16;
      const ink = own ? 'rgb(255,204,0)' : 'rgba(' + daylight([118, 154, 245], warm * lit) + ',' + (lerp(.42, .95, lit) * fade).toFixed(1) + ')';
      const p = inks[ink] || (inks[ink] = new Path2D()), r = cam.f / d * .0024 * (own ? 1.15 : 1);
      const turn = Math.atan2(y - cam.mid[1], x - cam.mid[0]); // points lie flat on the ground, so they get narrower towards the horizon
      p.moveTo(x + Math.cos(turn) * r * flat, y + Math.sin(turn) * r * flat); p.ellipse(x, y, r * flat, r, turn, 0, TAU);
    }
    for (const ink in inks) { c.fillStyle = ink; c.fill(inks[ink]); }
    c.restore();
    trace(c, cam.edge); c.lineWidth = 3; c.strokeStyle = 'rgba(' + blend(air, [255, 255, 255], .5) + ',.85)'; c.stroke();
  }
  function sky(c, W, H, x, y) {
    const g = c.createRadialGradient(x, y, 0, x, y, Math.hypot(W, H) * .62); [[0, '#1450D2'], [.36, '#003399'], [.75, '#00226F'], [1, '#00133F']].forEach(s => g.addColorStop(...s));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = rng(1950);
    for (let i = 0; i < W * H / 9000; i++) { c.fillStyle = 'rgba(255,255,255,' + (.1 + r() * .5).toFixed(2) + ')'; const s = .6 + r() * r() * 2; c.beginPath(); c.arc(r() * W, r() * H, s, 0, TAU); c.fill(); }
  }

  // ── the gold ring, seen in perspective ────────────────────────────────────
  // at(t) is a point on it: t = 0 is the left end, .25 the front, .5 the right end, .75 the back.
  function makeRing({ cx, cy, R, w, tilt, roll }) {
    const F = R * 3.1, M = 720, spot = th => {
      const y = R * Math.sin(th), z = -y * Math.sin(tilt), p = F / (F + z), X = R * Math.cos(th) * p, Y = y * Math.cos(tilt) * p;
      return { x: cx + X * Math.cos(roll) - Y * Math.sin(roll), y: cy + X * Math.sin(roll) + Y * Math.cos(roll), z, p, sx: Math.max(.34, Math.abs(Math.sin(th))) };
    };
    // equal steps halfway between equal angles and equal lengths, so stars don't bunch up at the two ends
    const raw = Array.from({ length: M + 1 }, (_, i) => spot(Math.PI - i / M * TAU)), len = [0];
    for (let i = 1; i <= M; i++) len.push(len[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y));
    const step = len.map((l, i) => (l / len[M] + i / M) / 2), pts = [];
    for (let i = 0, j = 0; i <= M; i++) { while (j < M - 1 && step[j + 1] < i / M) j++; pts.push(spot(Math.PI - (j + clamp((i / M - step[j]) / (step[j + 1] - step[j]))) / M * TAU)); }
    const at = t => pts[Math.round(clamp(t) * M)], thick = p => w * lerp(.34, 1, clamp((p.p - .76) / .7));
    // walk the front or the back half, up to t = to
    const walk = (front, to, fn) => { for (let i = 0; i < M; i++) if ((pts[i].z < 0) === front && (i + 1) / M <= to + 1e-9) fn(pts[i], pts[i + 1], i); };
    const line = (c, a, b, width, dy = 0) => { c.lineWidth = width; c.beginPath(); c.moveTo(a.x, a.y - dy); c.lineTo(b.x, b.y - dy); c.stroke(); };
    return {
      at,
      dashes(c, front, from) { c.save(); c.strokeStyle = 'rgba(255,255,255,.32)'; walk(front, 1, (a, b, i) => { if (i / M > from + .006 && i % 8 < 4) line(c, a, b, 2.4); }); c.restore(); },
      gold(c, front, to) {
        c.save(); c.lineCap = 'round';
        walk(front, to, (a, b, i) => { if (i % 5 === 0) glow(c, a.x, a.y, thick(a) * 4.6, '255,176,32', .1); });
        walk(front, to, (a, b) => { c.strokeStyle = mix('#8F6200', '#FFCE0A', clamp((a.p - .76) / .5)); line(c, a, b, thick(a)); });
        if (front) { c.strokeStyle = 'rgba(255,246,196,.9)'; walk(front, to, (a, b) => line(c, a, b, thick(a) * .2, thick(a) * .22)); }
        c.restore();
      },
      cut(c, to, gap) { c.save(); c.lineCap = 'round'; walk(true, to, (a, b) => line(c, a, b, thick(a) + gap)); c.restore(); } // leaves a gap where the ring passes in front of the number
    };
  }

  // ── words ─────────────────────────────────────────────────────────────────
  // Sets a text as large as it fits, up to size, on at most rows lines of similar length.
  function fit(c, text, font, size, max, rows) {
    const words = String(text || '').split(' ').filter(Boolean); if (!words.length) return null;
    c.font = font(100); const wide = s => c.measureText(s).width / 100;
    let best = null;
    for (let n = 1; n <= Math.min(rows, words.length); n++) {
      let lines = null, widest = Infinity;
      (function split(from, left, done) { // every way of breaking the words into n lines
        if (left === 1) { const all = done.concat(words.slice(from).join(' ')), w = Math.max(...all.map(wide)); if (w < widest) { widest = w; lines = all; } return; }
        for (let i = from + 1; i <= words.length - left + 1; i++) split(i, left - 1, done.concat(words.slice(from, i).join(' ')));
      })(0, n, []);
      const s = Math.min(size, max / widest);
      if (!best || s > best.size * 1.12) best = { lines, size: s, width: widest * s, font: font(s) };
    }
    return best;
  }
  const display = (weight = 800) => s => weight + ' ' + s + 'px ' + DISPLAY, serif = s => 'italic 400 ' + s + 'px ' + SERIF;
  function write(c, t, x, y, leading) { c.font = t.font; t.lines.forEach((l, i) => c.fillText(l, x, y + i * t.size * leading)); }
  function mark(c, x, y, R) { // the campaign's mark
    c.save(); c.strokeStyle = '#FFCC00'; c.lineWidth = R * .09; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.fillStyle = '#FFFFFF';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, R * .15, 0, TAU); c.fill(); }
    c.fillStyle = '#FFCC00'; trace(c, starPoints(x, y, R * .36, 0, 1, .4)); c.fill(); c.restore();
  }
  function brand(c, x, y, size, centred) {
    c.save(); c.font = display(700)(size); if ('letterSpacing' in c) c.letterSpacing = size * .14 + 'px';
    const w = c.measureText('FEDERALISE EUROPE').width, R = size * .95; if (centred) x -= (w + R * 2 + size * .7) / 2;
    mark(c, x + R, y - size * .36, R); c.textAlign = 'left'; c.fillStyle = '#FFFFFF'; c.fillText('FEDERALISE EUROPE', x + R * 2 + size * .7, y); c.restore();
  }
  function pill(c, x, y, text, size) {
    c.save(); c.font = display(700)(size); const w = c.measureText(text).width + size * 2.1, r = size * 1.1;
    c.fillStyle = '#FFCC00'; c.beginPath(); c.arc(x - w / 2 + r, y + r, r, Math.PI / 2, Math.PI * 1.5); c.arc(x + w / 2 - r, y + r, r, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill();
    c.fillStyle = '#001A57'; c.textAlign = 'center'; c.fillText(text, x, y + r + size * .355); c.restore();
  }

  // ── the quiz result ───────────────────────────────────────────────────────
  const QUIZ = {
    story: { R: 452, fs: 410, w: 17, pre: 68, post: 92, ask: 106, pill: 40, area: [336, 1408], gaps: [30, 34, 40, 58], cam: { f: 2320, cx: 585, top: 1556 }, star: 1 },
    square: { R: 432, fs: 335, w: 16, pre: 54, post: 76, ask: 86, area: [112, 862], gaps: [22, 26, 30], cam: { f: 2050, cx: 575, top: 908 }, star: .86 },
    link: { R: 400, fs: 290, w: 15, area: [36, 470], gaps: [], cam: { f: 2100, cx: 635, top: 494 }, star: .74 }
  };
  function quiz(canvas, o) {
    const [W, H] = SIZES[o.format], k = o.scale || 1, L = QUIZ[o.format], cx = W / 2, hidden = o.pct == null, share = hidden ? 1 : o.pct / 100;
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    const c = pen(canvas, k), max = W - (o.format === 'story' ? 150 : 110);
    // stack the words, the number, the question and the address, and centre them
    let z = 1, rows;
    const stack = () => {
      const set = (words, font, size, wide, most) => (size ? fit(c, words, font, size * z, wide, most) : null); // a link preview has no words
      const pre = set(o.pre, display(), o.post ? L.pre : L.post, max * .92, 2), post = set(o.post, display(), L.post, max, 2), ask = set(o.ask, serif, L.ask, max, 3);
      rows = [];
      if (pre) rows.push({ t: pre, h: pre.size * (1 + (pre.lines.length - 1) * 1.08), up: .74, leading: 1.08, col: '#FFFFFF', gap: L.gaps[0] });
      rows.push({ number: 1, h: L.R * z * .8, gap: L.gaps[1] + (post ? 0 : 26) });
      if (post) rows.push({ t: post, h: post.size * (1 + (post.lines.length - 1) * 1.08), up: .74, leading: 1.08, col: '#FFFFFF', gap: L.gaps[2] });
      if (ask) rows.push({ t: ask, h: ask.size * (.98 + (ask.lines.length - 1) * .94), up: .74, leading: .94, col: '#FFCC00', gap: L.gaps[3] });
      if (L.pill) rows.push({ pill: 1, h: L.pill * 2.2 });
      return rows.reduce((s, r, i) => s + r.h + (i < rows.length - 1 ? r.gap * z : 0), 0);
    };
    let tall = stack(); const room = L.area[1] - L.area[0];
    for (let i = 0; i < 6 && tall > room; i++) { z *= Math.max(.8, room / tall); tall = stack(); }
    let y = L.area[0] + (room - tall) / 2; for (const r of rows) { r.y = y; y += r.h + (r.gap || 0) * z; }
    const R = L.R * z, cy = rows.find(r => r.number).y + R * .325, fs0 = L.fs * z;
    const ring = makeRing({ cx, cy: cy + R * .035, R, w: L.w * z, tilt: 1.36, roll: -.17 });

    // where stars must not sit: words, number, ring, address, name of the campaign, and the ground
    const cam = camera({ height: 1.1, south: .66, ...L.cam }), keep = [...ground(cam, W, H, 90), [cx - R * .92, cy - fs0 * .5, cx + R * .92, cy + fs0 * .5]];
    if (o.format === 'story') keep.push([0, 176, W, 352]); if (o.format === 'square') keep.push([0, 0, W, 118]);
    for (const r of rows) { const w = r.t ? r.t.width : r.pill ? 560 : 0; if (w) keep.push([cx - w / 2 - 58, r.y - 34, cx + w / 2 + 58, r.y + r.h + 34]); }
    const free = scatter(W, H, keep, ring, L.star);
    const slots = Array.from({ length: N }, (_, i) => { const t = (i + .5) / N, s = ring.at(t); return { t, joins: t <= share, x: s.x, y: s.y, z: s.z, sx: s.sx, r: R * .051 * s.p * s.p, free: free[i] }; });

    // sky and ground are drawn once: as they end up, and cold for the start of the animation
    const backdrop = warm => { const s = layer(canvas.width, canvas.height), g = pen(s, k); sky(g, W, H, cx, cy); earth(g, W, H, k, cam, { warm, lightX: cx }); return s; };
    const dawn = backdrop(hidden ? .78 : share); let night = null;
    // the number gets its own layer, no larger than it needs: its shadow is the slowest part of every frame
    const fx = Math.floor((cx - R) * k), fy = Math.floor((cy - fs0 * .6) * k), figure = layer(Math.ceil(2 * R * k), Math.ceil(fs0 * 1.2 * k)), g = figure.getContext('2d'); g.setTransform(k, 0, 0, k, -fx, -fy);
    const head = p => share * easeOut(clamp((p - .16) / .84)); // how far the ring is closed at moment p
    const lands = t => .16 + .84 * (1 - Math.cbrt(1 - clamp(t / (share || 1))));

    function draw(p = 1) {
      const to = p >= 1 ? share : head(p), whole = (dst, src, a = 1) => { dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0); dst.globalAlpha = a; dst.drawImage(src, 0, 0); dst.restore(); };
      const lit = share ? to / share : 1; if (lit < 1) whole(c, night = night || backdrop(0)); whole(c, dawn, lit);
      const stars = slots.map(s => {
        const land = lands(s.t), off = Math.max(0, land - .34), u = p >= 1 ? 1 : s.joins ? clamp((p - off) / (land - off || 1)) : 0;
        if (!s.joins || u < 1) { const e = s.joins ? easeInOut(u) : 0; return { x: lerp(s.free.x, s.x, e), y: lerp(s.free.y, s.y, e) - Math.sin(e * Math.PI) * 60, r: lerp(s.free.r, s.r, e), rot: s.free.rot * (1 - e) + Math.sin(e * Math.PI) * 1.2, sx: lerp(1, s.sx, e), on: false, z: s.joins && e > 0 ? s.z : 1e6 }; }
        return { x: s.x, y: s.y, r: s.r, rot: 0, sx: s.sx, on: true, z: s.z };
      }).sort((a, b) => b.z - a.z);
      for (const s of stars) if (!s.on && s.z >= 0) whiteStar(c, s);
      ring.dashes(c, false, to); ring.gold(c, false, to);
      for (const s of stars) if (s.on && s.z >= 0) whiteStar(c, s);
      // the number, with a gap where the ring and its stars pass in front
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, figure.width, figure.height); g.restore();
      const digits = hidden ? '?' : String(p >= 1 ? o.pct : Math.round(to * 100)), full = hidden ? '?' : String(o.pct);
      const size = s => { g.font = display()(s); const d = g.measureText(digits), f = g.measureText(full).width; g.font = display()(s * .42); return { d, w: d.width + s * .03 + g.measureText('%').width, full: f + s * .03 + g.measureText('%').width, sign: g.measureText('%').actualBoundingBoxAscent }; };
      let fs = fs0, m = size(fs); if (m.full > R * 1.62) { fs *= R * 1.62 / m.full; m = size(fs); }
      const cap = m.d.actualBoundingBoxAscent, x0 = cx - m.w / 2, base = cy + cap / 2, gr = g.createLinearGradient(0, base - cap, 0, base);
      [[0, '#FFE468'], [.45, '#FFCC00'], [1, '#F2AE00']].forEach(s => gr.addColorStop(...s)); g.fillStyle = gr;
      g.font = display()(fs); g.fillText(digits, x0, base); g.font = display()(fs * .42); g.fillText('%', x0 + m.d.width + fs * .03, base - cap + m.sign);
      g.save(); g.globalCompositeOperation = 'destination-out'; ring.cut(g, to, 20 * z); g.lineJoin = 'round'; g.lineWidth = 8;
      for (const s of stars) if (s.on && s.z < 0) { trace(g, starPoints(s.x, s.y, s.r + 11 * z, 0, s.sx, .5)); g.closePath(); g.stroke(); g.fill(); }
      g.restore();
      c.save(); c.shadowColor = 'rgba(0,12,60,.6)'; c.shadowBlur = 44 * k; c.shadowOffsetY = 12 * k; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(figure, fx, fy); c.restore();
      ring.dashes(c, true, to); ring.gold(c, true, to);
      for (const s of stars) if (s.z < 0) whiteStar(c, s);
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      for (const r of rows) { if (r.t) { c.fillStyle = r.col; write(c, r.t, cx, r.y + r.t.size * r.up, r.leading); } if (r.pill) pill(c, cx, r.y, o.url, L.pill); }
      if (o.format === 'story') brand(c, cx, 292, 27, true);
      if (o.format === 'square') { brand(c, 48, 78, 23); c.textAlign = 'right'; c.font = display(700)(28); c.fillStyle = '#FFCC00'; c.fillText(o.url, W - 50, 79); }
    }
    draw(1); return draw;
  }
  // scattered but even places in the sky, always the same for the same layout
  function scatter(W, H, keep, ring, z) {
    const r = rng(9), out = [], near = Array.from({ length: 60 }, (_, i) => ring.at(i / 60));
    for (let i = 0; i < N; i++) {
      let best = { x: W / 2, y: 60, d: -1 };
      for (let n = 0; n < 260; n++) {
        const x = 44 + r() * (W - 88), y = 44 + r() * (H - 88);
        if (keep.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3]) || near.some(q => Math.hypot(q.x - x, q.y - y) < 84 * z)) continue;
        const d = Math.min(1e9, ...out.map(q => Math.hypot(q.x - x, q.y - y))); if (d > best.d) best = { x, y, d };
      }
      out.push({ x: best.x, y: best.y, r: (17 + r() * 19) * z, rot: (r() - .5) * 1.1 });
    }
    return out;
  }

  // ── the member card ───────────────────────────────────────────────────────
  const MEMBER = {
    story: { x: 540, y: 978, r: 130, cam: { height: 1.1, south: .5, f: 1900, cx: 520, top: 1262 } },
    square: { x: 812, y: 372, r: 96, cam: { height: 1.1, south: .5, f: 1340, cx: 500, top: 640 } },
    link: { x: 600, y: 236, r: 116, cam: { height: 1.1, south: .66, f: 2100, cx: 635, top: 494 } },
    'link+country': { x: 935, y: 192, r: 86, cam: { height: 1.1, south: .5, f: 1310, cx: 455, top: 184 } } // all of Europe in view, so that every country is
  };
  // fine lines like the engraving on a banknote
  function engraving(c, x, y, r0, r1, r) {
    const a = 5 + Math.floor(r() * 6), b = a * 2 + 1 + Math.floor(r() * 5), u = .3 + r() * .3, v = .12 + r() * .2, dir = r() < .5 ? -1 : 1, ph = r() * TAU, amp = (r1 - r0) / 2 / (u + v);
    c.save(); c.lineWidth = 1.3;
    for (let j = 0; j < 26; j++) {
      const s = j / 26 * TAU;
      trace(c, Array.from({ length: 301 }, (_, i) => { const t = i / 300 * TAU, q = (r0 + r1) / 2 + amp * (u * Math.sin(a * t + s) + v * Math.sin(b * t - dir * s + ph)); return [x + Math.cos(t) * q, y + Math.sin(t) * q]; }));
      c.strokeStyle = 'rgba(255,214,90,' + (j % 2 ? .42 : .2) + ')'; c.stroke();
    }
    c.restore();
  }
  function member(canvas, o) {
    const [W, H] = SIZES[o.format], k = o.scale || 1, S = MEMBER[o.format + (o.country ? '+country' : '')] || MEMBER[o.format], story = o.format === 'story', c = (canvas.width = Math.round(W * k), canvas.height = Math.round(H * k), pen(canvas, k));
    const cam = camera(S.cam), back = layer(canvas.width, canvas.height), g = pen(back, k), seed = hash(o.seed || 'star');
    sky(g, W, H, S.x, S.y); earth(g, W, H, k, cam, { warm: .8, lightX: S.x, country: o.country });
    const ring = makeRing({ cx: S.x, cy: S.y, R: S.r * 2.25, w: S.r * .095, tilt: 1.16, roll: -.3 });
    const others = scatter(W, H, [...ground(cam, W, H, 100), [S.x - S.r * 2.4, S.y - S.r * 1.8, S.x + S.r * 2.4, S.y + S.r * 1.8]].concat(o.format === 'story' ? [[0, 240, W, 780]] : o.format === 'square' ? [[0, 0, W, 116], [0, 0, 590, 650]] : []), ring, .5);
    others.slice(0, story ? 20 : 7).forEach(s => { g.globalAlpha = .8; whiteStar(g, { ...s, r: s.r * .62, sx: 1 }); }); g.globalAlpha = 1;
    const row = o.country && window.EUROPE_MAP.c.find(r => r[0] === o.country), home = row && cam.facing(ball(row[2], row[3])) > 0 ? cam.at(ball(row[2], row[3])) : null;
    const set = Array.from({ length: 12 }, (_, i) => { const s = ring.at((i + .5) / 12); return { ...s, r: S.r * .19 * s.p * s.p, rot: 0, on: true }; });
    // the way up: out of the country, then straight for the ring
    const mid = home && [lerp(home[0], S.x, .86), lerp(home[1], S.y, .34)];
    const path = t => { const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t; return [a * home[0] + b * mid[0] + d * S.x, a * home[1] + b * mid[1] + d * S.y]; };
    function trail(to) {
      const n = 60, f = rng(seed ^ 77), line = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * to, a = path(Math.max(0, t - .01)), b = path(Math.min(1, t + .01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [path(t), (a[1] - b[1]) / l, (b[0] - a[0]) / l, 1.5 + Math.pow(i / n, 1.6) * S.r * .62]; });
      const e = path(to), gr = c.createLinearGradient(home[0], home[1], e[0], e[1]); [[0, 'rgba(255,204,60,.75)'], [.25, 'rgba(255,204,60,.34)'], [1, 'rgba(255,232,160,.5)']].forEach(s => gr.addColorStop(...s));
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = c.strokeStyle = gr; c.globalAlpha = .1;
      for (let j = 1; j <= 7; j++) { const side = q => line.map(([p, nx, ny, w]) => [p[0] + nx * w * q * j / 7, p[1] + ny * w * q * j / 7]); trace(c, side(1).concat(side(-1).reverse())); c.fill(); } // seven widths on top of each other make a soft edge
      c.globalAlpha = .9; c.lineWidth = 3; trace(c, line.map(l => l[0])); c.stroke(); c.restore();
      for (let i = 0; i < 16; i++) { const t = Math.pow(f(), .8) * to, p = path(t), w = 6 + t * S.r * .55; gem(c, p[0] + (f() - .5) * 2 * w, p[1] + (f() - .5) * w, 3 + f() * 6 * (.4 + t), f() * TAU, WHITE, 1, .3); }
      glow(c, home[0], home[1], 80, '255,204,60', .95);
    }
    // the words, a little smaller in languages where they would otherwise run into the star or the globe
    const who = [o.name, o.countryName].filter(Boolean).join(' · '), lowest = story ? S.y - S.r * 1.62 : 610; let words = null;
    for (let q = 1; o.format !== 'link' && q > .6; q -= .04) {
      const h = fit(c, o.line, display(), (story ? 104 : 74) * q, story ? 930 : 520, story ? 2 : 3), a = fit(c, o.accent, serif, (story ? 116 : 90) * q, story ? 930 : 520, story ? 2 : 3);
      const hy = story ? 440 - 75 * (1 - q) : 226 - 53 * (1 - q), ay = hy + (h.lines.length - 1) * h.size * 1.06 + a.size * 1.04, end = ay + (a.lines.length - 1) * a.size * .95, wy = end + (story ? 84 : 66) * q;
      words = { h, a, hy, ay, wy }; if ((who ? wy : end) <= lowest) break;
    }

    function draw(p = 1) {
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); c.restore();
      const up = home ? easeInOut(clamp(p / .62)) : 1, shine = clamp((p - (home ? .55 : 0)) / (home ? .45 : 1)), at = home ? path(up) : [S.x, S.y], size = S.r * lerp(.12, 1, home ? up * up : easeOut(shine)), r = rng(seed);
      ring.dashes(c, false, shine); ring.gold(c, false, shine); set.forEach((s, i) => { if (s.z >= 0 && (i + .5) / 12 <= shine) whiteStar(c, s); });
      if (home) trail(up);
      glow(c, at[0], at[1], size * 3.6, '255,196,60', .8);
      c.save(); c.globalAlpha = shine; engraving(c, S.x, S.y, S.r * .72, S.r * 1.5, r); c.restore();
      const rot = (r() - .5) * .3, spin = rot + (1 - up) * 5;
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .25 + .75 * shine; // rays
      for (let i = 0; i < 10; i++) {
        const a = spin - Math.PI / 2 + i * Math.PI / 5, len = size * (i % 2 ? 1.2 + r() * .6 : i ? 1.9 + r() * 1.2 : 1.5), w = i % 2 ? 2.5 : 5, x = at[0], y = at[1], tip = [x + Math.cos(a) * len, y + Math.sin(a) * len], gr = c.createLinearGradient(x, y, tip[0], tip[1]);
        gr.addColorStop(0, 'rgba(255,240,190,.9)'); gr.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = gr;
        trace(c, [[x - Math.sin(a) * w, y + Math.cos(a) * w], tip, [x + Math.sin(a) * w, y - Math.cos(a) * w]]); c.fill();
      }
      c.restore();
      gem(c, at[0], at[1], size, spin, GOLD, 1, .4 + r() * .08);
      ring.dashes(c, true, shine); ring.gold(c, true, shine); set.map((s, i) => [s, i]).filter(([s, i]) => s.z < 0 && (i + .5) / 12 <= shine).sort((a, b) => b[0].z - a[0].z).forEach(([s]) => whiteStar(c, s));
      if (!words) return;
      c.textBaseline = 'alphabetic'; c.textAlign = story ? 'center' : 'left';
      const x = story ? W / 2 : 60;
      c.fillStyle = '#FFFFFF'; write(c, words.h, x, words.hy, 1.06); c.fillStyle = '#FFCC00'; write(c, words.a, x, words.ay, .95);
      if (who) { const t = fit(c, who, s => '600 ' + s + 'px ' + BODY, story ? 44 : 34, story ? 930 : 480, 1); c.fillStyle = '#FFFFFF'; write(c, t, x, words.wy, 1); }
      brand(c, story ? 64 : 48, story ? 300 : 78, story ? 25 : 23); c.textAlign = 'right'; c.font = display(700)(story ? 30 : 28); c.fillStyle = '#FFCC00'; c.fillText('federalise.eu', W - (story ? 64 : 50), story ? 301 : 79);
    }
    draw(1); return draw;
  }

  // ── before drawing: the map and the fonts ─────────────────────────────────
  // Fonts come in parts (Latin, Greek, Cyrillic…). Asking for the words themselves loads the parts they need.
  let map = null;
  function ready(words) {
    const text = [].concat(words).filter(Boolean).join(' ') + ' 0123456789%?·';
    map = map || new Promise((ok, no) => { if (window.EUROPE_MAP) return ok(); const s = document.createElement('script'); s.src = '/assets/europe-map.js'; s.onload = ok; s.onerror = () => { map = null; no(new Error('map')); }; document.head.appendChild(s); });
    const fonts = document.fonts && document.fonts.load ? Promise.all([display(800)(90), display(700)(30), serif(90), '600 40px ' + BODY].map(f => document.fonts.load(f, text))).catch(() => {}) : null;
    return Promise.all([map, fonts]);
  }
  window.ShareArt = { SIZES, ready, quiz, member };
})();
