// Builds the translated pages from the English ones. No dependencies: `node tools/build-i18n.mjs`
//
// The English pages (index.html, map/index.html) are the source. Text to translate is marked with
//   data-i="key"                → the element's inner HTML
//   data-ia="attr:key;attr:key" → attributes (content, aria-label, placeholder)
// Translations live in i18n/<code>.json, words used by the scripts in i18n/en.json ("js.*").
// The script writes <code>/index.html and <code>/map/index.html for every language, and refreshes
// the language menu and <head> block (between <!-- i18n:… --> markers) in the English pages.
// Run it again after any change to the English pages or the translations.
//
//   node tools/build-i18n.mjs          build everything
//   node tools/build-i18n.mjs --check  only list missing or extra keys per language
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTRY_PATHS } from './countries-data.mjs';
import { addSkipLink } from './skip-link.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://federalise.eu';
const read = p => readFileSync(join(ROOT, p), 'utf8');
const write = (p, s) => { mkdirSync(dirname(join(ROOT, p)), { recursive: true }); writeFileSync(join(ROOT, p), p.endsWith('.html') ? addSkipLink(s) : s); };

// code (folder and hreflang), locale (numbers, plurals, country names), name in its own language.
// The 24 official EU languages, then other European languages. English first, the rest by name.
export const LANGS = [
  ['en', 'en-GB', 'English'],
  ['bg', 'bg', 'Български'],
  ['cs', 'cs', 'Čeština'],
  ['da', 'da', 'Dansk'],
  ['de', 'de', 'Deutsch'],
  ['et', 'et', 'Eesti'],
  ['el', 'el', 'Ελληνικά'],
  ['es', 'es-ES', 'Español'],
  ['fr', 'fr', 'Français'],
  ['ga', 'ga', 'Gaeilge'],
  ['hr', 'hr', 'Hrvatski'],
  ['is', 'is', 'Íslenska'],
  ['it', 'it', 'Italiano'],
  ['lv', 'lv', 'Latviešu'],
  ['lt', 'lt', 'Lietuvių'],
  ['hu', 'hu', 'Magyar'],
  ['mt', 'mt', 'Malti'],
  ['nl', 'nl', 'Nederlands'],
  ['nb', 'nb', 'Norsk'],
  ['pl', 'pl', 'Polski'],
  ['pt', 'pt-PT', 'Português'],
  ['ro', 'ro', 'Română'],
  ['sq', 'sq', 'Shqip'],
  ['sk', 'sk', 'Slovenčina'],
  ['sl', 'sl', 'Slovenščina'],
  ['sr', 'sr-Cyrl', 'Српски'],
  ['fi', 'fi', 'Suomi'],
  ['sv', 'sv', 'Svenska'],
  ['uk', 'uk', 'Українська'],
];
// The site's fonts have no Greek, and the body and accent fonts no Cyrillic: these pages also load
// fonts that do. The browser uses them only for the letters the main fonts lack.
const NEEDS_FONTS = new Set(['bg', 'el', 'sr', 'uk']);
const EXTRA_FONTS = '<link rel="stylesheet" href="/assets/fonts-alt.css">';
// Chrome has no country names in Irish, Icelandic, Maltese or Albanian (it shows them in the visitor's own browser
// language instead), so the pages in those languages bring their own.
const COUNTRY_NAMES = JSON.parse(read('i18n/country-names.json'));

// Open Graph wants language_TERRITORY. Link previews use it to pick the right language.
const OG_LOCALE = {
  en: 'en_GB', bg: 'bg_BG', cs: 'cs_CZ', da: 'da_DK', de: 'de_DE', et: 'et_EE', el: 'el_GR', es: 'es_ES',
  fr: 'fr_FR', ga: 'ga_IE', hr: 'hr_HR', is: 'is_IS', it: 'it_IT', lv: 'lv_LV', lt: 'lt_LT', hu: 'hu_HU',
  mt: 'mt_MT', nl: 'nl_NL', nb: 'nb_NO', pl: 'pl_PL', pt: 'pt_PT', ro: 'ro_RO', sq: 'sq_AL', sk: 'sk_SK',
  sl: 'sl_SI', sr: 'sr_RS', fi: 'fi_FI', sv: 'sv_SE', uk: 'uk_UA',
};

