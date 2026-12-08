/* Country pages (/countries/ and /countries/<country>/): the star count, a map of the country with a
   light for every member, and the sign-up form. Numbers come from the same public star-map data as
   /map/ (supabase/star-map.sql), so they are blurred the same way. Stores nothing on the device.
   Add ?demo to a page to preview it with made-up numbers.
   Events: "Sign-up" (with source "country page"), "Sign-up blocked", "Sign-up failed". */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const t = window.t || (k => k), fmt = window.fmtNum || (n => n.toLocaleString('en-GB'));
const body = document.body, CC = body.dataset.cc || '';
const DEMO = /[?&]demo\b/.test(location.search);
const DEMO_COUNTS = { DE: 260, FR: 190, IT: 150, ES: 140, NL: 95, PL: 80, BE: 60, IE: 55, AT: 40, PT: 45, SE: 38, DK: 30, FI: 22, CZ: 26, GR: 24, RO: 30, HU: 18, LU: 12, SK: 9, SI: 7, HR: 10, BG: 8, LT: 6, LV: 4, EE: 5, MT: 3, CY: 2 };

// ── star counts ────────────────────────────────────────────────────────────
function loadCounts() {
  if (DEMO) return Promise.resolve(DEMO_COUNTS);
  if (!window.empDb || !window.empDb.ready || !window.empDb.map) return Promise.reject(new Error('not-configured'));
  return window.empDb.map().then(rows => {
    if (!Array.isArray(rows)) throw new Error('bad');
    const counts = {};
    for (const r of rows) { const n = +r.stars || 0; if (n && r.country && /^[A-Z]{2}$/.test(r.country)) counts[r.country] = (counts[r.country] || 0) + n; }
    return counts;
  });
}
const counted = loadCounts();
const line = $('#cCount');

// ── the index page ───────────────────────────────────────────────────────────
if ('index' in body.dataset) {
  counted.then(counts => {
    let total = 0;
    document.querySelectorAll('.c-grid a[data-cc]').forEach(a => {
      const n = counts[a.dataset.cc] || 0; total += n;
      if (n) { const s = $('.ci-n', a); s.textContent = t('js.stars', { n }); s.hidden = false; }
    });
    const places = Object.keys(counts).length;
    if (line && total) { line.innerHTML = t('js.totalLine', { stars: t('js.starsB', { n: total }), countries: t('js.countriesB', { n: places }) }); line.hidden = false; }
  }).catch(() => {});
  return;
}

// ── the map of this country ───────────────────────────────────────────────
const cv = $('#cMap'), M = window.EUROPE_MAP;
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

