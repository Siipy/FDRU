/* The open letter (/petition/). Talks to the database through window.empDb.petition (supabase/petition.sql in the
   Siipy/emp repo). Stores nothing on the device. English only, like the question pages.
   Events: "Petition form started", "Petition sign blocked" / "Petition sign failed" with a reason,
   "Petition signed" (a conversion; props: updates yes/no, name shown yes/no, country shown yes/no, invited yes/no),
   "Share" and "Petition next step" (volunteer / donate / add star) come from data-track attributes in the page. */
(() => {
  const SLUG = "federal-europe";
  const $ = (s, c = document) => c.querySelector(s);
  const form = $("#ptForm"), done = $("#ptDone");
  if (!form) return;
  const msg = $(".form-msg", form), btn = $(".submit", form);
  const track = (n, d, conv) => { if (window.track) window.track(n, d, conv); };
  const say = (t, err) => { msg.textContent = t; msg.classList.toggle("err", !!err); };
  const CODE_RE = /^[a-z0-9]{8,16}$/;
  const invitedBy = (r => CODE_RE.test(r || "") ? r : "")(new URLSearchParams(location.search).get("r"));
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── Country list (names come from the browser; EU members first) ──
  const EU = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" ");
  const MORE = "AL AD AM AZ BY BA GE IS XK LI MD MC ME MK NO RU SM RS CH TR UA GB VA".split(" ");
  let dn = null; try { dn = new Intl.DisplayNames(["en-GB"], { type: "region" }); } catch (_) {}
  const nm = c => c === "XK" ? "Kosovo" : (dn && dn.of(c)) || c;
  const opts = l => l.slice().sort((a, b) => nm(a).localeCompare(nm(b), "en-GB")).map(c => `<option value="${c}">${nm(c)}</option>`).join("");
  $("#p-country").insertAdjacentHTML("beforeend", `<optgroup label="European Union">${opts(EU)}</optgroup><optgroup label="Elsewhere in Europe">${opts(MORE)}</optgroup><option value="ZZ">Somewhere else</option>`);

  // ── The live counter ──
  const box = $("#ptCount"), nEl = $("#ptN"), bar = $("#ptBar"), sub = $("#ptSub");
  const fmt = n => n.toLocaleString("en-GB");
  let shown = 0, goal = 0, nCountries = 0;
  function renderSub() {
    const bits = [];
    if (nCountries) bits.push(`from ${nCountries} ${nCountries === 1 ? "country" : "countries"} so far`);
    if (goal) bits.push(`next goal: ${fmt(goal)}`);
    sub.textContent = bits.join(" · ");
  }
  function setCount(n, g) {
    goal = g || goal;
    bar.style.width = goal ? Math.min(100, Math.round(n / goal * 100)) + "%" : "0";
    const from = shown, t0 = performance.now();
    shown = n;
    if (RM || from === n) { nEl.textContent = fmt(n); return; }
    (function tick(t) {
      const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
      nEl.textContent = fmt(Math.round(from + (n - from) * e));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }
  const db = () => window.empDb && window.empDb.ready && window.empDb.petition ? window.empDb.petition : null;
  let open = false;
  async function refresh() {
    const p = db(); if (!p) return;
    try {
      const s = await p.status(SLUG);
      if (!s) return;
      open = !!s.enabled;
      box.hidden = false;
      setCount(s.count || 0, s.goal);
      if (!open) { form.hidden = true; say(""); }
    } catch (_) { /* petition.sql not run yet: the page still reads fine */ }
    try { const c = await p.countries(SLUG); nCountries = Array.isArray(c) ? c.length : 0; } catch (_) {}
    renderSub();
  }
  const ago = s => s < 120 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " d ago";
  async function recent() {
    const p = db(); if (!p) return;
    try {
      const r = await p.recent(SLUG, 8);
      const ul = $("#ptList"); ul.textContent = "";
      (r || []).forEach(x => {
        const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("small");
        a.textContent = (x.name || "Someone") + (x.country ? ", " + nm(x.country) : "");   // textContent: never HTML
        b.textContent = ago(x.ago || 0);
        li.append(a, b); ul.append(li);
      });
      $("#ptRecent").hidden = !(r && r.length);
    } catch (_) {}
  }
  const start = () => { refresh(); recent(); };
  if (window.empDb) start(); else addEventListener("load", start);
  setInterval(() => { if (document.visibilityState === "visible" && open) { refresh(); recent(); } }, 30000);

  // ── Signing ──
  let started = false;
  form.addEventListener("input", () => { if (!started) { started = true; track("Petition form started"); } }, { once: false });

  const statementText = () => ($("#ptLetter").innerText || $("#ptLetter").textContent).replace(/\s+/g, " ").trim();
  const clean = el => el.textContent.replace(/\s+/g, " ").trim();
  const newCode = () => { const a = "abcdefghijkmnpqrstuvwxyz23456789", b = new Uint8Array(10); crypto.getRandomValues(b); return [...b].map(x => a[x % a.length]).join(""); };
  const MSG = {
    "bad-email": "That email address doesn't look right.",
    "bad-name": "Please use letters only for your name or initials (no numbers, links or symbols).",
    "rate": "That's a lot of signing from one place. Please try again in an hour.",
    "closed": "The letter isn't open for signing right now.",
    "consent": "Please tick the box so we can email you."
  };

  // Runs before analytics.js's generic "Form submitted" (same trick as the helper form).
  addEventListener("submit", async e => {
    if (e.target !== form) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (btn.disabled) return;
    const f = form.elements;
    const name = f.name.value.trim(), email = f.email.value.trim();
    const badEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const badName = name && (name.length > 40 || /[0-9<>@\/\\:;_=+*#&%$!?|{}()~^"`\[\]]/.test(name) || /(https?|www\.)/i.test(name));
    $("#p-email").closest("label").classList.toggle("err", badEmail);
    $("#p-name").closest("label").classList.toggle("err", !!badName);
    f.consent.closest("label").classList.toggle("err", !f.consent.checked);
    const block = (why, text, el) => { say(text, 1); if (el) el.focus(); track("Petition sign blocked", { reason: why }); };
    if (f.fe_hp.value) return block("honeypot", "Something went wrong. Please try again.");
    if (badName) return block("name", MSG["bad-name"], $("#p-name"));
    if (badEmail) return block("email", MSG["bad-email"], $("#p-email"));
    if (!f.consent.checked) return block("consent", "Please tick the first box to add your name to the letter.", f.consent);
    const p = db();
    if (!p || !open) return block("not-open", "Signing opens very soon. Nothing has been saved.");

    const join = f.join.checked, country = f.country.value === "ZZ" ? "" : f.country.value;
    const code = join ? newCode() : "";
    btn.disabled = true; say("Adding your name…");
    try {
      const r = await p.sign({
        petition: SLUG, name, showName: f.showName.checked && !!name, email, country,
        showCountry: f.showCountry.checked && !!country,
        statement: statementText() + " — " + clean($("#ptConsent")),
        join, consentText: clean($("#ptJoinConsent")), inviteCode: code, invitedBy, hp: f.fe_hp.value
      });
      if (r && r.ok === false) {
        btn.disabled = false; say(MSG[r.code] || "Something went wrong and you haven't signed. Please try again in a minute.", 1);
        return track("Petition sign failed", { reason: String(r.code || "unknown").slice(0, 30) });
      }
    } catch (err) {
      btn.disabled = false; say("Something went wrong and you haven't signed. Please try again in a minute.", 1);
      return track("Petition sign failed", { reason: String(err && err.message || err).slice(0, 40) });
    }
    track("Petition signed", { updates: join ? "yes" : "no", name: f.showName.checked && name ? "shown" : "hidden", country: country ? (f.showCountry.checked ? "shown" : "hidden") : "none", invited: invitedBy ? "yes" : "no" }, true);

    // thank-you and next steps
    const base = "https://federalise.eu/petition/";
    const url = join ? base + "?r=" + code : base;
    const text = "I just signed the open letter for a federal Europe. Add your name:";
    $("#ptDoneTitle").textContent = name ? `Thank you, ${name}. You've signed.` : "Thank you. You've signed.";
    $("#ptWa").href = "https://wa.me/?text=" + encodeURIComponent(text + " " + url);
    $("#ptStar").hidden = join;
    if (join) { const n = $("#ptInviteNote"); n.textContent = "Your link counts people who join our list through it. We never show you who."; n.hidden = false; }
    $("#ptShare").onclick = () => { if (navigator.share) navigator.share({ title: "Open letter for a federal Europe", text, url }).catch(() => {}); else $("#ptCopy").click(); };
    $("#ptCopy").onclick = e => {
      const b = e.currentTarget, label = b.dataset.label = b.dataset.label || b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { b.textContent = "Copied"; }, () => { b.textContent = "Copy failed"; }).finally(() => setTimeout(() => b.textContent = label, 1800));
    };
    form.reset(); form.hidden = true; done.hidden = false;
    done.scrollIntoView({ block: "start", behavior: RM ? "auto" : "smooth" }); done.focus({ preventScroll: true });
    setTimeout(refresh, 65000);   // the public count lags by a minute
  }, true);
})();
