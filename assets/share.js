/* Share kit (/share/ in English, /fr/partager/ in French). All wording, pictures and captions live in share/kits.<lang>.json,
   so a new language is one JSON file plus a copy of the page under /<code>/ with <html lang>. A new kit is one more entry
   in the "kits" list. In a caption, {link} becomes the kit's page address with utm tags added.
   The tag comes from the "Your name or group" box. A partner can be sent /share/?utm_source=their-name to have it filled in.
   Events: "Share kit download" {kit, file, lang}, "Share kit copy" {kit, text, lang}, "Share kit link copy" {kit, lang} */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const lang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
  const root = $("#shareKits");
  if (!root) return;
  const el = (tag, attrs = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (k === "text") n.textContent = v; else n.setAttribute(k, v); }
    for (const c of [].concat(kids)) n.append(c);
    return n;
  };
  const load = async code => { const r = await fetch("/share/kits." + code + ".json"); if (!r.ok) throw 0; return r.json(); };
  const slug = s => String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

  (async () => {
    let D;
    try { D = await load(lang).catch(() => load("en")); }
    catch (_) { const e = $("#shareErr"); e.hidden = false; e.textContent = lang === "fr" ? "Le kit n'a pas pu se charger. Veuillez actualiser la page." : "The kit couldn't load. Please refresh the page."; return; }
    const U = D.ui;
    $("#shTitle").textContent = U.title;
    $("#shLead").textContent = U.lead;
    $("#shSrcH").textContent = U.sourceH;
    $("#shSrcP").textContent = U.sourceP;
    $("#shSrcL").firstChild.textContent = U.sourceLabel;
    $("#shLicH").textContent = U.licenceH;
    $("#shLicT").textContent = U.licence;
    const input = $("#shSrc");
    input.placeholder = U.sourcePh;
    input.value = slug(new URLSearchParams(location.search).get("utm_source"));

    const fills = [];            // functions to re-run when the tag changes
    const tagged = (path, campaign) => {
      const q = new URLSearchParams({ utm_source: slug(input.value) || U.sourceDefault, utm_medium: "referral", utm_campaign: campaign || "kit" });
      return "https://federalise.eu" + path + "?" + q;
    };
    const copy = async (text, btn, ev) => {
      const old = btn.textContent;
      try {
        if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
        else { const t = el("textarea", { "aria-hidden": "true" }); t.value = text; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select(); if (!document.execCommand("copy")) throw 0; t.remove(); }
        btn.textContent = U.copied;
      } catch (_) { btn.textContent = U.copyFail; }
      setTimeout(() => { btn.textContent = old; }, 2200);
    };

    const secs = [];
    for (const k of D.kits) {
      const sec = el("section", { class: "sh-kit", id: "kit-" + k.id });
      sec.append(el("h2", { text: k.title }), el("p", { text: k.intro }));

      // the link
      const linkBox = el("div", { class: "sh-box" });
      const linkOut = el("code", { class: "sh-link" });
      const linkBtn = el("button", { type: "button", class: "q-btn", "data-track": "Share kit link copy", "data-track-kit": k.id, "data-track-lang": lang, text: U.copy });
      linkBox.append(el("b", { class: "lbl", text: U.linkH }), linkOut, linkBtn);
      linkBtn.addEventListener("click", () => copy(tagged(k.path, k.campaign), linkBtn));
      fills.push(() => { linkOut.textContent = tagged(k.path, k.campaign); });
      sec.append(linkBox);

      // pictures
      sec.append(el("h3", { text: U.imagesH }));
      const grid = el("div", { class: "sh-imgs" });
      for (const im of k.images) {
        const fig = el("figure", { class: "sh-img" });
        const pic = el("img", { src: im.file, alt: im.alt, width: im.w, height: im.h, loading: "lazy" });
        const dl = el("a", { class: "q-btn", href: im.file, download: im.file.split("/").pop(), "data-track": "Share kit download", "data-track-kit": k.id, "data-track-file": im.file.split("/").pop(), "data-track-lang": lang, text: U.download });
        fig.append(pic, el("figcaption", {}, [el("b", { text: im.label }), el("span", { text: im.use })]), dl);
        grid.append(fig);
      }
      sec.append(grid);

      // captions
      sec.append(el("h3", { text: U.textsH }));
      for (const t of k.texts) {
        const box = el("div", { class: "sh-box" });
        const pre = el("pre", { class: "sh-text" });
        const btn = el("button", { type: "button", class: "q-btn", "data-track": "Share kit copy", "data-track-kit": k.id, "data-track-text": t.id, "data-track-lang": lang, text: U.copy });
        const body = () => t.body.replaceAll("{link}", tagged(k.path, k.campaign));
        btn.addEventListener("click", () => copy(body(), btn));
        fills.push(() => { pre.textContent = body(); });
        box.append(el("b", { class: "lbl", text: t.label }), pre, btn);
        sec.append(box);
      }
      root.append(sec);
      secs.push(sec);
    }
    if (D.kits.length > 1) {
      // several kits: show one at a time behind tabs; #kit-<id> in the address opens that kit
      const nav = el("div", { class: "sh-tabs", role: "tablist", "aria-label": U.tabsLabel || "Kits" });
      const btns = D.kits.map((k, i) => {
        const b = el("button", { type: "button", class: "sh-tab", role: "tab", id: "tab-" + k.id, "aria-controls": "kit-" + k.id, text: k.tab || k.title });
        b.addEventListener("click", () => show(i, true));
        nav.append(b); return b;
      });
      const show = (i, push) => {
        secs.forEach((s, j) => { s.hidden = j !== i; btns[j].setAttribute("aria-selected", j === i); btns[j].tabIndex = j === i ? 0 : -1; });
        if (push) history.replaceState(null, "", "#kit-" + D.kits[i].id);
      };
      nav.addEventListener("keydown", e => {
        const i = btns.indexOf(document.activeElement); if (i < 0 || !/Arrow(Left|Right)/.test(e.key)) return;
        const n = (i + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length; show(n, true); btns[n].focus();
      });
      root.before(nav);
      show(Math.max(0, D.kits.findIndex(k => "#kit-" + k.id === location.hash)), false);
    }
    const refresh = () => fills.forEach(f => f());
    input.addEventListener("input", refresh);
    refresh();
  })();
})();