const PAGES = [
  { src: 'index.html', path: '/' },
  { src: 'map/index.html', path: '/map/' },
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const url = (code, path) => SITE + (code === 'en' ? '' : '/' + code) + path;
const href = (code, path) => (code === 'en' ? '' : '/' + code) + path;

// ── reading and replacing marked text ───────────────────────────────────────
// Finds each element with data-i="key" and the end of its content, counting nested tags of the same name.
function elements(html) {
  const out = [], re = /<([a-zA-Z][\w-]*)\b[^>]*?\sdata-i="([^"]+)"[^>]*>/g;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[1].toLowerCase(), start = m.index + m[0].length;
    const tagRe = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    tagRe.lastIndex = start;
    let depth = 1, t;
    while ((t = tagRe.exec(html))) { depth += t[1] ? -1 : 1; if (!depth) break; }
    if (!t) throw new Error(`No closing </${tag}> for data-i="${m[2]}"`);
    out.push({ key: m[2], start, end: t.index });
  }
  return out;
}
function attrs(html) {
  const out = [];
  for (const m of html.matchAll(/<[^>]*\sdata-ia="([^"]+)"[^>]*>/g)) {
    for (const pair of m[1].split(';')) {
      const [attr, key] = pair.split(':');
      const am = new RegExp(`\\s${attr}="([^"]*)"`).exec(m[0]);
      if (am) out.push({ key, attr, value: unesc(am[1]), tag: m[0], index: m.index });
    }
  }
  return out;
}
function english(html) {
  const s = {};
  for (const e of elements(html)) s[e.key] = html.slice(e.start, e.end).replace(/\s+/g, ' ').trim();
  for (const a of attrs(html)) s[a.key] = a.value;
  return s;
}
function translate(html, dict, missing) {
  const pick = (k, en) => { if (dict[k] == null) { missing.add(k); return en; } return dict[k]; };
  // attributes, tag by tag
  html = html.replace(/<[^>]*\sdata-ia="([^"]+)"[^>]*>/g, (tag, spec) => {
    for (const pair of spec.split(';')) {
      const [attr, key] = pair.split(':');
      tag = tag.replace(new RegExp(`(\\s${attr}=")([^"]*)(")`), (_, p, v, q) => p + esc(pick(key, unesc(v))) + q);
    }
    return tag;
  });
  // element contents, from the end backwards so earlier offsets stay valid
  for (const e of elements(html).reverse()) html = html.slice(0, e.start) + pick(e.key, html.slice(e.start, e.end)) + html.slice(e.end);
  return html;
}

