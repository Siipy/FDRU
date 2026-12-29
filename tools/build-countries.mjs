// Builds the country landing pages: /countries/ and /countries/<country>/ for the 27 EU member
// states (list and settings in tools/countries-data.mjs). No dependencies: `node tools/build-countries.mjs`
//
// Each country page is written in that country's main language, reusing the site's existing
// translations (i18n/<code>.json) for the pitch, the five asks and the sign-up form. The few
// strings that are new for these pages live in i18n/countries.json. The star count and the
// map are filled in by assets/country.js from the same public star-map data as /map/.
//
// Run it after changing the English words (i18n/_english.json is written by build-i18n.mjs, so run
// `node tools/build-i18n.mjs` first) or any translation. The pages are generated: don't edit them by hand.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTRIES } from './countries-data.mjs';
import { addSkipLink } from './skip-link.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://federalise.eu';
const read = p => readFileSync(join(ROOT, p), 'utf8');
const write = (p, s) => { mkdirSync(dirname(join(ROOT, p)), { recursive: true }); writeFileSync(join(ROOT, p), p.endsWith('.html') ? addSkipLink(s) : s); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The language list lives in build-i18n.mjs; read it from there so the two never drift apart.
const langSrc = read('tools/build-i18n.mjs').match(/export const LANGS = \[([\s\S]*?)\n\];/)[1];
const LANGS = [...langSrc.matchAll(/\['(\w+)', '([^']+)', '([^']+)'\]/g)].map(m => [m[1], m[2], m[3]]);
const NEEDS_FONTS = new Set(['bg', 'el', 'sr', 'uk']); // Cyrillic and Greek: same extra fonts as the other pages
const EXTRA_FONTS = '<link rel="stylesheet" href="/assets/fonts-alt.css">';
const GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.6 2.5 3.9 5.6 3.9 9.2s-1.3 6.7-3.9 9.2M12 2.8C9.4 5.3 8.1 8.4 8.1 12s1.3 6.7 3.9 9.2"/></svg>';

const english = JSON.parse(read('i18n/_english.json'));
const own = JSON.parse(read('i18n/countries.json'));
const COUNTRY_NAMES = JSON.parse(read('i18n/country-names.json'));
const dictCache = {};
function dict(lang) {
  if (dictCache[lang]) return dictCache[lang];
  if (!own[lang]) throw new Error(`i18n/countries.json has no strings for "${lang}"`);
  const base = lang === 'en' ? {} : JSON.parse(read(`i18n/${lang}.json`));
  return (dictCache[lang] = { ...english, ...JSON.parse(read('i18n/en.json')), ...base, ...own[lang] });
}
const names = lang => { const dn = new Intl.DisplayNames([lang], { type: 'region' }); return cc => dn.of(cc); };
const fixLinks = s => String(s).replace(/href="(privacy|remove-star)\.html"/g, 'href="/$1.html"');
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

function switcher(lang, d) {
  const items = LANGS.map(([c, , n]) =>
    `    <li><a href="${c === 'en' ? '/' : '/' + c + '/'}" hreflang="${c}" lang="${c}"${c === lang ? ' aria-current="true"' : ''} data-track="Language" data-track-to="${c}"><b>${c.toUpperCase()}</b>${n}</a></li>`).join('\n');
  const name = LANGS.find(l => l[0] === lang)[2];
  return `<details class="lang">
  <summary title="${esc(d['lang.label'])}">${GLOBE}<span class="lang-code" aria-hidden="true">${lang.toUpperCase()}</span><span class="sr-only">${esc(d['lang.label'])}: ${esc(name)}</span></summary>
  <div class="lang-menu">
    <p>${esc(d['lang.choose'])}</p>
    <ul>
${items}
    </ul>
  </div>
</details>`;
}

const SYMBOLS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <symbol id="star" viewBox="-1 -1 2 2"><path d="M0,-1 L.235,-.324 .951,-.309 .38,.124 .588,.809 0,.4 -.588,.809 -.38,.124 -.951,-.309 -.235,-.324Z" fill="currentColor"/></symbol>
    <symbol id="mark" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="36" fill="none" stroke="#FFCC00" stroke-width="3.2"/>
      <g fill="#fff">
        <circle cx="50" cy="14" r="5.4"/><circle cx="68" cy="18.8" r="5.4"/><circle cx="81.2" cy="32" r="5.4"/><circle cx="86" cy="50" r="5.4"/><circle cx="81.2" cy="68" r="5.4"/><circle cx="68" cy="81.2" r="5.4"/><circle cx="50" cy="86" r="5.4"/><circle cx="32" cy="81.2" r="5.4"/><circle cx="18.8" cy="68" r="5.4"/><circle cx="14" cy="50" r="5.4"/><circle cx="18.8" cy="32" r="5.4"/><circle cx="32" cy="18.8" r="5.4"/>
      </g>
      <path transform="translate(50 50) scale(13)" d="M0,-1 L.235,-.324 .951,-.309 .38,.124 .588,.809 0,.4 -.588,.809 -.38,.124 -.951,-.309 -.235,-.324Z" fill="#FFCC00"/>
    </symbol>
  </defs>
</svg>`;

function shell({ lang, locale, ogLocale, title, desc, canonical, jsonld, d, body, bodyAttrs, scripts, ctaHref, picture = 'social-card.png' }) {
  const js = {};
  for (const [k, v] of Object.entries(d)) if (k.startsWith('js.')) js[k] = v;
  const data = { lang, locale: lang, s: js };
  if (COUNTRY_NAMES[lang]) data.countries = COUNTRY_NAMES[lang]; // for the member card, see build-i18n.mjs
  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- Generated by tools/build-countries.mjs. Edit the generator, tools/countries-data.mjs or i18n/countries.json, not this file. -->
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#003399">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="${locale}" href="${canonical}">
<meta property="og:locale" content="${ogLocale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:site_name" content="Federalise Europe">
<meta property="og:image" content="${SITE}/assets/${picture}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/icons/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/fonts-main.css">
${NEEDS_FONTS.has(lang) ? EXTRA_FONTS + '\n' : ''}<link rel="stylesheet" href="/assets/style.css">
<link rel="stylesheet" href="/assets/country.css">
<script type="application/ld+json">
${JSON.stringify(jsonld)}
</script>
<script>window.I18N=${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script src="/assets/analytics.js" defer></script>
</head>
<body class="page cpage"${bodyAttrs || ''}>
${SYMBOLS}

<header class="top">
  <a class="brand" href="/" aria-label="${esc(d['brand.home'])}"><svg><use href="#mark"/></svg><span>Federalise<br>Europe</span></a>
  <div class="top-r">
    ${switcher(lang, d).split('\n').join('\n    ')}
    <a class="top-cta" href="${ctaHref}" data-track="Add your star click" data-track-place="country header"><svg aria-hidden="true"><use href="#star"/></svg><span>${d.cta}</span></a>
  </div>
</header>

${body}

<footer>
  <div class="foot-grid">
    <div class="foot-mark"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#mark"/></svg><span>Federalise<br>Europe</span></div>
    <p class="disclaimer">${d['foot.disclaimer']}</p>
    <p class="imprint">${fixLinks(d['foot.imprint'])}</p>
    <div class="foot-meta"><span>federalise.eu</span><span><a href="/questions/">${d['nav.questions']}</a> · <a href="/articles/">Articles</a> · <a href="/countries/">Countries</a> · <a href="/map/">Map</a> · <a href="/help/" data-track="Help link click">Help the campaign</a> · <a href="/donate/" data-track="Donate link click">Support running costs</a></span><span>© 2026 Federalise Europe</span></div>
  </div>
</footer>

${scripts}
</body>
</html>
`;
}

