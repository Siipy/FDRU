/* Contributor dashboard (/contributor/). Approved volunteer helpers sign in with an emailed link (Supabase Auth),
   see their contributions with status, our feedback and a conversation thread, save drafts, edit and resubmit
   when changes are requested, pick open jobs and send translation or article drafts to the REVIEW QUEUE.
   Nothing is published from here. Database side: supabase/contributions.sql in the Siipy/emp repo.
   Stores one thing on the device: the sign-in session (localStorage "feContributor"), removed on sign-out.
   Events: "Contributor link requested", "Contributor signed in", "Contributor not a helper", "Contributor awaiting approval",
   "Contributor approval link opened" (arrived from the approval email, utm_medium=approval),
   "Contribution form submitted", "Contribution sent" (conversion), "Contribution blocked" / "Contribution failed"
   with a reason, "Contribution job picked",
   "Contribution new started" (kind, from), "Contribution draft saved", "Contribution draft deleted",
   "Contribution opened" (status), "Contribution resubmitted", "Contribution reply sent",
   "Contributor notifications changed" (on). Never any names, titles or message text. English only, like the help page. */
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
  const STATUS = { draft: "Draft", pending: "Waiting for review", changes_requested: "Changes requested", approved: "Approved", published: "Published", rejected: "Not used" };

  const views = { signin: $("#cSignin"), notHelper: $("#cNotHelper"), awaiting: $("#cAwaiting"), app: $("#cApp") };
  const show = k => { for (const n in views) views[n].hidden = n !== k; $("#cIntro").hidden = k === "app"; $(".doc").classList.toggle("wide", k === "app"); };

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

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const fmtDay = d => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
  const fmtTime = d => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const sameDay = (a, b) => fmtDay(a) === fmtDay(b);
  const errText = m => /too many waiting/.test(m) ? "You already have five drafts waiting for review. Please wait until we've looked at some."
    : /too many drafts/.test(m) ? "You have twenty saved drafts. Please send or delete some first."
    : /too many today/.test(m) ? "That's a lot for one day. Please try again tomorrow."
    : /wait for reply/.test(m) ? "Please wait for an answer before sending more messages."
    : /locked/.test(m) ? "This one can't be edited any more. Reload the page to see where it stands."
    : /not allowed/.test(m) ? "That text has something we can't accept. Please remove any code and try again."
    : /not a helper/.test(m) ? "This email address isn't on our approved list (any more), so we can't take this. Please join the team again with this address, or email us."
    : /too short/.test(m) ? `Please write a little more (at least ${LIMITS.min} characters).`
    : /bad title/.test(m) ? "Please check the title (1 to 150 characters)."
    : /consent required/.test(m) ? "Please tick the box so we can store and review your draft."
    : "Something went wrong" + (m && m.length < 80 ? " (" + m + ")" : "") + ". Please try again.";
  const mailBadge = x => x.unread ? `<span class="newdot">New</span>` : "";

  // ── Views and routes: #c/<id> one contribution · #new or #edit/<id> editor · nothing = home ──
  const V = { home: $("#vHome"), detail: $("#vDetail"), edit: $("#vEdit") };
  const showV = k => { for (const n in V) V[n].hidden = n !== k; };
  let mine = [], tasks = [], filter = "all", current = null, editId = null, taskId = null, dirty = false, me = null;
  addEventListener("beforeunload", e => { if (dirty && !V.edit.hidden) { e.preventDefault(); e.returnValue = ""; } });
  function go(hash) {
    if (dirty && !V.edit.hidden && !confirm("You have changes that aren't saved. Leave without saving?")) return;
    dirty = false; const before = location.hash; location.hash = hash;
    if (location.hash === before) route();   // same address: no hashchange will fire
  }
  addEventListener("hashchange", () => { if (me) route(); });
  document.addEventListener("click", e => { if (e.target.closest("[data-back]")) { e.preventDefault(); go("#"); } });
  async function route() {
    const h = location.hash.slice(1);
    window.scrollTo(0, 0);
    try {
      if (h.startsWith("c/")) return await openDetail(h.slice(2));
      if (h.startsWith("edit/")) return await openEdit(h.slice(5));
      if (h === "new") return openNew({ kind: "article" }, "start");
    } catch (err) { if (err.message === "signed-out") { store.del(); session = null; me = null; show("signin"); return; } }
    showV("home"); await loadLists();
  }

  // ── Home: stats, my contributions, jobs ─────────────────────────────────────
  const FILTERS = { all: () => true, draft: x => x.status === "draft", pending: x => x.status === "pending", changes_requested: x => x.status === "changes_requested", approved: x => x.status === "approved", published: x => x.status === "published" };
  function renderMine() {
    document.querySelectorAll("#cChips .chip").forEach(b => b.classList.toggle("on", b.dataset.f === filter));
    const list = mine.filter(FILTERS[filter]);
    $("#cMine").innerHTML = list.length ? list.map(x => {
      const dates = x.status === "draft" ? `Saved ${fmtDay(x.updated_at)}`
        : `Sent ${fmtDay(x.submitted_at || x.created_at)}` + (sameDay(x.updated_at, x.submitted_at || x.created_at) ? "" : ` · Updated ${fmtDay(x.updated_at)}`);
      return `<a class="mine-row ${x.unread ? "unread" : ""}" href="#c/${esc(x.id)}" data-open="${esc(x.id)}">
        <div><h3>${esc(x.title)}${mailBadge(x)}</h3>
        <p class="tag">${esc(KIND[x.kind] || x.kind)}${x.language ? " into " + esc(LANGS[x.language] || x.language) : ""}</p>
        <p class="meta">${esc(dates)}${x.messages ? ` · ${x.messages} message${x.messages === 1 ? "" : "s"}` : ""}</p>
        ${x.status === "changes_requested" && x.feedback ? `<p class="fb">${esc(x.feedback.length > 140 ? x.feedback.slice(0, 140) + "…" : x.feedback)}</p>` : ""}</div>
        <span class="status s-${esc(x.status)}">${esc(STATUS[x.status] || x.status)}</span></a>`;
    }).join("") : `<p class="muted">${mine.length ? "Nothing in this group." : "Nothing here yet. Start something new below. You can save it as a draft and come back to it."}</p>`;
  }
  async function loadLists() {
    const [t, m] = await Promise.all([rpc("contributor_tasks", { p_campaign: CAMPAIGN }), rpc("my_contributions", { p_campaign: CAMPAIGN })]);
    tasks = t || []; mine = m || [];
    const sent = mine.filter(x => x.status !== "draft");
    $("#sSent").textContent = sent.length;
    $("#sApproved").textContent = mine.filter(x => x.status === "approved" || x.status === "published").length;
    $("#sPublished").textContent = mine.filter(x => x.status === "published").length;
    const news = mine.filter(x => x.unread).length;
    $("#cNotice").hidden = !news;
    $("#cNotice").textContent = news ? `You have news on ${news} contribution${news === 1 ? "" : "s"}. Look for the yellow “New” tag.` : "";
    renderMine();
    $("#cTasks").innerHTML = tasks.length ? tasks.map((x, i) => `<article class="task">
        <div><p class="tag">${esc(KIND[x.kind] || x.kind)}${x.language ? " into " + esc(LANGS[x.language] || x.language) : ""}</p>
        <h3>${esc(x.title)}</h3>${x.brief ? `<p>${esc(x.brief)}</p>` : ""}
        ${x.source_url ? `<p><a href="${esc(safeHref(x.source_url))}" target="_blank" rel="noopener">Source text ↗</a></p>` : ""}</div>
        <button type="button" class="pick" data-task="${i}">I'll do this</button></article>`).join("")
      : `<p class="muted">There are no open jobs right now. You're welcome to start an article or translation of your own above.</p>`;
  }
  $("#cChips").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) { filter = b.dataset.f; renderMine(); } });
  $("#cTasks").addEventListener("click", e => { const b = e.target.closest("[data-task]"); if (b) { const t = tasks[+b.dataset.task]; track("Contribution job picked", { kind: t.kind }); openNew(t, "job"); } });
  document.querySelector(".startgrid").addEventListener("click", e => { const b = e.target.closest("[data-new]"); if (b) openNew({ kind: b.dataset.new }, "start"); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && me && !V.home.hidden) loadLists().catch(() => {}); });
  $("#cNotify").addEventListener("change", async e => {
    const on = e.target.checked, m = $("#cNotifyMsg");
    try { await rpc("set_my_notifications", { p_campaign: CAMPAIGN, p_on: on }); m.classList.remove("err"); m.textContent = on ? "We'll email you when there's news." : "No more emails. You'll still see everything here."; track("Contributor notifications changed", { on }); }
    catch (_) { e.target.checked = !on; m.classList.add("err"); m.textContent = "That didn't save. Please try again."; }
  });

  // ── One contribution ────────────────────────────────────────────────────────
  async function openDetail(id) {
    const c = current = await rpc("get_my_contribution", { p_campaign: CAMPAIGN, p_id: id });
    track("Contribution opened", { status: c.status });
    showV("detail");
    $("#dTag").textContent = `${KIND[c.kind] || c.kind}${c.language ? " into " + (LANGS[c.language] || c.language) : ""}`;
    $("#dTitle").textContent = c.title;
    $("#dStatus").className = "status s-" + c.status; $("#dStatus").textContent = STATUS[c.status] || c.status;
    $("#dDates").textContent = c.status === "draft" ? `Saved ${fmtDay(c.updated_at)}` : `Sent ${fmtDay(c.submitted_at || c.created_at)}` + (c.status_changed_at ? ` · Status changed ${fmtDay(c.status_changed_at)}` : "");
    $("#dFeedback").hidden = !c.feedback; $("#dFeedbackText").textContent = c.feedback || "";
    const live = safeHref(c.published_url || "");
    $("#dLive").hidden = !(c.status === "published" && live);
    if (live) $("#dLiveLink").href = live;
    $("#dBody").innerHTML = clean(c.body_html);
    const act = $("#dActions");
    act.innerHTML = c.status === "changes_requested" ? `<button class="pick" type="button" data-edit>Edit and send again</button>`
      : c.status === "draft" ? `<button class="pick" type="button" data-edit>Edit draft</button> <button class="ghost" type="button" data-del>Delete draft</button>`
      : c.status === "pending" ? `<p class="muted">We're reading it. You can't edit it while it's waiting, but you can write to us below.</p>` : "";
    const talk = c.status !== "draft";
    $("#cReplyForm").hidden = !talk; $("#dNoThread").hidden = talk; $("#dThreadHead").hidden = !talk; $("#dThread").hidden = !talk;
    renderThread(c.messages || []);
    $("#c-reply").value = ""; $("#cReplyCount").textContent = ""; $("#cReplyMsg").textContent = "";
  }
  function renderThread(msgs) {
    $("#dThread").innerHTML = msgs.length ? msgs.map(m => `<div class="msg ${m.sender === "admin" ? "them" : "me"}"><small>${m.sender === "admin" ? "Dylan" : "You"} · ${esc(fmtTime(m.created_at))}</small>${esc(m.body)}</div>`).join("")
      : `<p class="muted">No messages yet. Ask a question or say hello.</p>`;
  }
  $("#c-reply").addEventListener("input", e => { const n = e.target.value.length; $("#cReplyCount").textContent = n > 1700 ? `${n} / 2000` : ""; });
  $("#cReplyForm").addEventListener("submit", async e => {
    e.preventDefault();
    const body = $("#c-reply").value.trim(), m = $("#cReplyMsg"), btn = $(".pick", e.target);
    if (!body) { m.classList.add("err"); m.textContent = "Write a message first."; return; }
    btn.disabled = true; m.classList.remove("err"); m.textContent = "Sending…";
    try {
      const row = await rpc("contribution_reply", { p_campaign: CAMPAIGN, p_id: current.id, p_body: body });
      current.messages = [...(current.messages || []), row]; renderThread(current.messages);
      $("#c-reply").value = ""; m.textContent = "Sent. We'll answer here."; track("Contribution reply sent");
    } catch (err) {
      if (err.message === "signed-out") { show("signin"); return; }
      m.classList.add("err"); m.textContent = errText(err.message || "");
    } finally { btn.disabled = false; }
  });
  $("#dActions").addEventListener("click", async e => {
    if (e.target.closest("[data-edit]")) go("#edit/" + current.id);
    if (e.target.closest("[data-del]")) {
      if (!confirm("Delete this draft? This can't be undone.")) return;
      try { await rpc("delete_my_draft", { p_campaign: CAMPAIGN, p_id: current.id }); track("Contribution draft deleted"); go("#"); }
      catch (_) { $("#dActions").insertAdjacentHTML("beforeend", `<p class="form-msg err">That didn't work. Please try again.</p>`); }
    }
  });

  // ── Write or edit ───────────────────────────────────────────────────────────
  const form = $("#cForm"), msg = $(".form-msg", form), btn = $("#cSubmit"), saveBtn = $("#cSave"), done = $("#cDone");
  const say = (t, err) => { msg.textContent = t; msg.classList.toggle("err", !!err); };
  $("#c-lang").innerHTML = `<option value="">Choose a language</option>` + Object.entries(LANGS).map(([c, n]) => `<option value="${c}">${n}</option>`).join("");
  const kindVal = () => form.elements.kind.value;
  function syncKind() { $("#cLangRow").hidden = kindVal() !== "translation"; }
  form.addEventListener("change", e => { if (e.target.name === "kind") { clearTask(); syncKind(); } dirty = true; });
  form.addEventListener("input", () => { dirty = true; });
  ed.addEventListener("input", () => { dirty = true; });
  function clearTask() { taskId = null; $("#cPicked").hidden = true; }
  function resetForm() {
    form.reset(); ed.innerHTML = ""; clearTask(); syncKind(); updateCount(); say("");
    btn.disabled = saveBtn.disabled = false; done.hidden = true; form.hidden = false; dirty = false; editId = null;
  }
  function openNew(t, from) {
    resetForm(); showV("edit"); $("#eHead").textContent = t.id ? "Write for this job" : t.kind === "translation" ? "Translate something" : "Write an article";
    $("#cKindSet").hidden = !!t.id; form.elements.kind.value = t.kind; syncKind();
    saveBtn.hidden = false; $("#cSubmit span").textContent = "Send for review"; saveBtn.textContent = "Save draft";
    if (t.id) {
      taskId = t.id; if (t.language) $("#c-lang").value = t.language; form.elements.title.value = t.title;
      $("#cPicked").hidden = false; $("#cPicked").innerHTML = `Working on: <strong>${esc(t.title)}</strong>${t.brief ? `<br><span class="muted">${esc(t.brief)}</span>` : ""}`;
    }
    track("Contribution new started", { kind: t.kind, from });
    window.scrollTo(0, 0); dirty = false;
  }
  async function openEdit(id) {
    const c = current && current.id === id ? current : await rpc("get_my_contribution", { p_campaign: CAMPAIGN, p_id: id });
    if (!["draft", "changes_requested"].includes(c.status)) { location.hash = "c/" + id; return; }
    resetForm(); showV("edit"); editId = c.id; taskId = c.task_id || null;
    const resend = c.status === "changes_requested";
    $("#eHead").textContent = resend ? "Edit and send again" : "Edit your draft";
    $("#cKindSet").hidden = true; form.elements.kind.value = c.kind; syncKind();
    if (c.language) $("#c-lang").value = c.language;
    form.elements.title.value = c.title; ed.innerHTML = clean(c.body_html); updateCount();
    form.elements.consent.checked = resend;   // they ticked it when they first sent it
    $("#cSubmit span").textContent = resend ? "Send again for review" : "Send for review";
    saveBtn.textContent = resend ? "Save changes" : "Save draft";
    if (resend && c.feedback) { $("#cPicked").hidden = false; $("#cPicked").innerHTML = `<strong>Feedback from Dylan:</strong> ${esc(c.feedback)}`; }
    dirty = false;
  }
  // Both buttons share the checks that apply to a draft; sending adds the stricter ones.
  async function save(send) {
    if (btn.disabled) return;
    const title = form.elements.title.value.trim(), lang = $("#c-lang").value, kind = kindVal();
    const html = clean(ed.innerHTML), n = plainLen(html);
    const consent = form.elements.consent;
    const block = (why, text, focus) => { say(text, 1); if (focus) focus.focus(); track("Contribution blocked", { reason: why }); };
    $("#c-title").closest("label").classList.toggle("err", !title);
    consent.closest("label").classList.toggle("err", send && !consent.checked);
    if (form.elements.fe_hp.value) return block("honeypot", "Something went wrong. Please try again.");
    if (!title) return block("title", "Please add a title.", $("#c-title"));
    if (title.length > LIMITS.title) return block("title-long", `Please keep the title under ${LIMITS.title} characters.`, $("#c-title"));
    if (html.length > LIMITS.html) return block("long", "That's too long for one draft. Please split it into two.", ed);
    if (send) {
      if (kind === "translation" && !lang) return block("language", "Please choose the language you translated into.", $("#c-lang"));
      if (n < LIMITS.min) return block("short", `Please write a little more (at least ${LIMITS.min} characters).`, ed);
      if (!consent.checked) return block("consent", "Please tick the box so we can store and review your draft.", consent);
    }
    const consentText = consent.checked ? $(".consent-text", form).textContent.replace(/\s+/g, " ").trim() : "";
    const resend = send && current && editId && current.status === "changes_requested";
    btn.disabled = saveBtn.disabled = true; say(send ? "Sending…" : "Saving…");
    if (send) track("Contribution form submitted", { kind });
    try {
      const id = await rpc("save_contribution", { p_campaign: CAMPAIGN, p_id: editId, p_task: taskId, p_kind: kind, p_language: kind === "translation" ? lang || null : null, p_title: title, p_body_html: html || "<p></p>", p_consent_text: consentText, p_submit: send });
      if (!send) {
        const first = !editId; editId = id; dirty = false; btn.disabled = saveBtn.disabled = false;
        if (first && current) current = null;
        say(`${current && current.status === "changes_requested" ? "Changes saved" : "Draft saved"} at ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}. It's on your dashboard.`);
        track("Contribution draft saved", { kind }); return;
      }
      dirty = false; current = null;
      if (resend) track("Contribution resubmitted", { kind });
      else track("Contribution sent", { kind, language: lang || "", length: n }, true);
      $("#cDoneHead").textContent = resend ? "Sent again. Thank you." : "Thank you.";
      $("#cDoneText").textContent = resend ? "Your changes are with us. We'll read them and answer here on your dashboard." : "Your draft is in the review queue. We'll read it and answer here on your dashboard.";
      form.hidden = true; done.hidden = false; done.scrollIntoView({ block: "center" });
    } catch (err) {
      btn.disabled = saveBtn.disabled = false;
      if (err.message === "signed-out") { show("signin"); return; }
      say(errText(err.message || ""), 1);
      track("Contribution failed", { error: (err.message || "").slice(0, 40) });
    }
  }
  addEventListener("submit", e => { if (e.target !== form) return; e.preventDefault(); e.stopImmediatePropagation(); save(true); }, true);
  saveBtn.addEventListener("click", () => save(false));

  // ── Start ───────────────────────────────────────────────────────────────────
  (async () => {
    if (/(^|[?&])utm_medium=approval(&|$)/.test(location.search)) track("Contributor approval link opened");
    if (/(^|[?&])utm_medium=notification(&|$)/.test(location.search)) track("Contributor notification link opened");
    const problem = await takeLinkTokens();
    if (problem) { show("signin"); sayLink("That sign-in link didn't work or has expired. Please ask for a new one.", 1); track("Contributor link failed", { error: "expired" }); return; }
    if (!session) { show("signin"); return; }
    try {
      me = await rpc("contributor_me", { p_campaign: CAMPAIGN });
      if (!me || !me.helper) { me = null; show("notHelper"); track("Contributor not a helper"); return; }
      // On the helper list but not approved yet: only approved helpers can see jobs or send drafts.
      if (me.approved === false) { me = null; show("awaiting"); track("Contributor awaiting approval"); return; }
      const first = (me.name || "").trim().split(/\s+/)[0] || "friend";
      $("#cName").textContent = first;
      $("#cWho").textContent = `Signed in as ${session.email || me.name}`;
      $("#cNotify").checked = me.notify !== false;
      syncKind(); updateCount(); show("app");
      // An email link can point straight at one contribution (?c=<id>).
      const q = new URLSearchParams(location.search).get("c");
      if (q && /^[0-9a-f-]{36}$/i.test(q) && !location.hash) history.replaceState(null, "", location.pathname + "#c/" + q);
      await route();
    } catch (err) {
      if (err.message === "signed-out") { store.del(); session = null; me = null; show("signin"); return; }
      show("app"); showV("home"); $("#cMine").innerHTML = `<p class="muted">We couldn't load your dashboard. This feature may not be switched on yet.</p>`;
    }
  })();
})();
