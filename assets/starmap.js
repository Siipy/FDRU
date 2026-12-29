/* Star map: every member of the campaign is a point of light inside their country.
   Shared by the full map (map/) and the small one on the homepage. No libraries.

   Where a star sits means nothing. Each country's stars are scattered at random around a
   point inside it, in a cluster that grows with the number of members, so a country with
   more members is both bigger and brighter. Positions come from a fixed random sequence
   per country, so existing stars stay put when new ones arrive.

   new StarMap(canvas, { mode: 'full' | 'mini', counts: {DE: 120, ...}, unknown: 4 }) */
(function () {
'use strict';
const TAU = Math.PI * 2;
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const smooth = t => t * t * (3 - 2 * t);

function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// pre-drawn sprites, drawn additively
function sprite(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size / 2); return c; }
function radial(rgb, stops) { return sprite(64, (g, r) => { const gr = g.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([o, a]) => gr.addColorStop(o, `rgba(${rgb},${a})`)); g.fillStyle = gr; g.fillRect(0, 0, 2 * r, 2 * r); }); }
const SPR = {
  gold:  radial('255,214,92',  [[0, 1], [.12, .95], [.26, .35], [.55, .06], [1, 0]]),
  white: radial('236,242,255', [[0, 1], [.12, .95], [.26, .3], [.55, .05], [1, 0]]),
  haze:  radial('255,196,70',  [[0, .55], [.35, .18], [1, 0]]),
  star:  sprite(64, (g, r) => {
    const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, 'rgba(255,214,92,.55)'); gr.addColorStop(1, 'rgba(255,214,92,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 2 * r, 2 * r);
    g.translate(r, r); g.scale(r * .42, r * .42); g.fillStyle = '#FFD84A'; g.beginPath();
    const p = [0,-1,.235,-.324,.951,-.309,.38,.124,.588,.809,0,.4,-.588,.809,-.38,.124,-.951,-.309,-.235,-.324];
    g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill();
  })
};

