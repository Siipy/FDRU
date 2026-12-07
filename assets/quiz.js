/* "How federal are you?" (/quiz/). All wording and questions live in quiz/quiz.<lang>.json, so a translation is one
   new file (e.g. quiz/quiz.de.json, same keys; "id", "reverse" and "url" stay as in English). Falls back to English.
   Nothing is stored on the device and answers never leave the browser: only the score band is sent to analytics.
   Events: "Quiz start", "Quiz question" (step reached), "Quiz complete" (goal; score + band), "Quiz share"
   (method: image / whatsapp / link), "Quiz sign-up click" (goal, via data-track), "Quiz retake", "Quiz friend visit". */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const track = (n, d, g) => { if (window.track) window.track(n, d, g); };
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? o[k] : ""));
  const MIN = 5;
  let D, U, Q, i = 0, ans = [], pct = 0;

  const lang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
  const load = async code => { const r = await fetch("/quiz/quiz." + code + ".json"); if (!r.ok) throw 0; return r.json(); };
  const show = id => { for (const s of ["qIntro", "qAsk", "qResult"]) $("#" + s).hidden = s !== id; };
  const text = (id, t) => { $("#" + id).textContent = t; };

  async function init() {
    try { D = lang === "en" ? await load("en") : await load(lang).catch(() => load("en")); }
    catch (_) { const e = $("#qErr"); e.hidden = false; e.textContent = ({ fr: "Le quiz n'a pas pu se charger. Veuillez actualiser la page.", nl: "De quiz kon niet worden geladen. Vernieuw de pagina.", es: "No se ha podido cargar el test. Actualiza la página.", de: "Das Quiz konnte nicht geladen werden. Bitte lade die Seite neu.", it: "Impossibile caricare il quiz. Aggiorna la pagina." })[lang] || "The quiz couldn't load. Please refresh the page."; return; }
    U = D.ui; Q = D.questions;
    text("qIntroText", U.intro); text("qTime", U.time); text("qWhoH", U.whoH); text("qWhoT", U.whoText);
    $("#qStart span").textContent = U.start;
    $("#qBack").textContent = "← " + U.back; $("#qSkip").textContent = U.skip; text("qFactH", U.fact);
    $("#qStart").addEventListener("click", () => { ans = []; i = 0; track("Quiz start"); ask(); });
    $("#qBack").addEventListener("click", () => { if (i > 0) { i--; ask(); } });
    $("#qSkip").addEventListener("click", () => pick(null));
    $("#rRetake").addEventListener("click", () => { track("Quiz retake"); ans = []; i = 0; ask(); });
    const f = new URLSearchParams(location.search).get("s");
    if (/^\d{1,3}$/.test(f || "") && +f <= 100) {
      const b = $("#qFriend"); b.hidden = false; b.textContent = fmt(U.friend, { pct: +f });
      track("Quiz friend visit", { friend: band(+f).name });
    }
  }

  function ask() {
    show("qAsk");
    const q = Q[i];
    text("qCount", fmt(U.of, { n: i + 1, total: Q.length }));
    $("#qFill").style.width = (i / Q.length * 100) + "%";
    text("qText", q.text);
    const box = $("#qOpts"); box.textContent = "";
    for (let v = 5; v >= 1; v--) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "q-opt"; b.textContent = U["agree" + v];
      b.setAttribute("aria-pressed", String(ans[i] === v));
      b.addEventListener("click", () => pick(v));
      box.appendChild(b);
    }
    $("#qBack").hidden = i === 0;
    $("#qFact").open = false;
    text("qFactT", q.fact);
    const s = $("#qFactS"); s.textContent = U.source + ": ";
    const a = document.createElement("a"); a.href = q.source.url; a.rel = "noopener"; a.target = "_blank"; a.textContent = q.source.label; s.appendChild(a);
    track("Quiz question", { step: i + 1 });
    $("#qText").focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  function pick(v) {
    ans[i] = v;
    if (i < Q.length - 1) { i++; ask(); } else finish();
  }

  const points = (q, v) => (q.reverse ? 5 - v : v - 1);
  function band(p) { return U.bands.find(b => p <= b.max) || U.bands[U.bands.length - 1]; }

  function finish() {
    show("qResult");
    const done = Q.map((q, k) => [q, ans[k]]).filter(x => x[1] != null);
    const n = done.length;
    text("rKicker", U.resultKicker);
    if (n < MIN) {
      text("rLine", U.tooFew); text("rBand", ""); text("rBandText", ""); text("rSkipped", "");
      $("#rMeter").hidden = true; $("#rShareH").hidden = true; $(".q-share").hidden = true;
      $(".q-scale").hidden = true; $(".q-cta").hidden = true; $("#rAnsH").hidden = true; $("#rReview").hidden = true; $(".q-how").hidden = true;
      text("rWho", ""); $("#rRetake").textContent = U.retake;
      return;
    }
    for (const el of [$("#rMeter"), $("#rShareH"), $(".q-share"), $(".q-scale"), $(".q-cta"), $("#rAnsH"), $("#rReview"), $(".q-how")]) el.hidden = false;
    pct = Math.round(done.reduce((t, x) => t + points(x[0], x[1]), 0) / (4 * n) * 100);
    const b = band(pct);
    text("rLine", fmt(U.resultLine, { pct }));
    text("rBand", b.name); text("rBandText", b.text);
    text("rSkipped", n < Q.length ? fmt(U.resultSkipped, { n: Q.length - n, total: Q.length }) : "");
    const meter = $("#rMeter"); meter.setAttribute("aria-label", U.scale + " " + pct + "%");
    const dot = $("#rDot"); dot.style.left = "0%";
    requestAnimationFrame(() => requestAnimationFrame(() => { dot.style.left = pct + "%"; }));
    text("rShareH", U.shareH);
    $("#shImg").textContent = U.shareImage; $("#shLink").textContent = U.shareLink; $("#shWa").textContent = U.shareWhatsapp;
    $("#shWa").href = "https://wa.me/?text=" + encodeURIComponent(shareText() + " " + shareUrl());
    text("shMsg", "");
    text("rCtaH", U.ctaH); text("rCtaP", U.ctaP); $("#rCta span").textContent = U.ctaBtn;
    text("rAnsH", U.yourAnswers); text("rHowH", U.howScored); text("rHowT", U.howScoredText + " " + U.scale);
    text("rWho", U.whoText); $("#rRetake").textContent = U.retake;
    const ol = $("#rReview"); ol.textContent = "";
    Q.forEach((q, k) => {
      const li = document.createElement("li");
      li.appendChild(document.createTextNode(q.text));
      const you = document.createElement("span"); you.className = "you";
      you.textContent = U.youSaid + ": " + (ans[k] == null ? U.skipped : U["agree" + ans[k]]);
      li.appendChild(you);
      const d = document.createElement("details"), s = document.createElement("summary"), p = document.createElement("p");
      s.textContent = U.otherSide; p.textContent = q.other; d.append(s, p); li.appendChild(d);
      ol.appendChild(li);
    });
    track("Quiz complete", { score: pct, band: b.name, answered: n }, true);
    $("#rLine").focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  const shareUrl = () => location.origin + location.pathname + "?s=" + pct;
  const shareText = () => fmt(U.shareText, { pct });

  async function picture() {
    try { await Promise.all(["800 120px Unbounded", "600 40px 'Bricolage Grotesque'", "italic 400 60px 'Instrument Serif'"].map(f => document.fonts.load(f))); } catch (_) {}
    const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, "#003399"); grd.addColorStop(1, "#00174D");
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // the mark: twelve stars on a gold ring
    const cx = W / 2, cy = 330, R = 150;
    g.strokeStyle = "#FFCC00"; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    g.fillStyle = "#fff";
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.arc(cx + R * Math.cos(a), cy + R * Math.sin(a), 13, 0, 7); g.fill(); }
    const star = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rr = k % 2 ? r * .4 : r; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } g.closePath(); g.fill(); };
    star(cx, cy, 36, "#FFCC00");
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillStyle = "rgba(255,255,255,.75)"; g.font = "600 40px 'Bricolage Grotesque',sans-serif"; g.fillText(U.title, cx, 600);
    g.fillStyle = "#FFCC00"; g.font = "800 300px Unbounded,sans-serif"; g.fillText(pct + "%", cx, 880);
    g.fillStyle = "#fff"; g.font = "800 64px Unbounded,sans-serif"; g.fillText(band(pct).name, cx, 990);
    const bx = 140, bw = W - 280, by = 1100;
    g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.roundRect(bx, by, bw, 18, 9); g.fill();
    const bg = g.createLinearGradient(bx, 0, bx + bw, 0); bg.addColorStop(0, "#fff"); bg.addColorStop(1, "#FFCC00");
    g.fillStyle = bg; g.beginPath(); g.roundRect(bx, by, bw, 18, 9); g.fill();
    g.fillStyle = "#003399"; g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.arc(bx + bw * pct / 100, by + 9, 22, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,255,.8)"; g.font = "600 38px 'Bricolage Grotesque',sans-serif"; g.fillText(location.host + location.pathname.replace(/\/$/, ""), cx, 1250);
    return new Promise(res => c.toBlob(res, "image/png"));
  }

  document.addEventListener("click", async e => {
    const t = e.target.closest && e.target.closest("#shImg, #shLink, #shWa");
    if (!t) return;
    const say = m => text("shMsg", m);
    if (t.id === "shWa") return track("Quiz share", { method: "whatsapp" });
    if (t.id === "shLink") {
      track("Quiz share", { method: "link" });
      try { await navigator.clipboard.writeText(shareUrl()); say(U.copied); } catch (_) { say(shareUrl()); }
      return;
    }
    track("Quiz share", { method: "image" });
    const blob = await picture(); if (!blob) return;
    const file = new File([blob], "how-federal-are-you.png", { type: "image/png" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: shareText() + " " + shareUrl() }); return; }
    } catch (err) { if (err && err.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); say(U.downloaded);
  });

  init();
})();
