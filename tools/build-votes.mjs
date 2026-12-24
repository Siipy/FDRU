// Builds the "How did your country's MEPs vote?" pages: /votes/ and /votes/<country>/.
//
//   node tools/build-votes.mjs <folder-with-HowTheyVote-csv.gz-files>
//
// Get the folder by downloading these from https://github.com/HowTheyVote/data/releases/latest
// (votes, member_votes, members, groups, countries, all as .csv.gz). Re-run weekly or whenever
// the list in VOTES below changes. It writes plain HTML plus votes/data/mep-votes.csv.
//
// Data: HowTheyVote.eu, Open Database License 1.0 (https://howtheyvote.eu/data).
// Only name, country, group, party and the vote are published. Nothing else from members.csv
// (no birth dates, emails, social accounts or photos) ever leaves this script.
import { addSkipLink } from './skip-link.mjs';
import { createReadStream, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.argv[2];
if (!SRC) { console.error('Usage: node tools/build-votes.mjs <folder with the HowTheyVote .csv.gz files>'); process.exit(1); }

// ── The votes shown. Selection rule is published on /votes/ and must stay in step with it. ──
// `note` says only what the vote text says, in neutral words. Add a vote by adding a row.
const VOTES = [
  { id: 145654, topic: 'Treaty change', short: 'Call for a Convention to revise the Treaties',
    note: 'Called on EU leaders to set up a Convention to revise the Treaties. Its proposals include ending national vetoes and a direct right of legislative initiative for Parliament.' },
  { id: 143699, topic: 'Powers of Parliament', short: 'Parliament’s right of initiative',
    note: 'Argued for strengthening Parliament’s powers and for a new agreement between the institutions to prevent legislative deadlock.' },
  { id: 160487, topic: 'Treaty change', short: 'Proposals to amend the Treaties',
    note: 'Parliament’s formal proposals to amend the EU Treaties.' },
  { id: 164582, topic: 'Voting rules', short: 'Deepening integration before enlargement',
    note: 'Called for more effective decision-making by moving away from unanimity through existing and future Treaty mechanisms, and for more budget capacity and roadmaps for accession countries.' },
  { id: 172867, topic: 'Defence', short: 'White paper on the future of European defence',
    note: 'Called for more arms and ammunition for Ukraine and for simpler defence decision-making.' },
  { id: 180195, topic: 'Enlargement', short: 'Institutional consequences of enlargement',
    note: 'Resolution on the institutional consequences of the EU enlargement negotiations. It says institutional and budget reforms should be completed before enlargement, that qualified majority voting must be redefined to balance larger and smaller states, and that Parliament should be on an equal footing with the Council, including a right of legislative initiative. It also describes enlargement as a long-term geostrategic investment.' },
  { id: 181542, topic: 'Institutions', short: 'Institutional aspects of the Draghi report',
    note: 'Resolution on the institutional aspects of the Draghi report on the future of European competitiveness. It invites the European Council to consider Treaty revision using the simplified procedure, calls for qualified majority voting and the ordinary legislative procedure in key areas where necessary, and says Parliament should have a right of legislative initiative. It also covers simplification, the EU budget and own resources.' },
  { id: 181566, topic: 'Limits on EU action', short: 'Subsidiarity and national parliaments',
    note: 'Resolution on subsidiarity, proportionality and the role of national parliaments. It restates that decisions should be taken as close to citizens as possible.' },
  { id: 186518, topic: 'Enlargement', short: 'EU enlargement strategy',
    note: 'Resolution on the enlargement strategy. It says greater use of qualified majority voting is needed in areas relevant to the accession process.' },
];

// ── CSV reading ──
function parseLine(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur); return out;
}
async function eachRow(name, fn) {
  const rl = createInterface({ input: createReadStream(join(SRC, name + '.csv.gz')).pipe(createGunzip()), crlfDelay: Infinity });
  let head = null;
  for await (const line of rl) {
    if (!line) continue;
    const f = parseLine(line);
    if (!head) { head = f; continue; }
    const row = {}; head.forEach((h, i) => row[h] = f[i] ?? ''); fn(row);
  }
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmtDate = d => new Date(d.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// ── load ──
const votesById = new Map(); let latest = null;
await eachRow('votes', r => {
  votesById.set(+r.id, r);
  if (!latest || r.timestamp > latest.timestamp) latest = r;
});
for (const v of VOTES) {
  const r = votesById.get(v.id);
  if (!r) throw new Error(`Vote ${v.id} is not in votes.csv`);
  Object.assign(v, { date: r.timestamp.slice(0, 10), title: r.display_title, ref: r.reference,
    total: { FOR: +r.count_for, AGAINST: +r.count_against, ABSTENTION: +r.count_abstention, DID_NOT_VOTE: +r.count_did_not_vote } });
}
VOTES.sort((a, b) => a.date.localeCompare(b.date));

const countries = new Map(); await eachRow('countries', r => countries.set(r.code, r.label));
const members = new Map();
await eachRow('members', r => members.set(r.id, { first: r.first_name, last: r.last_name }));   // nothing else is kept

const wanted = new Set(VOTES.map(v => v.id)), latestId = +latest.id;
const rows = []; const currentIds = new Set();
await eachRow('member_votes', r => {
  const vid = +r.vote_id;
  if (vid === latestId) currentIds.add(r.member_id);
  if (wanted.has(vid)) rows.push({ vid, mid: r.member_id, pos: r.position, cc: r.country_code,
    group: r.group_short_label, party: r.national_party_short_label });
});

// Sanity: every selected vote's per-MEP rows must add up to the official total.
for (const v of VOTES) {
  const n = { FOR: 0, AGAINST: 0, ABSTENTION: 0, DID_NOT_VOTE: 0 };
  for (const r of rows) if (r.vid === v.id) n[r.pos]++;
  for (const k of Object.keys(n)) if (n[k] !== v.total[k]) throw new Error(`Vote ${v.id}: ${k} per-MEP rows ${n[k]} ≠ official ${v.total[k]}`);
}

// ── per country ──
const byCountry = new Map();   // code -> { tot: {voteId: counts}, mep: Map(mid -> {name, group, party, pos:{voteId:pos}}) }
const get = cc => { if (!byCountry.has(cc)) byCountry.set(cc, { tot: {}, mep: new Map() }); return byCountry.get(cc); };
// current MEPs: country, group and party from the latest vote
const cur = new Map();
await eachRow('member_votes', r => { if (+r.vote_id === latestId) cur.set(r.member_id, r); });
for (const [mid, r] of cur) {
  const m = members.get(mid), c = get(r.country_code);
  c.mep.set(mid, { name: `${m.first} ${m.last}`, last: m.last, group: r.group_short_label, party: r.national_party_short_label, pos: {} });
}
for (const r of rows) {
  const c = get(r.cc);
  const t = c.tot[r.vid] ??= { FOR: 0, AGAINST: 0, ABSTENTION: 0, DID_NOT_VOTE: 0 };
  t[r.pos]++;
  const e = c.mep.get(r.mid); if (e) e.pos[r.vid] = r.pos;
}

// ── page shell, borrowed from /questions/ so the look stays identical ──
const q = readFileSync(join(ROOT, 'questions/index.html'), 'utf8');
const cut = (a, b) => { const i = q.indexOf(a), j = q.indexOf(b, i) + b.length; return q.slice(i, j); };
const SVG = cut('<svg width="0"', '</svg>'), HEADER = cut('<header class="top">', '</header>'), FOOTER = cut('<footer>', '</footer>');
const FONTS = q.match(/<link rel="preconnect"[\s\S]*?display=swap" rel="stylesheet">/)[0];
const SITE = 'https://federalise.eu';
const updated = fmtDate(latest.timestamp);

function shell({ path, title, desc, crumbs, body }) {
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)} · Federalise Europe</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#003399">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Federalise Europe">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/assets/social-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", name: title, description: desc, url: SITE + path, inLanguage: "en-GB", isPartOf: { "@type": "WebSite", name: "Federalise Europe", url: SITE + "/" } }).replace(/</g, "\\u003c")}</script>
<link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/icons/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
${FONTS}
<link rel="stylesheet" href="/assets/style.css">
<script src="/assets/analytics.js" defer></script>
</head>
<body class="page">
${SVG}
${HEADER}
<main class="doc votes">
  <p class="crumbs">${crumbs}</p>
${body}
</main>
${FOOTER}
</body>
</html>
`;
}

const LABEL = { FOR: 'For', AGAINST: 'Against', ABSTENTION: 'Abstained', DID_NOT_VOTE: 'No vote' };
const SHORT = { FOR: 'For', AGAINST: 'Against', ABSTENTION: 'Abst.', DID_NOT_VOTE: 'No vote' };
const CLS = { FOR: 'f', AGAINST: 'a', ABSTENTION: 'b', DID_NOT_VOTE: 'x' };
const voteLink = v => `https://howtheyvote.eu/votes/${v.id}`;

const methodology = `  <h2 id="how">How this works</h2>
  <p><b>The data.</b> Every vote here is a roll-call vote in a plenary session of the European Parliament, where each MEP's vote is recorded by name. The records come from <a href="https://howtheyvote.eu">HowTheyVote.eu</a>, which collects them from the Parliament's own official records. Each vote below links to its page there, and you can compare it with the official record.</p>
  <p><b>Which votes.</b> Federalise Europe is a campaign for a federal Europe, so you should know we chose the list. The rule is written down: <i>final votes on a whole resolution that is mainly about changing the Treaties, how EU decisions are taken, the powers of the Parliament, the institutional side of enlargement, common defence, or the limits on EU action.</i> Votes are included whichever way they went and whoever backed them, and one of them (subsidiarity and national parliaments) is on the other side of the debate from our campaign. We do not pick out amendments or leave out votes because of the result. If you think a vote that fits the rule is missing, write to <a href="mailto:privacy@federalise.eu">privacy@federalise.eu</a>.</p>
  <p><b>What a vote does and does not tell you.</b> A vote is not a person's whole position. Some of these resolutions cover several issues at once, so an MEP can vote for or against for reasons that have nothing to do with the topic in the title. Most are Parliament resolutions that do not change the law. We give no score, no ranking and no "agrees with us" label. We show only what was recorded.</p>
  <p><b>Reading the table.</b> <i>No vote</i> means the MEP was in office but no vote was recorded for them. There are many possible reasons, including illness, authorised absence or other Parliament business, so please do not read it as a judgement. A dash means the MEP was not yet in Parliament on that date, because the 2024 election brought a new Parliament. The table lists the MEPs currently in office; the totals above it count everyone who was an MEP for that country on the day.</p>
  <p><b>Mistakes.</b> The data is checked before each publication (the per-MEP records add up to the official totals for every vote). If something looks wrong, tell us at <a href="mailto:privacy@federalise.eu">privacy@federalise.eu</a> and we will check it against the Parliament's record.</p>
  <p><b>Personal data.</b> The names, parties and votes of MEPs are public record: they are recorded and published by the Parliament itself, and how elected representatives vote in office is a matter of public interest. We publish only what is listed under Licence below, and only for MEPs currently in office. Any MEP, or anyone else, can ask us to correct or remove an entry by writing to <a href="mailto:privacy@federalise.eu">privacy@federalise.eu</a>. See our <a href="/privacy.html">privacy policy</a>.</p>
  <p><b>Licence.</b> Data source: <a href="https://howtheyvote.eu">HowTheyVote.eu</a> (<a href="https://opendatacommons.org/licenses/odbl/1.0/">Open Database License</a>). The MEP-by-MEP list we publish is available to download as <a href="/votes/data/mep-votes.csv">mep-votes.csv</a> under the same licence. Only names, country, group, party and votes are used: no photos and no personal contact details.</p>`;

function voteList() {
  return `  <ol class="vlist">
${VOTES.map((v, i) => `    <li><span class="vn">${i + 1}</span><div><b>${esc(v.short)}</b><small>${fmtDate(v.date)} · ${esc(v.topic)} · ${v.total.FOR} for, ${v.total.AGAINST} against, ${v.total.ABSTENTION} abstained</small><p>${esc(v.note)} <a href="${voteLink(v)}">Official record via HowTheyVote</a></p></div></li>`).join('\n')}
  </ol>`;
}

const list = [...byCountry.keys()].filter(cc => countries.has(cc)).sort((a, b) => countries.get(a).localeCompare(countries.get(b)));

// index
mkdirSync(join(ROOT, 'votes/data'), { recursive: true });
writeFileSync(join(ROOT, 'votes/index.html'), addSkipLink(shell({
  path: '/votes/',
  title: 'How did your country’s MEPs vote on European integration?',
  desc: 'Pick your country and see how its MEPs voted on treaty change, voting rules, Parliament’s powers, enlargement and defence. Every vote sourced and checkable.',
  crumbs: '<a href="/">Federalise Europe</a> / Votes',
  body: `  <h1>How did your MEPs vote?</h1>
  <p class="updated">Data to ${updated}</p>
  <p>Pick your country to see how its Members of the European Parliament voted on ${VOTES.length} key votes about changing the Treaties, how EU decisions are taken, the Parliament's powers, enlargement and defence. We show what was recorded and nothing else, and every vote links to the official record.</p>
  <ul class="cgrid">
${list.map(cc => `    <li><a href="/votes/${slug(countries.get(cc))}/">${esc(countries.get(cc))}</a></li>`).join('\n')}
  </ul>
  <h2 id="votes">The ${VOTES.length} votes</h2>
${voteList()}
${methodology}
  <aside class="next">
    <h2>Want a Europe that can act?</h2>
    <p>Federalise Europe is an independent citizens' campaign to end the national veto and build a European democracy you can vote for. Become a member and watch the map of Europe fill up.</p>
    <a class="btn-gold" href="/#join" data-track="Add your star click" data-track-place="votes page"><span>Become a member</span><svg aria-hidden="true"><use href="#star"/></svg></a>
  </aside>`,
})));

// country pages
const csv = [['vote_id', 'vote_date', 'vote_title', 'mep', 'country', 'group', 'national_party', 'position']];
for (const cc of list) {
  const name = countries.get(cc), c = byCountry.get(cc);
  const meps = [...c.mep.values()].sort((a, b) => a.last.localeCompare(b.last) || a.name.localeCompare(b.name));
  const sum = VOTES.map((v, i) => {
    const t = c.tot[v.id] ?? { FOR: 0, AGAINST: 0, ABSTENTION: 0, DID_NOT_VOTE: 0 };
    return `<tr><td><span class="vn">${i + 1}</span></td><td>${esc(v.short)}<small>${fmtDate(v.date)}</small></td><td class="n f">${t.FOR}</td><td class="n a">${t.AGAINST}</td><td class="n b">${t.ABSTENTION}</td><td class="n x">${t.DID_NOT_VOTE}</td></tr>`;
  }).join('\n');
  const head = VOTES.map((v, i) => `<th scope="col" title="${esc(v.short)}"><span class="vn">${i + 1}</span></th>`).join('');
  const rowsHtml = meps.map(m => `<tr><th scope="row">${esc(m.name)}<small>${esc(m.group)}${m.party ? ' · ' + esc(m.party) : ''}</small></th>${VOTES.map(v => {
    const p = m.pos[v.id];
    return p ? `<td class="${CLS[p]}">${SHORT[p]}</td>` : `<td class="d" title="Not an MEP on this date">–</td>`;
  }).join('')}</tr>`).join('\n');
  for (const r of rows) if (r.cc === cc) {
    const m = members.get(r.mid), v = votesById.get(r.vid);
    csv.push([r.vid, v.timestamp.slice(0, 10), v.display_title, `${m.first} ${m.last}`, name, r.group, r.party, r.pos]);
  }
  const path = `/votes/${slug(name)}/`;
  mkdirSync(join(ROOT, path.slice(1)), { recursive: true });
  writeFileSync(join(ROOT, path.slice(1), 'index.html'), addSkipLink(shell({
    path,
    title: `How ${name}’s MEPs voted on European integration`,
    desc: `How the MEPs from ${name} voted on treaty change, voting rules, Parliament’s powers, enlargement and defence. Each vote sourced to the official record.`,
    crumbs: `<a href="/">Federalise Europe</a> / <a href="/votes/">Votes</a> / ${esc(name)}`,
    body: `  <h1>How ${esc(name)}'s MEPs voted.</h1>
  <p class="updated">Data to ${updated}</p>
  <p>${VOTES.length} votes in the European Parliament about changing the Treaties, how EU decisions are taken, the Parliament's powers, enlargement and defence. A vote is not a person's whole position: <a href="/votes/#how">read how to use this page</a>.</p>
  <h2>${esc(name)} as a whole</h2>
  <div class="tbl"><table class="vsum"><thead><tr><th></th><th>Vote</th><th class="n">For</th><th class="n">Against</th><th class="n">Abst.</th><th class="n">No vote</th></tr></thead><tbody>
${sum}
</tbody></table></div>
  <p class="fine">Counts everyone who was an MEP for ${esc(name)} on the day of the vote.</p>
  <h2>MEP by MEP</h2>
  <p>The MEPs currently in office (${meps.length}). Numbers are the votes in the list below. A dash means they were not yet an MEP then.</p>
  <div class="tbl vtab"><table class="vmep"><thead><tr><th scope="col">MEP</th>${head}</tr></thead><tbody>
${rowsHtml}
</tbody></table></div>
  <h2>The votes</h2>
${voteList()}
  <p class="fine">Data source: <a href="https://howtheyvote.eu">HowTheyVote.eu</a> (<a href="https://opendatacommons.org/licenses/odbl/1.0/">Open Database License</a>). <a href="/votes/#how">How this works</a>.</p>`,
  })));
}
const toCsv = a => a.map(r => r.map(x => /[",\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x).join(',')).join('\n') + '\n';
writeFileSync(join(ROOT, 'votes/data/mep-votes.csv'), toCsv(csv));

// sitemap
const paths = ['/votes/', ...list.map(cc => `/votes/${slug(countries.get(cc))}/`)];
let sm = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
sm = sm.replace(/  <url>\n    <loc>https:\/\/federalise\.eu\/votes\/[^<]*<\/loc>\n  <\/url>\n/g, '');
sm = sm.replace('</urlset>', paths.map(p => `  <url>\n    <loc>${SITE}${p}</loc>\n  </url>\n`).join('') + '</urlset>');
writeFileSync(join(ROOT, 'sitemap.xml'), sm);
console.log(`Wrote /votes/ and ${list.length} country pages for ${VOTES.length} votes, data to ${updated}.`);
