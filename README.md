# Federalise Europe

Campaign site for a democratic, federal Europe: end the national veto, a European government voters can elect and remove, Parliament in charge, one defence and foreign policy, a constitution written with citizens.

An independent citizens' campaign. Not affiliated with or endorsed by the European Union or any of its institutions.

Plain static site for GitHub Pages: no build step, no dependencies.

```
index.html              the homepage
privacy.html            privacy policy
unsubscribe.html        one-click unsubscribe (link: unsubscribe.html?t=<token>)
assets/style.css        styles
assets/main.js          the ring animation (one canvas, driven by scroll), kinetic type, sign-up
assets/config.js        Supabase URL, publishable key and this site's campaign slug
assets/supabase.js      tiny client for the join_campaign / leave_campaign / campaign_star_count functions
supabase/star-count.sql SQL for the public star counter (run once in Supabase)
supabase/star-map.sql   SQL for the public star map: members per country only (run once in Supabase)
map/index.html          the full-screen star map (federalise.eu/map/); add ?demo to see it with made-up numbers
assets/starmap.js       draws the star map (full page and the small one next to the counter), no libraries
assets/map.js           the map page: totals, brightest countries, hover/tap a country, share
assets/map.css          styles for both maps
assets/europe-map.js    country borders (Natural Earth 1:50m, public domain), pre-projected, 34 KB
tools/build-map.mjs     rebuilds europe-map.js (needs node with mapshaper and d3-geo; see the file)
assets/social-card.png  link preview image (1200×630)
assets/icons/           favicons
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

## Facts used

27 member states; about 450 million people (Eurostat, 1 January 2025: 450.4 million); 24 official languages; 720 MEPs (2024–2029); unanimity in the Council on foreign and security policy, tax and treaty change; the 1941 Ventotene Manifesto (Spinelli and Rossi); the Schuman Declaration, 9 May 1950; the flag adopted by the Council of Europe in 1955 and by the European Communities in the mid-1980s; the European Parliament's November 2023 resolution calling for treaty changes. Check any new claim before adding it.

## Star map

`map/` shows every member as a point of light inside their country, as a night sky over Europe. A country's lights gather in a cluster that grows bigger and brighter with its number of members, with a soft glow where they're dense. There's no minimum: one member shows as one light. Members whose country we don't know drift in the open sky, and members outside the map are counted in the text.

Privacy: the site only ever receives a count per country, from `campaign_star_map()` in `supabase/star-map.sql`. It counts sign-ups from before the current hour (like the counter) and nudges each country by −1, 0 or +1, re-drawn every hour, so nobody can use it to test whether an email is already signed up. The lights are placed at random around a point inside the country, from a fixed random sequence per country, so they never suggest where anyone lives and existing lights stay put as new ones arrive.

Until that SQL has been run, the map page says it lights up soon and the small map on the homepage stays hidden. Add `?demo` to either page to see them with made-up numbers.

## Sign-ups

Sign-ups go to the shared Supabase project used by all of the campaigns, under the campaign `federalise-europe`. The database schema lives in the Siipy/emp repo (`supabase/schema.sql`). This site's key can only call `join_campaign()` and `leave_campaign()`; it can't read the member list. Never put the secret or service_role key in this repo.

The consent box starts unticked, and the exact consent wording is saved with each sign-up. Unsubscribe links in emails should point to `https://federalise.eu/unsubscribe.html?t=<unsubscribe token>`.

## Still to do

- Set up `privacy@federalise.eu` so it receives mail.

## Publishing

Settings → Pages → Deploy from branch → `main` / root. The custom domain is `federalise.eu` (set in `CNAME`).

DNS at the registrar:

- Apex `federalise.eu`: four `A` records to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (and optionally `AAAA` to `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`).
- `www`: a `CNAME` record to `siipy.github.io`.

Once the certificate is issued, tick **Enforce HTTPS** in Settings → Pages.
