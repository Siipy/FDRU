# Federalise Europe

Campaign site for a democratic, federal Europe: end the national veto, a European government voters can elect and remove, Parliament in charge, one defence and foreign policy, a constitution written with citizens.

An independent citizens' campaign. Not affiliated with or endorsed by the European Union or any of its institutions.

Plain static site for GitHub Pages: no build step at deploy time, no dependencies. The site is in 29 languages (see Languages below).

```
index.html              the homepage
                        links to the quiz, open letter and countries: a small header menu (wide screens), an "explore" band above the sign-up, and the footer. Events: "Homepage link click" with data-track-to (quiz, petition, countries) and data-track-place (header, explore, footer). The quiz link is per language via the explore.quiz.href key (French points at /fr/quiz/). /share/ is deliberately not linked.
privacy.html            privacy policy
unsubscribe.html        one-click unsubscribe (link: unsubscribe.html?t=<token>)
donate/                 "Support running costs" page (English only): bank details behind a reveal button, estimated monthly costs. To add a platform such as Ko-fi, copy the commented-out button in donate/index.html
assets/donate.js        reveal and copy buttons on the donate page; events "Donate bank details reveal" and "Donate copy"
contributor/            contributor dashboard for approved volunteer helpers (English only): sign in by emailed link, see their contributions with status, our feedback and a conversation thread, save drafts, edit and resend when changes are requested, pick open jobs, send translation or article drafts to a review queue. Never publishes. Needs supabase/contributions.sql, approval.sql and contributor-dashboard.sql in Siipy/emp and the redirect URL https://federalise.eu/contributor/ in Supabase Auth
assets/contributor.js   sign-in, dashboard, editor, drafts, thread and submit logic; events "Contributor link requested", "Contribution sent", "Contribution draft saved", "Contribution reply sent" and others (listed at the top of the file)
petition/               the open letter with a live signature counter (English only). Edit the wording in petition/index.html. Needs supabase/petition.sql in Siipy/emp
assets/petition.js      counter, recent signers, sign form and thank-you; events "Petition form started", "Petition signed", "Petition sign blocked", "Petition sign failed", "Petition next step"
assets/petition.css     styles for the letter page only
share/                 public share kit page for partners (English at /share/, French at /fr/partager/): download the quiz pictures, copy ready-made captions, with a box that sets utm_source on every link. noindex and not in the sitemap, on purpose: it is for people we send the link to. All wording, pictures and captions live in share/kits.<lang>.json; to add a language, add share/kits.<code>.json and copy the page to /<code>/ (set <html lang>); to add a kit, add an entry to "kits" and its pictures in share/img/. Partner link: /share/?utm_source=their-name fills the box. Events: "Share kit download", "Share kit copy", "Share kit link copy"
assets/share.js         the share kit page logic
quiz/                   "How federal are you?" quiz (English at /quiz/, every other language at /<code>/quiz/ via quiz.<code>.json; a new language needs a copy of the page under /<code>/quiz/ with <html lang>). Ten statements, 5-point answers, score 0-100%. The answers and the score are never sent to us or stored, statistics included. At the end people can share a picture of their result (story or square) and a link; see Sharing below. All wording lives in quiz/quiz.en.json; to translate, add quiz/quiz.<code>.json with the same keys (ids, reverse flags and URLs unchanged) and the page picks it up from <html lang>. Events: Quiz start, Quiz question, Quiz complete (how many were answered, not the score), Quiz share (method and format), Quiz sign-up click, Quiz retake, Quiz friend visit
quiz/<score>/, <code>/quiz/<score>/, star/, <code>/star/   generated pages behind shared links. Don't edit by hand: run `node tools/build-share.mjs`
assets/quiz.js, quiz.css  the quiz logic and styles
in-varietate/           "In Varietate" in one minute: a flying game played with one button, about one veto stopping 27 countries (English at /in-varietate/, every other language at /<code>/in-varietate/). Plain files, no libraries: game.js and game.css are edited directly. It ends on a "Become a member" button that goes to the sign-up form (utm_source=game). The English address opens in the visitor's browser language if the site has it; it never redirects and stores nothing. Events: "Game start", "Game complete", "Game replay", "Game sign-up click" (language only, never how someone played or voted). Music, picture and font credits in LICENCES.txt
in-varietate/words.json the words only the game has, in every language; its other sentences come from i18n/<code>.json
<code>/in-varietate/    generated pages, like in-varietate/index.html and words.js. Don't edit by hand: run `node tools/build-game.mjs`
tools/build-game.mjs    builds the game's pages and words.js. Run it after changing the game's words, or after build-i18n.mjs if a sentence it borrows changed
questions/              plain-English answer pages with sources (English only): the veto, federation vs
                        confederation, a European army. Plain HTML: edit them directly.
articles/               longer sourced explainers (English only), same look as questions/. Plain HTML: edit directly,
                        and add new ones to EXTRA in tools/build-i18n.mjs so they reach the sitemap.
votes/                  "How did your country's MEPs vote?" (English only): /votes/ picks a country, /votes/<country>/ shows the 9 chosen votes. Generated by tools/build-votes.mjs from HowTheyVote.eu data (ODbL). Don't edit by hand; edit the VOTES list in the script and rebuild. votes/data/mep-votes.csv is the published data
tools/build-votes.mjs   node tools/build-votes.mjs <folder of HowTheyVote .csv.gz files>; checks per-MEP rows add up to official totals, rewrites votes/ and the /votes/ entries in sitemap.xml. NB tools/build-i18n.mjs rewrites sitemap.xml too: add the /votes/ paths to its EXTRA or rerun build-votes afterwards
robots.txt              lets every crawler in and points to the sitemap
sitemap.xml             written by tools/build-i18n.mjs (every language version, plus the pages in its EXTRA list)
assets/style.css        styles
assets/main.js          the ring animation (one canvas, driven by scroll), kinetic type, sign-up
assets/card.js          the member card on the thank-you panel: the member's own star over Europe, with their first name and country if they leave those on. Events "Card share", "Card download" (format, name yes/no, country yes/no) and "Share" (place: card)
assets/share-box.js     the "share your picture" panel used by the quiz and the member card: preview, story/square switch, share, save, WhatsApp, copy link
assets/share-art.js     draws the pictures (quiz result and member card, as story, square or link preview) in the visitor's own browser
assets/preview/         link preview pictures without words, one per quiz score and one per country, drawn by share-art.js through tools/build-share.mjs
tools/build-share.mjs   builds the pages behind shared links, and with --pictures the preview pictures
assets/config.js        Supabase URL, publishable key and this site's campaign slug
assets/supabase.js      tiny client for the join_campaign / leave_campaign / campaign_star_count functions
                        join also sends the member's confirmed country (p_country) and falls back to the older calls on 404; visitorCountry() pre-fills the country box. Needs supabase/member-country-choice.sql in Siipy/emp; until it is run the box stays hidden and sign-up works as before
supabase/star-count.sql SQL for the public star counter (run once in Supabase)
supabase/star-map.sql   SQL for the public star map: members per country only (run once in Supabase)
countries/              generated country landing pages: /countries/ (English index) and /countries/<country>/ for the 27 EU states, each in that country's main language with its flag, star count, a map of the country, a local pitch and the sign-up form. Don't edit by hand: run `node tools/build-countries.mjs`
assets/country.js       star count, country map and sign-up for those pages; assets/country.css styles them; assets/flags/ holds the flags (flag-icons, MIT; Spain and Croatia simplified to stripes)
tools/countries-data.mjs  which countries, their address slug, page language and European Parliament seats
tools/build-countries.mjs builds the country pages (run build-i18n.mjs first if the English words changed); new words for these pages are in i18n/countries.json
map/index.html          the full-screen star map (federalise.eu/map/); add ?demo to see it with made-up numbers
assets/starmap.js       draws the star map (full page and the small one next to the counter), no libraries
assets/map.js           the map page: totals, brightest countries, hover/tap a country, share
assets/map.css          styles for both maps
assets/europe-map.js    country borders (Natural Earth 1:50m, public domain), pre-projected, 34 KB
tools/build-map.mjs     rebuilds europe-map.js (needs node with mapshaper and d3-geo; see the file)
assets/social-card.png  link preview image for pages without their own (1200×630)
assets/icons/           favicons
assets/i18n.js          looks up words for the page's language, runs the language menu, offers a visitor their own language
i18n/<code>.json        translations, one file per language (i18n/en.json holds the English words used by the scripts)
i18n/_english.json      every English string on the site, written by the build script, for translators
i18n/country-names.json country names in Irish, Icelandic, Maltese and Albanian (from Unicode CLDR), which Chrome doesn't have; every other language uses the browser's own. Correct them here, then rebuild
tools/build-i18n.mjs    builds the translated pages from the English ones (node tools/build-i18n.mjs)
<code>/                 generated translated pages, e.g. de/index.html and de/map/index.html. Don't edit these by hand.
```

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Design notes

