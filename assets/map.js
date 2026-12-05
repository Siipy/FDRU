/* The full-screen star map page (map/). Drawing lives in starmap.js. */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const t = window.t || (k => k), fmt = window.fmtNum || (n => n.toLocaleString('en-GB'));
const cv = $('#map'), tip = $('#mapTip'), name = StarMap.countryName;
const stars = n => t('js.stars', { n });

// leave room for the words: a left column on wide screens, top and bottom bands on phones
function region(w, h) {
  if (w >= 980) { const left = Math.min(w * .3, 460); return { x: left, y: 70, w: w - left, h: h - 84, fill: 1.04 }; }
  if (w > h) return { x: 0, y: 60, w, h: h - 70, fill: 1 };
  // portrait: let the empty Atlantic and the far east run off the sides
  const top = 150, bottom = 70;
  return { x: -w * .07, y: top, w: w * 1.26, h: h - top - bottom, fill: 1 };
}

function show(data) {
  const counts = data.counts, map = window.EUROPE_MAP;
  const onMap = new Set(map.c.map(r => r[0]));
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const total = ranked.reduce((a, [, n]) => a + n, 0) + data.unknown;
  const places = ranked.length;
  const beyond = ranked.filter(([c]) => !onMap.has(c)).reduce((a, [, n]) => a + n, 0);

  const sm = new StarMap(cv, { mode: 'full', counts, unknown: data.unknown, region });

  if (!total) {
    $('#mapTotal').innerHTML = t('js.waiting');
    return sm;
  }
  $('#mapTotal').innerHTML = t('js.totalLine', { stars: t('js.starsB', { n: total }), countries: t('js.countriesB', { n: places }) }) + (data.demo ? ` <small>${t('js.example')}</small>` : '');
  $('#mapTopList').innerHTML = ranked.slice(0, 5).map(([c, n]) =>
    `<li data-c="${c}"><span>${name(c)}</span><b>${fmt(n)}</b><i style="--w:${(100 * n / ranked[0][1]).toFixed(1)}%"></i></li>`).join('');
  const extra = [];
  if (beyond) extra.push(t('js.beyond', { stars: stars(beyond) }));
  if (data.unknown) extra.push(t('js.unknown', { stars: stars(data.unknown) }));
  $('#mapExtra').textContent = extra.join(' · ');
  $('#mapTop').hidden = false;
  $('#mapList').innerHTML = ranked.map(([c, n]) => `<li>${name(c)}: ${stars(n)}</li>`).join('');
  cv.setAttribute('aria-label', t('js.mapAria', { stars: stars(total), countries: t('js.countries', { n: places }) }));

  // hover a country (or a name in the list) to light it up
  function point(code, x, y) {
    sm.setHover(code);
    if (!code) { tip.hidden = true; return; }
    tip.querySelector('b').textContent = name(code);
    tip.querySelector('span').textContent = counts[code] ? stars(counts[code]) : t('js.noStars');
    tip.hidden = false;
    const r = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px';
    tip.style.top = Math.max(70, y - r.height - 18) + 'px';
  }
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point(sm.codeAt(e.clientX, e.clientY), e.clientX, e.clientY); });
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') point(null); });
  cv.addEventListener('click', e => point(sm.codeAt(e.clientX, e.clientY), e.clientX, e.clientY));
  $('#mapTopList').addEventListener('pointerover', e => {
    const li = e.target.closest('li'); if (!li) return;
    const c = li.dataset.c, p = sm.centre(c); if (p) point(c, p[0], p[1]); else sm.setHover(null);
  });
  $('#mapTopList').addEventListener('pointerleave', () => point(null));
  return sm;
}

StarMap.load().then(show).catch(() => {
  new StarMap(cv, { mode: 'full', counts: {}, unknown: 0, region });
  $('#mapTotal').innerHTML = t('js.soon');
});

const url = ($('link[rel="canonical"]') || {}).href || 'https://federalise.eu/map/';
const msg = t('js.mapShareMsg'), shareLabel = $('#mapShare').textContent;
$('#mapShare').addEventListener('click', e => {
  const b = e.currentTarget;
  if (navigator.share) { navigator.share({ title: t('js.mapShareTitle'), text: msg, url }).catch(() => {}); return; }
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
    .then(() => { b.textContent = t('js.linkCopied'); }, () => { b.textContent = url; })
    .finally(() => setTimeout(() => { b.textContent = shareLabel; }, 2200));
});
})();