const SCRIPTS = ['config', 'supabase', 'i18n', 'europe-map', 'country', 'card'].map(f => `<script src="/assets/${f}.js" defer></script>`);

// ── one country page ──────────────────────────────────────────────────────────
function countryPage([cc, slug, , lang, meps]) {
  const d = dict(lang), nm = names(lang);
  const name = nm(cc), locale = `${lang}-${cc}`, canonical = `${SITE}/countries/${slug}/`;
  const tagline = (d['meta.title'].split(' · ')[1] || d['hero.kicker']).trim();
  const title = `${name}: ${tagline} · Federalise Europe`;
  const desc = `${name}: ${d['meta.desc']}`;
  const v = { country: `<span class="c-name">${esc(name)}</span>` };
  const plain = { country: name, n: meps };
  const asks = [1, 2, 3, 4, 5].map(i => `<li><span class="ask-n">0${i}</span><div><h3>${d[`a${i}.h`]}</h3><p>${d[`a${i}.p`]}</p></div></li>`).join('\n      ');
  const others = COUNTRIES.filter(c => c[0] !== cc)
    .map(c => ({ c, n: nm(c[0]) })).sort((a, b) => a.n.localeCompare(b.n, lang))
    .map(({ c, n }) => `<li><a href="/countries/${c[1]}/" data-track="Country page link" data-track-to="${c[0]}"><img src="/assets/flags/${c[0].toLowerCase()}.svg" alt="" width="24" height="18" loading="lazy">${esc(n)}</a></li>`).join('\n      ');
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': canonical + '#page', url: canonical, name: title, description: desc, inLanguage: locale, isPartOf: { '@id': SITE + '/#site' }, about: { '@id': SITE + '/#org' }, breadcrumb: { '@id': canonical + '#crumbs' } },
    { '@type': 'BreadcrumbList', '@id': canonical + '#crumbs', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Federalise Europe', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Countries', item: SITE + '/countries/' },
      { '@type': 'ListItem', position: 3, name, item: canonical }] },
  ] };
  const body = `<main>
  <section class="c-hero">
    <div class="c-hero-copy">
      <p class="kicker"><img class="c-flag" src="/assets/flags/${cc.toLowerCase()}.svg" alt="" width="40" height="30">${d['hero.kicker']}</p>
      <h1 class="c-h">${fill(d['c.h'], v)}</h1>
      <p class="c-count" id="cCount" aria-live="polite" hidden></p>
      <p class="lede">${d['hero.lede']}</p>
      <a class="c-btn" href="#join" data-track="Add your star click" data-track-place="country hero"><span>${d.cta}</span><svg aria-hidden="true"><use href="#star"/></svg></a>
    </div>
    <figure class="c-map">
      <canvas id="cMap" role="img" aria-label="${esc(fill(d['c.map'], plain))}"></canvas>
    </figure>
  </section>

  <section class="c-facts">
    <p class="c-fact"><svg aria-hidden="true"><use href="#star"/></svg><span>${esc(fill(d['c.mep'], plain))}</span></p>
    <p class="c-fact"><svg aria-hidden="true"><use href="#star"/></svg><span>${esc(fill(d['c.veto'], plain))}</span></p>
  </section>

  <section class="c-asks">
    <header class="sec-head">
      <p class="kicker">${d['asks.kicker']}</p>
      <h2 class="big">${d['asks.h']}</h2>
    </header>
    <ol class="ask-list">
      ${asks}
    </ol>
  </section>

  <section id="join" class="c-join">
    <div class="c-join-copy">
      <p class="kicker">${d['join.kicker']}</p>
      <h2 class="big">${d['join.h']}</h2>
      <p>${d['join.p']}</p>
      <p class="invited" id="invited" hidden><svg aria-hidden="true"><use href="#star"/></svg><span></span></p>
      <form id="joinForm" novalidate data-track-form="Sign-up">
        <label><span>${d['f.name']}</span><input id="j-name" name="name" autocomplete="given-name" placeholder="${esc(d['f.namePh'])}"></label>
        <label class="req"><span>${d['f.email']}</span><input id="j-email" name="email" type="email" autocomplete="email" placeholder="you@example.eu" required></label>
        <p class="why">${d['f.why']}</p>
        <div class="hp" aria-hidden="true"><label>Leave this empty<input name="fe_hp" tabindex="-1" autocomplete="off"></label></div>
        <p class="consent-notice consent-text" data-terms="2026-12-e">${d['f.consent']}</p>
        <fieldset class="emailpick" id="emailPick" tabindex="-1" aria-describedby="memberHint">
          <legend>${d['f.emailQ']}</legend>
          <div class="seg">
            <label class="seg-opt"><input type="radio" name="emailchoice" value="yes"><span>${d['f.emailsYes']}</span></label>
            <label class="seg-opt"><input type="radio" name="emailchoice" value="no"><span>${d['f.emailsNo']}</span></label>
          </div>
          <p class="why">${d['f.emailsNote']}</p>
          <p class="why">${d['f.emailsWhy']}</p>
        </fieldset>
        <button class="submit submit-member" type="submit" aria-describedby="memberHint"><span>${d['f.member']}</span><svg aria-hidden="true"><use href="#star"/></svg></button>
        <p class="why member-hint" id="memberHint" aria-live="polite">${d['f.pick']}</p>
        <p class="why member-hint" id="memberNote" hidden>${d['f.memberNote']}</p>
        <p class="form-msg" aria-live="polite"></p>
        <p class="fine">${fixLinks(d['f.fine'])}</p>
      </form>
      <div class="done" id="done" hidden aria-live="polite">
        <h3 id="doneTitle">${d['done.h']}</h3>
        <p>${d['done.p']}</p>
        <p class="invite-note" id="doneConfirm" hidden>${d['js.doneConfirm']}</p>
        <div id="memberCard" aria-live="off"></div>
        <div class="share">
          <button class="btn" type="button" id="shareBtn" data-track="Share" data-track-method="share sheet">${d['b.share']}</button>
          <a class="btn" id="waBtn" href="#" data-track="Share" data-track-method="whatsapp" target="_blank" rel="noopener">WhatsApp</a>
          <button class="btn" type="button" id="copyBtn" data-track="Share" data-track-method="copy link">${d['b.copy']}</button>
          <button class="btn again" type="button" id="againBtn" data-track="Sign up someone else">${d['b.again']}</button>
        </div>
        <p class="invite-note" id="inviteNote" hidden></p>
      </div>
    </div>
  </section>

  <section class="c-others">
    <h2>${esc(d['c.others'])}</h2>
    <ul>
      ${others}
    </ul>
  </section>
</main>`;
  return shell({ lang, locale, ogLocale: `${lang}_${cc}`, title, desc, canonical, jsonld, d, body, ctaHref: '#join', picture: `preview/star-${cc.toLowerCase()}.jpg`, bodyAttrs: ` data-cc="${cc}" data-url="${canonical}"`, scripts: SCRIPTS.join('\n') });
}