class StarMap {
  constructor(canvas, opt) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.mini = opt.mode === 'mini';
    this.M = window.EUROPE_MAP;
    this.counts = opt.counts || {}; this.unknown = opt.unknown || 0;
    this.frame = this.frame.bind(this); this.region = opt.region || null; this.hover = null; this.t0 = null; this.visible = true; this.raf = 0;
    this.paths = {}; this.meta = {};
    for (const r of this.M.c) { this.paths[r[0]] = new Path2D(r[1]); this.meta[r[0]] = r; }
    this.hit = document.createElement('canvas').getContext('2d');
    this.build();
    this.resize();
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(canvas);
    else addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => this.kick());
    if (window.IntersectionObserver) new IntersectionObserver(es => { this.visible = es[es.length - 1].isIntersecting; this.kick(); }).observe(canvas);
    this.kick();
  }

  inside(code, x, y) { return this.hit.isPointInPath(this.paths[code], x, y); }

  // where each star goes, in map units
  build() {
    const total = Object.values(this.counts).reduce((a, b) => a + b, 0);
    const phone = Math.min(screen.width, screen.height) < 600;
    const budget = this.mini ? 900 : phone ? 3500 : 7000;
    this.per = total > budget ? total / budget : 1; // members per light
    this.maxN = Math.max(1, ...Object.values(this.counts));
    const dots = [];
    for (const code of Object.keys(this.counts)) {
      const m = this.meta[code]; if (!m) continue; // outside the map
      const n = Math.max(1, Math.round(this.counts[code] / this.per));
      const R = rng(hash(code)), [, , ax, ay, x0, y0, x1, y1, area] = m;
      const tiny = area < 40;
      const sigma = Math.max(tiny ? 2.2 : 1.5, 2.6 * Math.sqrt(n));
      for (let i = 0; i < n; i++) {
        let x, y, ok = false;
        for (let k = 0; k < 14 && !ok; k++) {
          const a = R() * TAU, d = Math.sqrt(-2 * Math.log(1 - R())) * sigma;
          x = ax + Math.cos(a) * d; y = ay + Math.sin(a) * d;
          ok = tiny ? true : this.inside(code, x, y);
        }
        for (let k = 0; k < 40 && !ok; k++) { x = lerp(x0, x1, R()); y = lerp(y0, y1, R()); ok = this.inside(code, x, y); }
        if (!ok) { x = ax + (R() - .5) * 2; y = ay + (R() - .5) * 2; }
        const roll = R();
        dots.push({
          code, x, y,
          kind: roll < .035 ? 'star' : roll < .6 ? 'gold' : 'white',
          r: .55 + Math.pow(R(), 3) * 1.5,
          ph: R() * TAU, sp: .6 + R() * 1.8, tw: .25 + R() * .4,
          dl: R(), ang: R() * TAU, far: .5 + R()
        });
      }
    }
    // the big ones last, so they sit on top
    dots.sort((a, b) => (a.kind === 'star') - (b.kind === 'star') || a.r - b.r);
    this.dots = dots;
    // members we can't place yet drift in the open sky
    const R = rng(7); this.loose = [];
    const nl = Math.min(this.mini ? 40 : 220, Math.round(this.unknown / this.per));
    for (let i = 0; i < nl; i++) this.loose.push({ u: R(), v: R(), vx: (R() - .5) * .004, vy: (R() - .5) * .003, ph: R() * TAU, sp: .5 + R() });
    // background sky
    const S = rng(99); this.bg = [];
    for (let i = 0; i < (this.mini ? 70 : 260); i++) this.bg.push({ u: S(), v: S(), r: .3 + Math.pow(S(), 4) * 1.1, a: .15 + S() * .45, ph: S() * TAU, sp: .3 + S() * 1.2 });
  }

  // fit the map: region is the free area in CSS px, scale may overfill slightly for drama
  resize() {
    const cv = this.cv, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * this.dpr); cv.height = Math.round(h * this.dpr);
    this.w = w; this.h = h;
    const r = (this.region && this.region(w, h)) || { x: 0, y: 0, w, h, fill: 1 };
    const s = Math.min(r.w / this.M.w, r.h / this.M.h) * (r.fill || 1);
    this.s = s; this.ox = r.x + (r.w - this.M.w * s) / 2; this.oy = r.y + (r.h - this.M.h * s) / 2;
    this.paintLand(); this.paintGlow();
    for (const d of this.dots) { // intro: each star gathers in from further out
      const cx = this.ox + this.M.w * s / 2, cy = this.oy + this.M.h * s / 2;
      const tx = this.ox + d.x * s, ty = this.oy + d.y * s, a = Math.atan2(ty - cy, tx - cx) + (d.ang - Math.PI) * .25;
      const L = Math.max(w, h) * .45 * d.far;
      d.sx = tx + Math.cos(a) * L; d.sy = ty + Math.sin(a) * L; d.tx = tx; d.ty = ty;
    }
    this.kick();
  }

  layer() { const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; const g = c.getContext('2d'); g.setTransform(this.dpr * this.s, 0, 0, this.dpr * this.s, this.dpr * this.ox, this.dpr * this.oy); return [c, g]; }

  paintLand() {
    const [c, g] = this.layer(), lw = 1 / this.s, lmax = Math.log(1 + this.maxN);
    for (const r of this.M.c) {
      const p = this.paths[r[0]], n = this.counts[r[0]] || 0;
      g.fillStyle = 'rgba(70,110,230,.075)'; g.fill(p);
      if (n) { g.fillStyle = `rgba(110,150,255,${(.04 + .16 * Math.log(1 + n) / lmax).toFixed(3)})`; g.fill(p); }
    }
    g.lineJoin = 'round'; g.lineWidth = lw * (this.mini ? .6 : .8); g.strokeStyle = 'rgba(170,195,255,.22)';
    for (const r of this.M.c) g.stroke(this.paths[r[0]]);
    // soften the edges of the frame so the land fades into the night instead of stopping in a line
    g.globalCompositeOperation = 'destination-out';
    const W = this.M.w, H = this.M.h, f = 70;
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, f, 0, -50, -50, f + 50, H + 100], [W, 0, W - f, 0, W - f, -50, f + 50, H + 100], [0, 0, 0, f, -50, -50, W + 100, f + 50], [0, H, 0, H - f, -50, H - f, W + 100, f + 50]]) {
      const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
    }
    this.land = c;
  }

  paintGlow() {
    const [c, g] = this.layer(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
    const k = this.dpr, size = Math.max(12, 34 * this.s) * k, a = clamp(.09 / Math.sqrt(Math.max(1, this.dots.length / 1500)) + .03, .05, .12);
    g.globalAlpha = a * (this.mini ? .55 : 1);
    for (const d of this.dots) { const x = (this.ox + d.x * this.s) * k, y = (this.oy + d.y * this.s) * k; g.drawImage(SPR.haze, x - size / 2, y - size / 2, size, size); }
    this.glow = c;
  }

  setHover(code) { if (code !== this.hover) { this.hover = code; this.kick(); } }
  codeAt(px, py) { // CSS px → country code
    const x = (px - this.ox) / this.s, y = (py - this.oy) / this.s;
    for (let i = this.M.c.length - 1; i >= 0; i--) { const r = this.M.c[i]; if (x >= r[4] - 1 && x <= r[6] + 1 && y >= r[5] - 1 && y <= r[7] + 1 && this.inside(r[0], x, y)) return r[0]; }
    // tiny countries: snap to a nearby centre
    let best = null, bd = 9 / this.s;
    for (const r of this.M.c) if (r[8] < 40) { const dd = Math.hypot(x - r[2], y - r[3]); if (dd < bd) { bd = dd; best = r[0]; } }
    return best;
  }
  centre(code) { const r = this.meta[code]; return r ? [this.ox + r[2] * this.s, this.oy + r[3] * this.s] : null; }

  kick() { if (!this.raf && this.w) this.raf = requestAnimationFrame(this.frame); }

  frame(now) {
    this.raf = 0;
    if (this.t0 === null) this.t0 = now;
    const t = RM ? 99 : (now - this.t0) / 1000, g = this.ctx, k = this.dpr, s = this.s;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height);
    // background stars
    g.globalCompositeOperation = 'source-over';
    for (const b of this.bg) { g.globalAlpha = b.a * (RM ? .8 : .65 + .35 * Math.sin(t * b.sp + b.ph)); g.fillStyle = '#fff'; g.fillRect(b.u * this.cv.width, b.v * this.cv.height, b.r * k, b.r * k); }
    // land
    const landA = smooth(clamp(t / 1.4));
    g.globalAlpha = landA; g.drawImage(this.land, 0, 0);
    if (this.hover && this.paths[this.hover]) {
      g.setTransform(k * s, 0, 0, k * s, k * this.ox, k * this.oy);
      g.globalAlpha = 1; g.fillStyle = 'rgba(255,204,0,.12)'; g.fill(this.paths[this.hover]);
      g.lineWidth = 1.4 / s; g.strokeStyle = 'rgba(255,204,0,.9)'; g.stroke(this.paths[this.hover]);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    // nebula
    g.globalCompositeOperation = 'lighter';
    const glowA = smooth(clamp((t - 1.3) / 2.2));
    if (glowA > 0) { g.globalAlpha = glowA * (RM ? 1 : .88 + .12 * Math.sin(t * .7)); g.drawImage(this.glow, 0, 0); }
    // members
    const big = Math.max(.75, Math.min(1.5, s * (this.mini ? 1.6 : 1.15)));
    let moving = false;
    for (const d of this.dots) {
      let p = RM ? 1 : clamp((t - .35 - d.dl * 1.7) / 1.5);
      if (p < 1) moving = true; if (p <= 0) continue;
      const e = easeOut(p), x = lerp(d.sx, d.tx, e), y = lerp(d.sy, d.ty, e);
      const tw = RM ? 1 : 1 - d.tw + d.tw * (.5 + .5 * Math.sin(t * d.sp + d.ph));
      const hot = this.hover && d.code === this.hover ? 1.35 : 1;
      if (d.kind === 'star') {
        const sz = (7 + d.r * 3) * big * k * hot;
        g.globalAlpha = clamp(p * 1.5) * (.75 + .25 * tw);
        g.drawImage(SPR.star, x * k - sz / 2, y * k - sz / 2, sz, sz);
      } else {
        const sz = (d.r * 7) * big * k * (p < 1 ? 1 + (1 - e) * 1.5 : 1) * hot;
        g.globalAlpha = clamp(p * 1.5) * tw;
        g.drawImage(d.kind === 'gold' ? SPR.gold : SPR.white, x * k - sz / 2, y * k - sz / 2, sz, sz);
      }
    }
    // members without a country yet: free stars drifting in the sky
    for (const l of this.loose) {
      const u = ((l.u + l.vx * t) % 1 + 1) % 1, v = ((l.v + l.vy * t) % 1 + 1) % 1, sz = 5 * k * big;
      g.globalAlpha = .55 * glowA * (.6 + .4 * Math.sin(t * l.sp + l.ph));
      g.drawImage(SPR.white, u * this.cv.width - sz / 2, v * this.cv.height - sz / 2, sz, sz);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (RM) return; // one still frame
    if (this.visible && !document.hidden) this.raf = requestAnimationFrame(this.frame);
    this.settled = !moving;
  }
}

// fetch counts: ?demo shows made-up numbers so the design can be checked before launch
StarMap.load = function () {
  if (/[?&]demo\b/.test(location.search)) return Promise.resolve(StarMap.demo());
  if (!window.empDb || !window.empDb.ready || !window.empDb.map) return Promise.reject(new Error('not-configured'));
  return window.empDb.map().then(rows => {
    if (!Array.isArray(rows)) throw new Error('bad');
    const counts = {}; let unknown = 0;
    for (const r of rows) { const n = +r.stars || 0; if (!n) continue; if (r.country && /^[A-Z]{2}$/.test(r.country)) counts[r.country] = (counts[r.country] || 0) + n; else unknown += n; }
    return { counts, unknown };
  });
};
StarMap.demo = function () {
  const w = { DE: 260, FR: 190, IT: 150, ES: 140, NL: 95, PL: 80, BE: 60, IE: 55, GB: 120, AT: 40, PT: 45, SE: 38, DK: 30, FI: 22, CZ: 26, GR: 24, RO: 30, HU: 18, LU: 12, SK: 9, SI: 7, HR: 10, BG: 8, LT: 6, LV: 4, EE: 5, MT: 3, CY: 2, CH: 28, NO: 14, UA: 20, RS: 4, AL: 2, IS: 2, MD: 2, US: 18, CA: 6 };
  return { counts: w, unknown: 23, demo: true };
};
StarMap.countryName = (function () {
  let dn = null; try { dn = new Intl.DisplayNames([(window.I18N && window.I18N.locale) || 'en', 'en'], { type: 'region' }); } catch (e) {}
  const own = (window.I18N && window.I18N.countries) || {}; // for languages that some browsers have no country names in (i18n/country-names.json)
  return code => { try { return own[code] || (dn && dn.of(code)) || code; } catch (e) { return code; } };
})();

window.StarMap = StarMap;
})();
