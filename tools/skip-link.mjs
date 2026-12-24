// Adds (or refreshes) the "skip to main content" link: the first thing a keyboard or screen-reader user reaches.
// Used by every generator and by `node tools/skip-link.mjs` to fix the hand-written pages in place.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SKIP = {
  en: 'Skip to main content', bg: 'Към основното съдържание', cs: 'Přeskočit na hlavní obsah', da: 'Gå til hovedindholdet',
  de: 'Zum Hauptinhalt springen', et: 'Liigu põhisisu juurde', el: 'Μετάβαση στο κύριο περιεχόμενο', es: 'Saltar al contenido principal',
  fi: 'Siirry pääsisältöön', fr: 'Aller au contenu principal', ga: 'Léim go dtí an príomhábhar', hr: 'Prijeđi na glavni sadržaj',
  hu: 'Ugrás a fő tartalomra', is: 'Fara í aðalefni', it: 'Vai al contenuto principale', lv: 'Pāriet uz galveno saturu',
  lt: 'Pereiti prie pagrindinio turinio', mt: 'Aqbeż għall-kontenut ewlieni', nl: 'Naar de hoofdinhoud', nb: 'Gå til hovedinnholdet',
  pl: 'Przejdź do głównej treści', pt: 'Saltar para o conteúdo principal', ro: 'Salt la conținutul principal', sk: 'Preskočiť na hlavný obsah',
  sl: 'Preskoči na glavno vsebino', sq: 'Kalo te përmbajtja kryesore', sr: 'Пређи на главни садржај', sv: 'Hoppa till huvudinnehållet',
  uk: 'Перейти до основного вмісту',
};
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function addSkipLink(html) {
  const lang = (html.match(/<html lang="([^"]*)"/) || [, 'en'])[1].split('-')[0].toLowerCase();
  const text = esc(SKIP[lang] || SKIP.en);
  html = html.replace(/<a class="skip"[^>]*>.*?<\/a>\n?/, '');
  html = html.replace(/<main(?![^>]*\bid=)/, '<main id="main"');
  const target = (html.match(/<main[^>]*\bid="([^"]+)"/) || [])[1]; // the quiz keeps its own id
  if (!target) return html;
  return html.replace(/(<body[^>]*>\n?)/, `$1<a class="skip" href="#${target}">${text}</a>\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  let n = 0;
  const walk = d => { for (const f of readdirSync(d)) {
    if (f === '.git' || f === 'node_modules') continue;
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.html')) { const a = readFileSync(p, 'utf8'), b = addSkipLink(a); if (a !== b) { writeFileSync(p, b); n++; } }
  } };
  walk(root);
  console.log('Updated', n, 'pages.');
}
