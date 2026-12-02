# Federalise Europe

Campaign site for a democratic, federal Europe: end the national veto, a European government voters can elect and remove, Parliament in charge, one defence and foreign policy, a constitution written with citizens.

An independent citizens' campaign. Not affiliated with or endorsed by the European Union or any of its institutions.

Plain static site for GitHub Pages: no build step, no dependencies.

```
index.html              the homepage
assets/style.css        styles
assets/main.js          the ring animation (one canvas, driven by scroll), kinetic type, sign-up stub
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

## Still to do

- **Sign-up:** the form validates but saves nothing. Hook it up to Supabase in `assets/main.js` (the `submit` handler).
- **Domain:** add a `CNAME` file containing the domain (e.g. `federaliseurope.org`) once it's registered. The social card URL in `index.html` assumes that domain.

## Publishing

Settings → Pages → Deploy from branch → `main` / root.