// ── generated blocks ─────────────────────────────────────────────────────────
function block(html, name, content) {
  const re = new RegExp(`([ \\t]*)<!-- i18n:${name} -->[\\s\\S]*?<!-- /i18n:${name} -->`);
  if (!re.test(html)) throw new Error(`missing <!-- i18n:${name} --> marker`);
  return html.replace(re, (_, ind) => `${ind}<!-- i18n:${name} -->\n${content.split('\n').map(l => l && ind + l).join('\n')}\n${ind}<!-- /i18n:${name} -->`);
}
const GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.6 2.5 3.9 5.6 3.9 9.2s-1.3 6.7-3.9 9.2M12 2.8C9.4 5.3 8.1 8.4 8.1 12s1.3 6.7 3.9 9.2"/></svg>';
function switcher(code, path, dict) {
  const name = LANGS.find(l => l[0] === code)[2];
  const items = LANGS.map(([c, , n]) =>
    `    <li><a href="${href(c, path)}" hreflang="${c}" lang="${c}"${c === code ? ' aria-current="true"' : ''} data-track="Language" data-track-to="${c}"><b>${c.toUpperCase()}</b>${n}</a></li>`).join('\n');
  return `<details class="lang">
  <summary title="${esc(dict['lang.label'])}">${GLOBE}<span class="lang-code" aria-hidden="true">${code.toUpperCase()}</span><span class="sr-only">${esc(dict['lang.label'])}: ${esc(name)}</span></summary>
  <div class="lang-menu">
    <p>${esc(dict['lang.choose'])}</p>
    <ul>
${items}
    </ul>
  </div>
</details>`;
}
function head(code, path, dict, all) {
  const locale = LANGS.find(l => l[0] === code)[1];
  const js = {};
  for (const [k, v] of Object.entries(dict)) if (k.startsWith('js.')) js[k] = v;
  const data = { lang: code, locale, s: js };
  if (COUNTRY_NAMES[code]) data.countries = COUNTRY_NAMES[code];
  if (code === 'en') {
    data.offer = {};
    for (const [c] of LANGS) if (c !== 'en') data.offer[c] = { href: href(c, path), text: all[c]['lang.suggest'], close: all[c]['lang.close'] };
  }
  const lines = [`<meta property="og:locale" content="${OG_LOCALE[code]}">`];
  lines.push(...LANGS.map(([c]) => `<link rel="alternate" hreflang="${c}" href="${url(c, path)}">`));
  lines.push(`<link rel="alternate" hreflang="x-default" href="${url('en', path)}">`);
  if (NEEDS_FONTS.has(code)) lines.push(EXTRA_FONTS);
  lines.push(`<script>window.I18N=${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);
  return lines.join('\n');
}

// ── main ────────────────────────────────────────────────────────────────────
const en = JSON.parse(read('i18n/en.json'));
const all = { en };
for (const [c] of LANGS) if (c !== 'en') {
  const f = `i18n/${c}.json`;
  all[c] = existsSync(join(ROOT, f)) ? JSON.parse(read(f)) : {};
}
const source = Object.fromEntries(PAGES.map(p => [p.src, read(p.src)]));
const enText = Object.assign({}, ...PAGES.map(p => english(source[p.src])));
const allKeys = new Set([...Object.keys(enText), ...Object.keys(en)]);
// a reference copy of every English string, for translators
write('i18n/_english.json', JSON.stringify({ ...enText, ...en }, null, 2) + '\n');

let problems = 0;
for (const [c] of LANGS) if (c !== 'en') {
  const have = new Set(Object.keys(all[c]));
  const miss = [...allKeys].filter(k => !have.has(k)), extra = [...have].filter(k => !allKeys.has(k));
  if (miss.length || extra.length) { problems++; console.log(`${c}: ${miss.length} missing${miss.length ? ' (' + miss.join(', ') + ')' : ''}${extra.length ? `; ${extra.length} unknown (${extra.join(', ')})` : ''}`); }
}
if (!problems) console.log(`All ${LANGS.length - 1} translations have every key.`);
if (process.argv.includes('--check')) process.exit(problems ? 1 : 0);

for (const p of PAGES) {
  let html = source[p.src];
  for (const [c] of LANGS) {
    const dict = { ...en, ...all[c] };
    if (c === 'en') {
      html = block(html, 'switcher', switcher('en', p.path, en));
      html = block(html, 'head', head('en', p.path, en, all));
      write(p.src, html);
      continue;
    }
    const missing = new Set();
    let out = translate(html, dict, missing);
    out = block(out, 'switcher', switcher(c, p.path, dict));
    out = block(out, 'head', head(c, p.path, dict, all));
    const locale = LANGS.find(l => l[0] === c)[1];
    out = out
      .replace(/<html lang="[^"]*"/, `<html lang="${locale}"`)
      .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url(c, p.path)}"`)
      .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url(c, p.path)}"`)
      // everything shared lives at the site root
      .replace(/(href|src)="(?:\.\.\/)*assets\//g, '$1="/assets/')
      .replace(/href="(?:\.\.\/)*(privacy|remove-star)\.html"/g, 'href="/$1.html"')
      .replace(/href="\.\.\/(#[^"]*)?"/g, (_, h) => `href="/${c}/${h || ''}"`);
    out = out.replace(/(<!-- i18n:head -->)/, `<!-- Generated by tools/build-i18n.mjs from /${p.src}. Edit the English page or i18n/${c}.json, not this file. -->\n$1`);
    write(join(c, p.src), out);
  }
}
console.log('Built', (LANGS.length - 1) * PAGES.length, 'translated pages.');