- **Colours:** official European flag blue `#003399` (Pantone Reflex Blue) and yellow `#FFCC00`, with darker navies for the veto section.
- **The mark:** white stars threaded on a gold ring with a gold star at the centre. The hero shows it in 3D. It is deliberately not the flag (the flag has gold stars and no ring or centre star), so the site doesn't read as official EU material.
- **Type:** Unbounded (display), Instrument Serif italic (accents), Bricolage Grotesque (body), from Google Fonts.
- **Motion:** respects `prefers-reduced-motion` (shows each section's end state).

## Invite links

After joining, a member's card and share buttons share `federalise.eu/star/?r=<their code>` (the code is made in their browser), or `/<code>/star/?r=…` in other languages. That page only carries the link's preview and sends friends on to the homepage with the code; on a country page the link points to that page itself. Links from before (`federalise.eu/?r=<code>`) keep working. A friend who joins from that link is counted for them, and `federalise.eu/?mine=<code>` shows the member how many have joined through it, with the share buttons again. Once there are 50 stars, the hero shows the live count ("1,240 stars so far. Add yours.").

Needs `supabase/referrals.sql` from the Siipy/emp repo, run once in Supabase. Until then sign-ups work exactly as before (the site notices and falls back), and `?mine=` links just show the normal page. In analytics, `Sign-up` events carry `invited: yes/no`, and visits from an invite link log an `Invite visit` event.

### Badges and the top-inviters board

The thank-you panel (and the `?mine=` page) also shows four badges (1, 3, 10 and 25 friends), how far to the next one, and a "Top inviters" list of the ten members with the most friends. Nobody is listed unless they type a name or nickname and press "Add me"; only that name and their count are shown, never an email. Needs `supabase/leaderboard.sql` from Siipy/emp, run once after `referrals.sql`. Until then the badges and board stay hidden. The new words are in English only for now (other languages fall back to English until translated).

## Sharing

**The pictures** are drawn on a canvas in the visitor's browser by `assets/share-art.js`, in the page's language. On the quiz picture 27 stars, one per member state, join the campaign's gold ring until it is closed as far as the score goes; the rest shine in the open sky, so a low score is no less handsome than a high one. The member card shows the member's star rising from their country, with a fine pattern made from their invite code. Like the mark, both have white stars on a gold ring, never the bare circle of gold stars that is the EU flag.

**The links.** WhatsApp, Signal, Facebook, iMessage and others read a page's `<meta>` tags without running its scripts, and keep one preview per address. So each score has its own small page in each language (`/quiz/78/`, `/de/quiz/78/` …) with its own title and picture, which sends whoever opens it to the quiz with `?s=78`. The friend sees that score before starting and next to their own at the end. There is a page for each score that ten answers of 0 to 4 points can give, with at least five answered.

Run `node tools/build-share.mjs` after changing the quiz or card wording (`quiz/quiz.<code>.json`, `js.card…` and `card.ask` in `i18n/<code>.json`), the descriptions of the homepage or quiz pages, or the number of statements. After a change to `assets/share-art.js`, add `--pictures` to redraw the previews too; only that part needs Playwright. Apps keep a preview for days or weeks, so links already sent may go on showing the old one.

**Privacy.** Quiz answers show someone's political views. Nothing about a result is stored or sent unless the person shares it, they can switch the score off first, and the statistics record only that a quiz was finished.

## Languages

The homepage and the star map are in English plus 28 other languages: all 24 official EU languages, and Norwegian (Bokmål), Icelandic, Ukrainian, Serbian (Cyrillic) and Albanian. Each language has its own address (`federalise.eu/de/`, `federalise.eu/fr/map/` …) with `hreflang` links between them, so search engines and link previews pick up the right one.

- **The menu:** the globe button in the header lists every language in its own name. It's a plain `<details>`, so it works without JavaScript.
- **No redirect, nothing stored:** a visitor to the English page whose browser prefers another language we have gets a small "Read this page in …" pill. It never redirects and remembers nothing, so the privacy policy's "nothing is stored on your device" still holds.
- **Sign-ups:** the consent box is translated, and the exact text the visitor saw (in their language) is what's saved with the sign-up.
- **Analytics:** each language is its own page path (`/de/`, `/pl/map/`), and clicks in the menu are tracked as the event `Language`.
- **Fonts:** the Greek, Bulgarian, Ukrainian and Serbian pages also load Commissioner, Manrope and EB Garamond for the letters the main fonts lack.
- **Still in English:** the privacy policy and the unsubscribe page. Translated pages link to the policy marked "(in English)".

**To change any text:** edit the English page (`index.html` or `map/index.html`) or `i18n/<code>.json`, then run `node tools/build-i18n.mjs` and commit the regenerated folders. New text needs a `data-i="key"` (or `data-ia="attribute:key"`) attribute in the English page and a translation in each `i18n/*.json`; `node tools/build-i18n.mjs --check` lists missing keys, and untranslated text falls back to English. To add a language, add it to `LANGS` in the build script and create its JSON file.

The translations were written to read naturally rather than word for word. A native speaker's read-through is still worth having before promoting a language, especially Irish, Maltese and Icelandic.

## Facts used

27 member states; about 450 million people (Eurostat, 1 January 2025: 450.4 million); 24 official languages; 720 MEPs (2024–2029); unanimity in the Council on foreign and security policy, tax and treaty change; the 1941 Ventotene Manifesto (Spinelli and Rossi); the Schuman Declaration, 9 May 1950; the flag adopted by the Council of Europe in 1955 and by the European Communities in the mid-1980s; the European Parliament's November 2023 resolution calling for treaty changes. Check any new claim before adding it.

## Star map

`map/` shows every member as a point of light inside their country, as a night sky over Europe. A country's lights gather in a cluster that grows bigger and brighter with its number of members, with a soft glow where they're dense. There's no minimum: one member shows as one light. Members whose country we don't know drift in the open sky, and members outside the map are counted in the text.

Privacy: the site only ever receives a count per country, from `campaign_star_map()` in `supabase/star-map.sql`. It counts sign-ups from before the current hour (like the counter) and nudges each country by −1, 0 or +1, re-drawn every hour, so nobody can use it to test whether an email is already signed up. The lights are placed at random around a point inside the country, from a fixed random sequence per country, so they never suggest where anyone lives and existing lights stay put as new ones arrive.

Until that SQL has been run, the map page says it lights up soon and the small map on the homepage stays hidden. Add `?demo` to either page to see them with made-up numbers.

## Sign-ups

Sign-ups go to the shared Supabase project used by all of the campaigns, under the campaign `federalise-europe`. The database schema lives in the Siipy/emp repo (`supabase/schema.sql`). This site's key can only call `join_campaign()` and `leave_campaign()`; it can't read the member list. Never put the secret or service_role key in this repo.

The form has one button, "Become a member (free)", and a required two-option switch (a radio group, `name="emailchoice"`) above it: "Send me campaign emails" or "No emails". Nothing is selected by default, pressing the button without a choice highlights the switch and moves focus to it, and the two options are identical in size, weight and style. Membership puts the member's star on the map. "Send me campaign emails" sends database kind `member` (campaign emails; a confirmation link is sent only when the database setting `internal_settings.double_opt_in` is `on`, which is what Siipy/emp's `star-signup.sql` assumes when the row is missing. The privacy policy currently says confirmation is off, so keep that setting and that text in step. When it is on, `join_campaign` returns `confirm` and the page shows the "one more step" message); "No emails" sends kind `star` (member and star on the map, never emailed), so the existing `join_campaign` works unchanged (needs `supabase/star-signup.sql` in Siipy/emp; until it is run a "No emails" sign-up is refused rather than turned into an email subscription). The notice (`f.consent`, with a `data-terms` version on the element), prefixed with `[terms <version>] [choice: member, emails: send me campaign emails|no emails]` and followed by the switch's label and note, is saved as the consent text with each sign-up. Change the version whenever the wording's meaning changes (now `2026-12-e`). Anyone who chose "No emails" sees, once, an equally weighted "yes, send me campaign emails / no thanks, no emails" invitation. Analytics: `Sign-up` events keep `type: member|star` (member = emails, star = no emails) and carry `emails: yes|no`; every sign-up is logged as a conversion. A press with no choice made is logged as `Sign-up blocked` with reason `no-email-choice`. Unsubscribe links in emails should point to `https://federalise.eu/unsubscribe.html?t=<unsubscribe token>`.

## Search

Each page has a description, Open Graph tags (with `og:locale` per language) and a canonical address. The homepage carries Organization and WebSite structured data, and each question page an Article and breadcrumbs. When you add a page, add its address to `EXTRA` in `tools/build-i18n.mjs` and rebuild so it's in the sitemap.

## Still to do

- Set up `privacy@federalise.eu` so it receives mail.

## Publishing

Settings → Pages → Deploy from branch → `main` / root. The custom domain is `federalise.eu` (set in `CNAME`).

DNS at the registrar:

- Apex `federalise.eu`: four `A` records to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (and optionally `AAAA` to `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`).
- `www`: a `CNAME` record to `siipy.github.io`.

Once the certificate is issued, tick **Enforce HTTPS** in Settings → Pages.