// ── the index page: /countries/ (English) ───────────────────────────────────
function indexPage() {
  const d = dict('en'), canonical = `${SITE}/countries/`;
  const title = 'Federalise Europe in every EU country · Federalise Europe';
  const desc = 'Find your country: the stars added so far and a sign-up for the independent citizens’ campaign for a democratic, federal Europe.';
  const list = [...COUNTRIES].sort((a, b) => a[2].localeCompare(b[2], 'en'));
  const cards = list.map(c => `<li><a href="/countries/${c[1]}/" data-cc="${c[0]}" data-track="Country page link" data-track-to="${c[0]}"><img src="/assets/flags/${c[0].toLowerCase()}.svg" alt="" width="44" height="33" loading="lazy"><span class="ci-name">${esc(c[2])}</span><span class="ci-n" hidden></span></a></li>`).join('\n      ');
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': canonical + '#page', url: canonical, name: title, description: desc, inLanguage: 'en-GB', isPartOf: { '@id': SITE + '/#site' }, breadcrumb: { '@id': canonical + '#crumbs' },
      mainEntity: { '@type': 'ItemList', itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/countries/${c[1]}/`, name: c[2] })) } },
    { '@type': 'BreadcrumbList', '@id': canonical + '#crumbs', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Federalise Europe', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Countries', item: canonical }] },
  ] };
  const body = `<main class="c-index">
  <header class="sec-head">
    <p class="kicker">Federalise Europe</p>
    <h1 class="c-h">Find your <em>country.</em></h1>
    <p class="lede">Every page is in that country's main language. Pick yours to see the stars added so far and add your own.</p>
    <p class="c-count" id="cCount" aria-live="polite" hidden></p>
  </header>
  <ul class="c-grid">
      ${cards}
  </ul>
  <p class="c-more"><a class="c-btn" href="/map/" data-track="Star map opened"><span>See every star on the map</span><svg aria-hidden="true"><use href="#star"/></svg></a></p>
</main>`;
  return shell({ lang: 'en', locale: 'en-GB', ogLocale: 'en_GB', title, desc, canonical, jsonld, d, body, ctaHref: '/#join', bodyAttrs: ' data-index', scripts: SCRIPTS.filter(s => !/europe-map|card/.test(s)).join('\n') });
}

write('countries/index.html', indexPage());
for (const c of COUNTRIES) write(`countries/${c[1]}/index.html`, countryPage(c));
console.log(`Built /countries/ and ${COUNTRIES.length} country pages.`);