// ── sitemap.xml ─────────────────────────────────────────────────────────────
// Every language version of the translated pages, with hreflang links between them, plus the
// English-only pages listed in EXTRA. Add new pages to EXTRA so search engines find them.
const EXTRA = ['/articles/', '/articles/what-is-qualified-majority-voting/', '/articles/how-the-veto-lets-one-government-stall-europe/', '/articles/can-one-government-block-the-eu/', '/articles/what-would-marine-le-pens-national-rally-mean-for-the-eu/', '/articles/what-could-the-uk-look-like-back-in-a-reformed-eu/', '/articles/how-a-federal-europe-would-work/', '/questions/', '/questions/eu-veto/', '/questions/federation-vs-confederation/', '/questions/european-army/', '/quiz/', '/bg/quiz/', '/cs/quiz/', '/da/quiz/', '/de/quiz/', '/et/quiz/', '/el/quiz/', '/es/quiz/', '/fr/quiz/', '/ga/quiz/', '/hr/quiz/', '/is/quiz/', '/it/quiz/', '/lv/quiz/', '/lt/quiz/', '/hu/quiz/', '/mt/quiz/', '/nl/quiz/', '/nb/quiz/', '/pl/quiz/', '/pt/quiz/', '/ro/quiz/', '/sq/quiz/', '/sk/quiz/', '/sl/quiz/', '/sr/quiz/', '/fi/quiz/', '/sv/quiz/', '/uk/quiz/', '/petition/'];
// the MEP voting records are built by build-votes.mjs; list them here too so rebuilding the sitemap here doesn't drop them
const VOTES_PATHS = existsSync(join(ROOT, 'votes/index.html')) ? ['/votes/', ...readdirSync(join(ROOT, 'votes'), { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(join(ROOT, 'votes', d.name, 'index.html'))).map(d => `/votes/${d.name}/`).sort()] : [];
// the one-minute game has a page in every language, written by build-game.mjs
const GAME_PATHS = LANGS.map(([c]) => (c === 'en' ? '' : '/' + c) + '/in-varietate/').filter(p => existsSync(join(ROOT, p.slice(1), 'index.html')));
const sm = ['<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
for (const p of PAGES) for (const [c] of LANGS) {
  sm.push('  <url>', `    <loc>${url(c, p.path)}</loc>`);
  for (const [a] of LANGS) sm.push(`    <xhtml:link rel="alternate" hreflang="${a}" href="${url(a, p.path)}"/>`);
  sm.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${url('en', p.path)}"/>`, '  </url>');
}
for (const path of [...EXTRA, ...COUNTRY_PATHS, ...VOTES_PATHS, ...GAME_PATHS]) {
  const f = join(path.slice(1), 'index.html');
  if (!existsSync(join(ROOT, f))) throw new Error(`sitemap: ${f} is listed in EXTRA but doesn't exist`);
  sm.push('  <url>', `    <loc>${SITE}${path}</loc>`, '  </url>');
}
sm.push('</urlset>', '');
write('sitemap.xml', sm.join('\n'));
console.log('Wrote sitemap.xml with', PAGES.length * LANGS.length + EXTRA.length + COUNTRY_PATHS.length + VOTES_PATHS.length + GAME_PATHS.length, 'addresses.');