let count = 0, stars = [], drawn = null, raf = 0, visible = true;
const row = M && M.c.find(r => r[0] === CC);
if (cv && row) {
  const [, , , , bx0, by0, bx1, by1] = row;
  const bw = Math.max(bx1 - bx0, 6), bh = Math.max(by1 - by0, 6);
  // show the country with some of its surroundings; small countries get more room
  const pad = Math.max(bw, bh) * (bw * bh < 4000 ? .9 : .28);
  const vx0 = bx0 - pad, vy0 = by0 - pad, vw = bw + 2 * pad, vh = bh + 2 * pad;
  const aspect = Math.min(1.35, Math.max(.85, vw / vh));
  const paths = M.c.filter(r => r[0] !== CC && r[4] < vx0 + vw && r[6] > vx0 && r[5] < vy0 + vh && r[7] > vy0).map(r => new Path2D(r[1]));
  const own = new Path2D(row[1]);
  let W = 0, H = 0, S = 1, dpr = 1, ownDev = null, devPaths = null;

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cv.clientWidth; if (!w) return false;
    W = Math.round(w * dpr); H = Math.round(w / aspect * dpr);
    cv.width = W; cv.height = H; cv.style.height = (H / dpr) + 'px';
    S = Math.min(W / vw, H / vh);
    const m = new DOMMatrix([S, 0, 0, S, (W - vw * S) / 2 - vx0 * S, (H - vh * S) / 2 - vy0 * S]);
    const dev = p => { const q = new Path2D(); q.addPath(p, m); return q; };
    ownDev = dev(own); devPaths = paths.map(dev);
    placeStars(); return true;
  }
  // a fixed random sequence per country, so stars already there stay put as new ones arrive
  function placeStars() {
    const ctx = cv.getContext('2d'), r = rng(hash('star-' + CC)), want = Math.min(count, 600);
    stars = [];
    const x0 = (W - vw * S) / 2 + (bx0 - vx0) * S, y0 = (H - vh * S) / 2 + (by0 - vy0) * S, w = bw * S, h = bh * S;
    for (let tries = 0; stars.length < want && tries < want * 80; tries++) {
      const x = x0 + r() * w, y = y0 + r() * h;
      if (ctx.isPointInPath(ownDev, x, y)) stars.push([x, y, r() * 6.283, .6 + r() * .8, r()]);
    }
  }
  const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    [[0, 1], [.14, .95], [.3, .3], [.6, .05], [1, 0]].forEach(([o, a]) => gr.addColorStop(o, `rgba(255,214,92,${a})`)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })();

  function draw(now) {
    raf = 0;
    if (!ownDev) return;
    const ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = Math.max(1, dpr * .8);
    for (const p of devPaths) { ctx.fill(p); ctx.stroke(p); }
    ctx.save(); ctx.shadowColor = 'rgba(255,204,0,.55)'; ctx.shadowBlur = 22 * dpr;
    ctx.fillStyle = 'rgba(0,16,60,.55)'; ctx.fill(ownDev); ctx.restore();
    ctx.fillStyle = 'rgba(255,204,0,.07)'; ctx.fill(ownDev);
    ctx.strokeStyle = '#FFCC00'; ctx.lineWidth = Math.max(1.4, dpr * 1.6); ctx.stroke(ownDev);
    const n = stars.length, base = (n < 15 ? 15 : n < 60 ? 11 : n < 200 ? 8 : 6) * dpr;
    ctx.globalCompositeOperation = 'lighter';
    const tt = (now || 0) / 1000;
    for (const [x, y, ph, sz, k] of stars) {
      const tw = RM ? 1 : .72 + .28 * Math.sin(tt * (.8 + k) + ph), s = base * sz * (RM ? 1 : (.92 + .08 * tw));
      ctx.globalAlpha = Math.min(1, tw); ctx.drawImage(glow, x - s, y - s, 2 * s, 2 * s);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!RM && n && visible) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  drawn = { redraw() { if (layout()) kick(); } };
  addEventListener('resize', () => drawn.redraw());
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(cv);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => drawn.redraw());
  drawn.redraw();
}

counted.then(counts => {
  count = counts[CC] || 0;
  if (drawn) drawn.redraw();
  if (!line) return;
  line.innerHTML = count ? t('js.starsB', { n: count }) + (DEMO ? ' <small>' + t('js.example') + '</small>' : '') : t('js.mapFirst');
  line.classList.toggle('c-empty', !count);
  line.hidden = false;
}).catch(() => {});

