/* Contributor page (/contributor/). Volunteer helpers sign in with an emailed link (Supabase Auth),
   see open jobs, and send a translation or article draft to the REVIEW QUEUE. Nothing is published
   from here. Database side: supabase/contributions.sql in the Siipy/emp repo.
   Stores one thing on the device: the sign-in session (localStorage "feContributor"), removed on sign-out.
   Events: "Contributor link requested", "Contributor signed in", "Contributor not a helper", "Contributor awaiting approval",
   "Contributor approval link opened" (arrived from the approval email, utm_medium=approval),
   "Contribution form submitted", "Contribution sent" (conversion), "Contribution blocked" / "Contribution failed"
   with a reason, "Contribution job picked". English only, like the help page. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const cfg = window.EMP_CONFIG || {};
  const track = (n, d, conv) => { if (window.track) window.track(n, d, conv); };
  const BASE = (cfg.supabaseUrl || "").replace(/\/$/, ""), KEY = cfg.supabaseKey || "";
  const CAMPAIGN = cfg.campaign;
  const LIMITS = { title: 150, html: 40000, min: 50 };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LANGS = { en: "English", bg: "Bulgarian", hr: "Croatian", cs: "Czech", da: "Danish", nl: "Dutch", et: "Estonian", fi: "Finnish", fr: "French", de: "German", el: "Greek", hu: "Hungarian", is: "Icelandic", ga: "Irish", it: "Italian", lv: "Latvian", lt: "Lithuanian", mt: "Maltese", nb: "Norwegian", pl: "Polish", pt: "Portuguese", ro: "Romanian", sk: "Slovak", sl: "Slovenian", sr: "Serbian", sq: "Albanian", es: "Spanish", sv: "Swedish", uk: "Ukrainian" };
  const KIND = { translation: "Translation", article: "Article" };
  const STATUS = { pending: "Waiting for review", approved: "Approved", changes_requested: "Changes requested", rejected: "Not used" };

  const views = { signin: $("#cSignin"), notHelper: $("#cNotHelper"), awaiting: $("#cAwaiting"), app: $("#cApp") };
  const show = k => { for (const n in views) views[n].hidden = n !== k; };

  // ── Session (Supabase Auth over REST, no library) ───────────────────────────
  const store = {
    get() { try { return JSON.parse(localStorage.getItem("feContributor")); } catch (_) { return null; } },
    set(v) { try { localStorage.setItem("feContributor", JSON.stringify(v)); } catch (_) {} },
    del() { try { localStorage.removeItem("feContributor"); } catch (_) {} }
  };
  let session = store.get();
  const keyHeaders = () => ({ apikey: KEY, "Content-Type": "application/json" });
  async function refresh() {
    const r = await fetch(`${BASE}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: keyHeaders(), body: JSON.stringify({ refresh_token: session.refresh_token }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error("signed-out");
    session = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in - 60) * 1000, email: (j.user && j.user.email) || session.email };
    store.set(session);
  }
  async function rpc(fn, args) {
    if (!session) throw new Error("signed-out");
    if (Date.now() > session.expires_at) await refresh();
    const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: "POST", headers: { ...keyHeaders(), Authorization: "Bearer " + session.access_token }, body: JSON.stringify(args) });
    if (r.status === 401) throw new Error("signed-out");
    const t = await r.text();
    if (!r.ok) { let m = ""; try { m = JSON.parse(t).message || ""; } catch (_) {} throw new Error(m || "http-" + r.status); }
    return t ? JSON.parse(t) : null;
  }
  function signOut() {
    if (session) fetch(`${BASE}/auth/v1/logout`, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + session.access_token } }).catch(() => {});
    session = null; store.del(); show("signin");
  }
  document.addEventListener("click", e => { if (e.target.closest("[data-signout]")) { track("Contributor signed out"); signOut(); } });

  // The emailed link brings the user back here with the tokens after "#".
  async function takeLinkTokens() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.has("access_token") && !h.has("error_description")) return null;
    history.replaceState(null, "", location.pathname);
    if (h.has("error_description")) return h.get("error_description").replace(/\+/g, " ");
    session = { access_token: h.get("access_token"), refresh_token: h.get("refresh_token"), expires_at: Date.now() + (Number(h.get("expires_in") || 3600) - 60) * 1000, email: "" };
    try {
      const r = await fetch(`${BASE}/auth/v1/user`, { headers: { apikey: KEY, Authorization: "Bearer " + session.access_token } });
      const u = await r.json(); session.email = u.email || "";
    } catch (_) {}
    store.set(session);
    track("Contributor signed in");
    return null;
  }

  // ── Sign-in form ────────────────────────────────────────────────────────────
  const linkForm = $("#cLinkForm"), linkMsg = $(".form-msg", linkForm), linkBtn = $(".submit", linkForm);
  const sayLink = (t, err) => { linkMsg.textContent = t; linkMsg.classList.toggle("err", !!err); };
  let lastLink = 0;
  addEventListener("submit", async e => {
    if (e.target !== linkForm) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (linkBtn.disabled) return;
    const email = linkForm.elements.email.value.trim();
    const bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    $("#c-email").closest("label").classList.toggle("err", bad);
    const block = (why, text) => { sayLink(text, 1); track("Contributor link blocked", { reason: why }); };
    if (linkForm.elements.fe_hp.value) return block("honeypot", "Something went wrong. Please try again.");
    if (bad) return block("email", "That email address doesn't look right.");
    if (!BASE || !KEY) return block("not-open", "This page isn't open yet. Please try again soon.");
    if (Date.now() - lastLink < 60000) return block("too-soon", "A link was just sent. Please wait a minute before asking for another.");
    lastLink = Date.now(); linkBtn.disabled = true; sayLink("Sending…");
    try {
      const r = await fetch(`${BASE}/auth/v1/otp?redirect_to=${encodeURIComponent(location.origin + "/contributor/")}`, {
        method: "POST", headers: keyHeaders(), body: JSON.stringify({ email, create_user: true })
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        const e = new Error(j.error_code || j.msg || "http-" + r.status); e.status = r.status; e.code = j.error_code || ""; throw e;
      }
    } catch (err) {
      linkBtn.disabled = false; lastLink = 0;
      // Tell the person what actually went wrong, and record the reason so it shows in analytics.
      const rate = err.status === 429 || /rate_limit/.test(err.code || "");
      const off = err.status === 422 || /signup|disabled/.test(err.code || "");
      sayLink(rate ? "Too many sign-in emails have been sent in a short time. Please try again in about an hour."
        : off ? "Email sign-in isn't switched on yet. Please try again soon."
        : "We couldn't send the link. Please try again in a minute.", 1);
      track("Contributor link failed", { error: String((err && (err.code || err.status || err.message)) || err).slice(0, 40) });
      return;
    }
    track("Contributor link requested");
    linkForm.hidden = true; $("#cSent").hidden = false;
  }, true);

  // ── Editor ──────────────────────────────────────────────────────────────────
  const ed = $("#c-body");
  try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (_) {}
  const ALLOWED = new Set(["P", "H2", "H3", "STRONG", "EM", "UL", "OL", "LI", "A", "BR", "BLOCKQUOTE"]);
  const RENAME = { B: "STRONG", I: "EM", H1: "H2", H4: "H3", H5: "H3", H6: "H3", DIV: "P" };
  const safeHref = u => { try { const x = new URL(u, "https://federalise.eu"); return /^(https?:|mailto:)$/.test(x.protocol) ? x.href : ""; } catch (_) { return ""; } };
  // Keeps only the formatting the editor offers. Anything else is unwrapped to its text.
  function clean(html) {
    const doc = new DOMParser().parseFromString("<body>" + html + "</body>", "text/html");
    const walk = (node, out) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) { out.appendChild(document.createTextNode(n.nodeValue)); continue; }
        if (n.nodeType !== 1) continue;
        let tag = RENAME[n.tagName] || n.tagName;
        if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "TEMPLATE", "NOSCRIPT"].includes(n.tagName)) continue;
        if (!ALLOWED.has(tag)) { walk(n, out); continue; }
        // a paragraph (or former div) that contains other blocks is just a wrapper
        if (tag === "P" && n.querySelector("ul,ol,h1,h2,h3,h4,h5,h6,p,div,blockquote")) { walk(n, out); continue; }
        const el = document.createElement(tag);
        if (tag === "A") { const h = safeHref(n.getAttribute("href") || ""); if (!h) { walk(n, out); continue; } el.href = h; el.rel = "noopener nofollow"; }
        walk(n, el);
        out.appendChild(el);
      }
    };
    const box = document.createElement("div"); walk(doc.body, box);
    // loose text at the top level becomes paragraphs
    const wrap = document.createElement("div"); let p = null;
    for (const n of [...box.childNodes]) {
      const block = n.nodeType === 1 && /^(P|H2|H3|UL|OL|BLOCKQUOTE)$/.test(n.tagName);
      if (block) { p = null; wrap.appendChild(n); }
      else { if (!p) { p = document.createElement("p"); wrap.appendChild(p); } p.appendChild(n); }
    }
    wrap.querySelectorAll("p").forEach(x => { if (!x.textContent.trim() && !x.querySelector("br")) x.remove(); });
    return wrap.innerHTML.trim();
  }
  const plainLen = html => { const d = document.createElement("div"); d.innerHTML = html; return d.textContent.replace(/\s+/g, " ").trim().length; };
  function updateCount() {
    const n = plainLen(ed.innerHTML);
    $("#cCount").textContent = `${n.toLocaleString("en-GB")} characters` + (n < LIMITS.min ? ` · at least ${LIMITS.min} needed` : "");
  }
  ed.addEventListener("input", updateCount);
  // Paste keeps only simple formatting, never styles or scripts from the page it came from.
  ed.addEventListener("paste", e => {
    e.preventDefault();
    const html = e.clipboardData.getData("text/html"), text = e.clipboardData.getData("text/plain");
    const out = html ? clean(html) : esc(text).split(/\n{2,}/).map(t => "<p>" + t.replace(/\n/g, "<br>") + "</p>").join("");
    document.execCommand("insertHTML", false, out);
  });
  const toolbar = $(".toolbar"), linkBar = $("#cLinkBar");
  let savedRange = null;
  function addLink() {
    const href = safeHref($("#c-linkurl").value.trim());
    if (!href) { say("That link doesn't look right. Use an address starting with https://", 1); return; }
    say(""); linkBar.hidden = true; ed.focus();
    const sel = getSelection(); sel.removeAllRanges(); if (savedRange) sel.addRange(savedRange);
    if (sel.isCollapsed) document.execCommand("insertHTML", false, `<a href="${esc(href)}">${esc(href)}</a>`);
    else document.execCommand("createLink", false, href);
    updateCount();
  }
  $("#c-linkok").addEventListener("click", addLink);
  $("#c-linkcancel").addEventListener("click", () => { linkBar.hidden = true; ed.focus(); });
  $("#c-linkurl").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); addLink(); } });
  const activeBlock = () => { const s = getSelection(); let n = s.anchorNode; while (n && n !== ed) { if (n.nodeType === 1 && /^(H2|H3)$/.test(n.tagName)) return n.tagName; n = n.parentNode; } return ""; };
  toolbar.addEventListener("mousedown", e => { if (e.target.closest("button")) e.preventDefault(); });   // keep the selection in the editor
  toolbar.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    ed.focus();
    const c = b.dataset.cmd;
    if (c === "h2" || c === "h3") document.execCommand("formatBlock", false, activeBlock() === c.toUpperCase() ? "p" : c);
    else if (c === "bold") document.execCommand("bold");
    else if (c === "italic") document.execCommand("italic");
    else if (c === "ul") document.execCommand("insertUnorderedList");
    else if (c === "ol") document.execCommand("insertOrderedList");
    else if (c === "clear") { document.execCommand("removeFormat"); document.execCommand("formatBlock", false, "p"); }
    else if (c === "link") {
      const sel = getSelection();
      savedRange = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
      linkBar.hidden = false; $("#c-linkurl").value = ""; $("#c-linkurl").focus(); return;
    }
    updateCount();
  });

  // ── Form ────────────────────────────────────────────────────────────────────
  const form = $("#cForm"), msg = $(".form-msg", form), btn = $(".submit", form), done = $("#cDone");
  const say = (t, err) => { msg.textContent = t; msg.classList.toggle("err", !!err); };
  $("#c-lang").innerHTML = `<option value="">Choose a language</option>` + Object.entries(LANGS).map(([c, n]) => `<option value="${c}">${n}</option>`).join("");
  let taskId = null;
  const kindVal = () => form.elements.kind.value;
  function syncKind() { $("#cLangRow").hidden = kindVal() !== "translation"; }
  form.addEventListener("change", e => { if (e.target.name === "kind") { clearTask(); syncKind(); } });
  function clearTask() { taskId = null; $("#cPicked").hidden = true; }
  function pickTask(t) {
    taskId = t.id;
    form.elements.kind.value = t.kind; syncKind();
    if (t.language) $("#c-lang").value = t.language;
    if (!form.elements.title.value) form.elements.title.value = t.title;
    $("#cPicked").hidden = false;
    $("#cPicked").innerHTML = `Working on: <strong>${esc(t.title)}</strong> · <button type="button" class="linkbtn" id="cUnpick">Not this one</button>`;
    track("Contribution job picked", { kind: t.kind });
    $("#send").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("#cPicked").addEventListener("click", e => { if (e.target.id === "cUnpick") clearTask(); });

  addEventListener("submit", async e => {
    if (e.target !== form) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (btn.disabled) return;
    const title = form.elements.title.value.trim(), lang = $("#c-lang").value, kind = kindVal();
    const html = clean(ed.innerHTML), n = plainLen(html);
    const consent = form.elements.consent;
    const block = (why, text, focus) => { say(text, 1); if (focus) focus.focus(); track("Contribution blocked", { reason: why }); };
    $("#c-title").closest("label").classList.toggle("err", !title);
    consent.closest("label").classList.toggle("err", !consent.checked);
    if (form.elements.fe_hp.value) return block("honeypot", "Something went wrong. Please try again.");
    if (!title) return block("title", "Please add a title.", $("#c-title"));
    if (title.length > LIMITS.title) return block("title-long", `Please keep the title under ${LIMITS.title} characters.`, $("#c-title"));
    if (kind === "translation" && !lang) return block("language", "Please choose the language you translated into.", $("#c-lang"));
    if (n < LIMITS.min) return block("short", `Please write a little more (at least ${LIMITS.min} characters).`, ed);
    if (html.length > LIMITS.html) return block("long", "That's too long for one draft. Please split it into two.", ed);
    if (!consent.checked) return block("consent", "Please tick the box so we can store and review your draft.", consent);
    const consentText = $(".consent-text", form).textContent.replace(/\s+/g, " ").trim();
    btn.disabled = true; say("Sending…");
    track("Contribution form submitted", { kind });
    try {
      await rpc("submit_contribution", { p_campaign: CAMPAIGN, p_task: taskId, p_kind: kind, p_language: kind === "translation" ? lang : null, p_title: title, p_body_html: html, p_consent_text: consentText });
    } catch (err) {
      btn.disabled = false;
      if (err.message === "signed-out") { show("signin"); return; }
      const m = err.message || "";
      const text = /too many waiting/.test(m) ? "You already have five drafts waiting for review. Please wait until we've looked at some."
        : /too many today/.test(m) ? "That's a lot for one day. Please try again tomorrow."
        : /not allowed/.test(m) ? "That text has something we can't accept. Please remove any code and try again."
        : "Something went wrong. Please try again.";
      say(text, 1);
      track("Contribution failed", { error: m.slice(0, 40) });
      return;
    }
    track("Contribution sent", { kind, language: lang || "", length: n }, true);
    form.hidden = true; done.hidden = false; done.scrollIntoView({ block: "center" });
    loadLists();
  }, true);
  $("#cAgain").addEventListener("click", () => {
    form.reset(); ed.innerHTML = ""; clearTask(); syncKind(); updateCount(); say("");
    btn.disabled = false; done.hidden = true; form.hidden = false; ed.focus();
  });

  // ── Lists ───────────────────────────────────────────────────────────────────
  let tasks = [];
  async function loadLists() {
    const [t, mine] = await Promise.all([rpc("contributor_tasks", { p_campaign: CAMPAIGN }), rpc("my_contributions", { p_campaign: CAMPAIGN })]);
    tasks = t || [];
    $("#cTasks").innerHTML = tasks.length ? tasks.map((x, i) => `<article class="task">
        <div><p class="tag">${esc(KIND[x.kind] || x.kind)}${x.language ? " into " + esc(LANGS[x.language] || x.language) : ""}</p>
        <h3>${esc(x.title)}</h3>${x.brief ? `<p>${esc(x.brief)}</p>` : ""}
        ${x.source_url ? `<p><a href="${esc(safeHref(x.source_url))}" target="_blank" rel="noopener">Source text ↗</a></p>` : ""}</div>
        <button type="button" class="pick" data-task="${i}">I'll do this</button></article>`).join("")
      : `<p class="muted">There are no open jobs right now. You're welcome to send an article on a topic of your own below.</p>`;
    $("#cMine").innerHTML = (mine || []).length ? mine.map(x => `<article class="mine-row">
        <div><h3>${esc(x.title)}</h3><p class="tag">${esc(KIND[x.kind] || x.kind)} · ${new Date(x.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
        ${x.feedback ? `<p class="fb">${esc(x.feedback)}</p>` : ""}</div>
        <span class="status s-${esc(x.status)}">${esc(STATUS[x.status] || x.status)}</span></article>`).join("")
      : `<p class="muted">Nothing sent yet.</p>`;
  }
  $("#cTasks").addEventListener("click", e => { const b = e.target.closest("[data-task]"); if (b) pickTask(tasks[+b.dataset.task]); });

  // ── Start ───────────────────────────────────────────────────────────────────
  (async () => {
    if (/(^|[?&])utm_medium=approval(&|$)/.test(location.search)) track("Contributor approval link opened");
    const problem = await takeLinkTokens();
    if (problem) { show("signin"); sayLink("That sign-in link didn't work or has expired. Please ask for a new one.", 1); track("Contributor link failed", { error: "expired" }); return; }
    if (!session) { show("signin"); return; }
    try {
      const me = await rpc("contributor_me", { p_campaign: CAMPAIGN });
      if (!me || !me.helper) { show("notHelper"); track("Contributor not a helper"); return; }
      // On the helper list but not approved yet: only approved helpers can see jobs or send drafts.
      if (me.approved === false) { show("awaiting"); track("Contributor awaiting approval"); return; }
      $("#cWho").textContent = `Signed in as ${me.name}`;
      syncKind(); updateCount(); show("app");
      await loadLists();
    } catch (err) {
      if (err.message === "signed-out") { store.del(); session = null; show("signin"); return; }
      show("app"); $("#cTasks").innerHTML = `<p class="muted">We couldn't load this page's data. This feature may not be switched on yet.</p>`;
    }
  })();
})();
