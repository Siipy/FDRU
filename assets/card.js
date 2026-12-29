/* The member card. After a sign-up, or when members open their own invite link (?mine=<code>), the panel under the form
   offers a picture with their own star, to post on Instagram or send to friends. It is drawn in their browser by
   share-art.js and shown by share-box.js; nothing is uploaded or stored.

   What goes on it: "I've added my star for a federal Europe", and their first name and country for as long as they leave
   those switched on. No email and no star number: the database deliberately never tells a member their position.
   The link that goes with it is their personal invite link, so friends who join through it count as theirs.

   main.js and country.js fill in window.feMember ({ url, name, code, country }) and send the event "femember" when the
   panel opens. If anything here can't load, the plain Share, WhatsApp and Copy link buttons stay where they are.
   Events: "Card share", "Card download" ({ format, name: yes/no, country: yes/no }), "Share" ({ method, place: card }). */
(() => {
  'use strict';
  const root = document.getElementById('memberCard'), done = document.getElementById('done'), form = document.getElementById('joinForm');
  if (!root || !done || !window.t) return;
  const t = window.t, el = tag => document.createElement(tag);
  const EUROPE = 'AD AL AM AT AZ BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GE GG GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM TR UA VA XK'.split(' ');
  // country names come from the page in languages that some browsers don't have (i18n/country-names.json), else from the browser
  const own = (window.I18N && window.I18N.countries) || {};
  let names = null; try { names = new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'region' }); } catch (_) {}
  const nameOf = cc => { const n = own[cc] || (names && names.of(cc)); return n && n !== cc ? n : cc === 'XK' ? 'Kosovo' : cc; };
  let member = null, box = null, tick = null, pick = null, loading = null;

  const script = src => new Promise((ok, no) => { const s = el('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const load = () => loading = loading || script('/assets/share-art.js').then(() => Promise.all([script('/assets/share-box.js'), window.ShareArt.ready([t('js.cardLine'), t('js.cardAccent')])])).catch(e => { loading = null; throw e; });
  const name = () => (tick.checked ? member.name : ''), country = () => pick.value;

  // the member's own switches: first name on or off, and which country the star rises from
  function options() {
    const wrap = el('div'), a = el('label'), b = el('label'), as = el('span'), bs = el('span');
    wrap.className = 'sbox-opts'; a.className = b.className = 'sbox-opt';
    tick = el('input'); tick.type = 'checkbox'; as.textContent = t('js.cardName'); a.append(tick, as);
    pick = el('select'); bs.textContent = t('js.cardCountry'); b.append(bs, pick); wrap.append(a, b);
    tick.addEventListener('change', () => box.refresh()); pick.addEventListener('change', () => box.refresh());
    return wrap;
  }
  function fill() {
    tick.checked = !!member.name; tick.parentNode.hidden = !member.name;
    const list = EUROPE.concat(member.country && !EUROPE.includes(member.country) ? member.country : []).map(cc => [cc, nameOf(cc)]).sort((x, y) => x[1].localeCompare(y[1], document.documentElement.lang || 'en'));
    pick.replaceChildren(...[['', t('js.cardNone')], ...list].map(([v, label]) => { const o = el('option'); o.value = v; o.textContent = label; return o; }));
    pick.value = member.country || '';
  }

  async function open() {
    member = window.feMember; if (!member) return;
    try {
      await load(); await window.ShareArt.ready([member.name, ...EUROPE.map(nameOf)]); // the letters in names and countries too
      if (box) { fill(); return box.refresh(true); }
      const extra = options(), title = el('h4'), panel = el('div'); fill();
      title.className = 'card-title'; title.textContent = t('js.cardH'); root.replaceChildren(title, panel); done.classList.add('has-card');
      const who = () => [name(), country() && nameOf(country())].filter(Boolean).join(' · ');
      const used = format => ({ format, name: name() ? 'yes' : 'no', country: country() ? 'yes' : 'no' });
      box = window.ShareBox(panel, {
        draw: (canvas, o) => window.ShareArt.member(canvas, { ...o, line: t('js.cardLine'), accent: t('js.cardAccent'), name: name(), country: country(), countryName: country() && nameOf(country()), seed: member.code }),
        link: () => member.url, text: () => t('js.shareMsg'), alt: () => [t('js.cardLine') + ' ' + t('js.cardAccent'), who()].filter(Boolean).join(' '),
        file: 'federalise-europe-star', extra,
        labels: { story: t('js.cardStory'), square: t('js.cardSquare'), share: t('js.cardShare'), save: t('js.cardSave'), copy: document.getElementById('copyBtn').textContent, copied: t('js.linkCopied'), saved: t('js.cardSaved'), hold: t('js.cardHold'), tip: t('js.cardTip'), privacy: t('js.cardPrivacy') },
        onShare: (method, format) => { if (!window.track) return; if (method === 'image') window.track('Card share', used(format)); else if (method === 'save') window.track('Card download', used(format)); else window.track('Share', { method: method === 'link' ? 'copy link' : method, place: 'card' }); }
      });
    } catch (_) { done.classList.remove('has-card'); root.replaceChildren(); box = null; } // the plain buttons are still there
  }

  if (form) form.addEventListener('submit', () => { load().catch(() => {}); }); // get the drawing code while the sign-up is on its way
  document.addEventListener('femember', open);
  if (window.feMember) open();
})();