// ── sign-up ──────────────────────────────────────────────────────────────────
const form = $('#joinForm'), done = $('#done');
if (!form) return;
const fmsg = $('.form-msg', form), fbtns = [...form.querySelectorAll('.submit')], nameIn = $('#j-name'), emailIn = $('#j-email'), picks = [...form.querySelectorAll('input[name=emailchoice]')];
let fbtn = fbtns[0];
// The email choice is required and starts empty; the button stays disabled until one of the two equal options is picked.
const chosen = () => picks.find(r => r.checked), hint = $('#memberHint'), mnote = $('#memberNote');
let sending = false;
const sync = () => { fbtns.forEach(b => { b.disabled = sending || !chosen(); }); hint.hidden = !!chosen(); mnote.hidden = !chosen(); $('#emailPick').classList.remove('err'); if (chosen() && fmsg.classList.contains('err')) { fmsg.textContent = ''; fmsg.classList.remove('err'); } };
const busy = () => sending, setBusy = v => { sending = v; sync(); };
picks.forEach(r => r.addEventListener('change', sync)); form.addEventListener('reset', () => setTimeout(sync)); sync();
// One membership button; the unticked box decides the email choice (see assets/main.js). Needs supabase/star-signup.sql.
const ready = window.empDb && window.empDb.ready ? window.empDb.signupReady() : Promise.resolve(false);
const say = (s, err) => { fmsg.textContent = s; fmsg.classList.toggle('err', !!err); };
const track = (name, props, conv) => { if (window.track) window.track(name, props, conv); };
// Presses that are turned back are stopped here, before the analytics script sees them, and logged
// as "Sign-up blocked" (same approach as the homepage), so "Form submitted" means a sign-up really sent.
addEventListener('submit', e => {
  if (e.target !== form) return;
  const email = emailIn.value.trim(), bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  emailIn.closest('label').classList.toggle('err', bad);
  let why = '';
  if (busy()) why = 'busy';
  else if (form.elements.fe_hp.value) { why = 'honeypot'; say(t('js.failed'), 1); }
  else if (bad) { why = 'email'; say(t('js.errEmail'), 1); emailIn.focus(); }
  else if (!chosen()) { why = 'no-email-choice'; $('#emailPick').classList.add('err'); say(hint.textContent, 1); }
  else if (!window.empDb || !window.empDb.ready) { why = 'not-open'; say(t('js.notOpen'), 1); }
  if (!why) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (why !== 'busy') track('Sign-up blocked', { reason: why, source: 'country page', country: CC });
}, true);
form.addEventListener('submit', async e => {
  e.preventDefault();
  const emailsOn = chosen().value === 'yes', kind = emailsOn ? 'member' : 'star'; // database kinds: member = campaign emails, star = no emails
  const email = emailIn.value.trim(), first = nameIn.value.trim();
  const cn = $('.consent-text', form), squash = x => x.textContent.replace(/\s+/g, ' ').trim(), pickText = squash($('#emailPick legend')) + ': ' + squash(chosen().nextElementSibling) + '. ' + squash($('#emailPick .why'));
  const consentText = ('[terms ' + cn.dataset.terms + '] [choice: ' + (emailsOn ? 'member, emails: send me campaign emails' : 'member, emails: no emails') + '] ' + squash(cn) + ' ' + pickText).trim();
  if (kind === 'star' && !(await ready)) { say(t('js.notOpen'), 1); track('Sign-up blocked', { reason: 'not-open', source: 'country page', country: CC }); return; }
  setBusy(true); say(t('js.adding'));
  let result;
  try { result = await window.empDb.join(email, first, consentText, undefined, undefined, undefined, kind); }
  catch (err) { setBusy(false); say(t('js.failed'), 1); track('Sign-up failed', { error: String(err && err.message || err).slice(0, 40), source: 'country page', country: CC }); return; }
  setBusy(false); say('');
  track('Sign-up', { campaign: 'federalise-europe', type: kind, emails: emailsOn ? 'yes' : 'no', source: 'country page', country: CC }, true);
  $('#doneConfirm').hidden = result !== 'confirm';
  const name = first.split(' ')[0], h = $('#doneTitle');
  h.dataset.plain = h.dataset.plain || h.textContent;
  h.textContent = name ? t('js.doneName', { name }) : h.dataset.plain;
  done.hidden = false; form.reset(); form.hidden = true;
});

// share the country page itself
const url = body.dataset.url || location.href.split('#')[0], msg = t('js.shareMsg');
$('#waBtn').href = 'https://wa.me/?text=' + encodeURIComponent(msg + ' ' + url);
const sb = $('#shareBtn');
if (navigator.share) sb.addEventListener('click', () => navigator.share({ text: msg, url }).catch(() => {})); else sb.hidden = true;
const cb = $('#copyBtn'), cbLabel = cb.textContent;
cb.addEventListener('click', () => {
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
    .then(() => { cb.textContent = t('js.copied'); }, () => { cb.textContent = t('js.copyFailed'); })
    .finally(() => setTimeout(() => { cb.textContent = cbLabel; }, 2000));
});
$('#againBtn').addEventListener('click', () => { done.hidden = true; form.hidden = false; nameIn.focus(); });
})();
