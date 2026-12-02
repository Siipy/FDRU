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
assets/supabase.js      tiny client for the join_campaign / leave_campaign functions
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

## Sign-ups

Sign-ups go to the shared Supabase project used by all of the campaigns, under the campaign `federalise-europe`. The database schema lives in the Siipy/emp repo (`supabase/schema.sql`). This site's key can only call `join_campaign()` and `leave_campaign()`; it can't read the member list. Never put the secret or service_role key in this repo.

The consent box starts unticked, and the exact consent wording is saved with each sign-up. Unsubscribe links in emails should point to `https://federalise.eu/unsubscribe.html?t=<unsubscribe token>`.

## Still to do

- Replace `{{NAME}}` in `index.html`, `privacy.html` and `unsubscribe.html` with the name of the person or organisation running the campaign.
- Set up `privacy@federalise.eu` so it receives mail.

## Publishing

Settings → Pages → Deploy from branch → `main` / root. The custom domain is `federalise.eu` (set in `CNAME`).

DNS at the registrar:

- Apex `federalise.eu`: four `A` records to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (and optionally `AAAA` to `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`).
- `www`: a `CNAME` record to `siipy.github.io`.

Once the certificate is issued, tick **Enforce HTTPS** in Settings → Pages.
