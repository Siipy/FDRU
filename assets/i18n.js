/* Languages. Every page carries its own strings in window.I18N, written into the page by
   tools/build-i18n.mjs (translations live in i18n/<code>.json). This file only looks words up,
   runs the language menu and, on the English pages, offers the visitor's own language.
   Stores nothing on the device. */
(function () {
'use strict';
const D = window.I18N || { lang: 'en', locale: 'en-GB', s: {} };
let plural = null; try { plural = new Intl.PluralRules(D.locale); } catch (e) {}
const num = n => { try { return n.toLocaleString(D.locale); } catch (e) { return String(n); } };

// t('js.stars', { n: 5 }) → "5 stars". Numbers are formatted for the page's language;
// an entry can be { one, few, many, other } for languages with several plural forms.
function t(key, vars) {
  let s = D.s[key];
  if (s == null) return key;
  if (typeof s === 'object' && !Array.isArray(s)) {
    const n = vars && vars.n, f = plural && typeof n === 'number' ? plural.select(n) : 'other';
    s = s[f] != null ? s[f] : s.other;
  }
  if (typeof s === 'string' && vars) s = s.replace(/\{(\w+)\}/g, (m, k) => k in vars ? (typeof vars[k] === 'number' ? num(vars[k]) : vars[k]) : m);
  return s;
}
window.t = t;
window.fmtNum = num;

// the language menu (a <details>, so it works without this script too)
const menu = document.querySelector('details.lang');
if (menu) {
  document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
}

// Phones: some languages need a longer button; if the header gets crowded, show the logo without its words.
const top = document.querySelector('.top'), brand = top && top.querySelector('.brand'), right = top && top.querySelector('.top-r');
if (brand && right) {
  const fit = () => {
    top.classList.remove('tight');
    if (brand.getBoundingClientRect().right > right.getBoundingClientRect().left - 8) top.classList.add('tight');
  };
  fit(); addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
}

// English pages: if the browser prefers another language we have, offer it once per visit.
// No redirect, so anyone can stay on English, and nothing is remembered.
if (D.lang === 'en' && D.offer) {
  let pick = null;
  for (const l of (navigator.languages || [navigator.language || ''])) {
    let c = String(l).toLowerCase().split('-')[0];
    if (c === 'no' || c === 'nn') c = 'nb';
    if (c === 'en') break;
    if (D.offer[c]) { pick = c; break; }
  }
  if (pick) {
    const o = D.offer[pick], bar = document.createElement('div');
    bar.className = 'lang-hint';
    bar.innerHTML = '<a lang="' + pick + '" data-track="Language" data-track-to="' + pick + '" data-track-via="hint"></a><button type="button"></button>';
    const a = bar.firstChild, b = bar.lastChild;
    a.href = o.href + location.hash; a.textContent = o.text + ' →';
    b.setAttribute('aria-label', o.close); b.textContent = '×';
    b.addEventListener('click', () => bar.remove());
    document.body.appendChild(bar);
    requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('in')));
  }
}
})();
