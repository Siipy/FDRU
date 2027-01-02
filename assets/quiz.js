/* "How federal are you?" (/quiz/). All wording and questions live in quiz/quiz.<lang>.json, so a translation is one
   new file (e.g. quiz/quiz.de.json, same keys; "id", "reverse" and "url" stay as in English). Falls back to English.
   Quiz answers show someone's political views, so nothing is stored on the device and neither the answers nor the
   score are ever sent anywhere, analytics included. The score leaves the browser only when the person shares it.
   Sharing: a picture drawn on the device (share-art.js, share-box.js) and a link to /quiz/<score>/, a small page made by
   tools/build-share.mjs that gives the link its own preview and sends the friend here with ?s=<score>.
   Events: "Quiz start", "Quiz question" (step reached), "Quiz complete" (how many were answered; not a goal), "Quiz share"
   (method: image / save / whatsapp / link, format), "Quiz sign-up click" (goal, via data-track), "Quiz retake", "Quiz friend visit". */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const track = (n, d, g) => { if (window.track) window.track(n, d, g); };
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? o[k] : "")).replace(/(\d) %/g, "$1\u00a0%"); // "35 %" stays on one line
  const MIN = 5;
  let D, U, Q, i = 0, ans = [], pct = 0, friend = null, early = false;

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
    $("#qBack").addEventListener("click", () => { if (i > 0) { i--; ask(); } });
    $("#qSkip").addEventListener("click", () => pick(null));
    $("#rRetake").addEventListener("click", () => { track("Quiz retake"); ans = []; i = 0; $("#qFriend").hidden = friend == null; ask(); });
    const u = new URL(location.href), f = u.searchParams.get("s");
    if (/^\d{1,3}$/.test(f || "") && +f <= 100) {
      friend = +f;
      const b = $("#qFriend"); b.hidden = false; b.textContent = fmt(U.friend, { pct: friend });
      track("Quiz friend visit");
    }
    // take the friend's score and the campaign tags out of the address bar, so that copying it doesn't pass them on
    const drop = [...u.searchParams.keys()].filter(k => /^(s$|utm_|fbclid$|gclid$|igshid$)/i.test(k));
    if (drop.length) { drop.forEach(k => u.searchParams.delete(k)); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
    if (early) start();
  }
  function start() {
    if (!Q) { early = true; return; } // tapped before the questions had loaded: begins as soon as they have
    ans = []; i = 0; track("Quiz start"); ask(); loadArt().catch(() => {});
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
      $("#rMeter").hidden = true; $("#rShareH").hidden = true; $("#rShare").hidden = true; $("#rFriend").hidden = true;
      $(".q-scale").hidden = true; $(".q-cta").hidden = true; $("#rAnsH").hidden = true; $("#rReview").hidden = true; $(".q-how").hidden = true;
      text("rWho", ""); $("#rRetake").textContent = U.retake;
      return;
    }
    for (const el of [$("#rMeter"), $("#rShareH"), $("#rShare"), $(".q-scale"), $(".q-cta"), $("#rAnsH"), $("#rReview"), $(".q-how")]) el.hidden = false;
    $("#qFriend").hidden = true; // the friend's score is on the scale from here on
    pct = Math.round(done.reduce((t, x) => t + points(x[0], x[1]), 0) / (4 * n) * 100);
    const b = band(pct);
    text("rLine", fmt(U.resultLine, { pct }));
    text("rBand", b.name); text("rBandText", b.text);
    text("rSkipped", n < Q.length ? fmt(U.resultSkipped, { n: Q.length - n, total: Q.length }) : "");
    const pal = friend == null ? "" : fmt(U.friendResult, { pct: friend });
    const meter = $("#rMeter"); meter.setAttribute("aria-label", U.scale + " " + pct + "%" + (pal && ". " + pal));
    const dot = $("#rDot"), palDot = $("#rPal"); dot.style.left = palDot.style.left = "0%"; palDot.hidden = !pal;
    requestAnimationFrame(() => requestAnimationFrame(() => { dot.style.left = pct + "%"; palDot.style.left = friend + "%"; }));
    text("rFriend", pal); $("#rFriend").hidden = !pal;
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
    track("Quiz complete", { answered: n });
    $("#rLine").focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    sharing();
  }

  // ── sharing the result ──
  const home = ($('link[rel="canonical"]') || {}).href || location.origin + location.pathname; // this language's quiz page
  let showScore = true, box = null, art = null;
  const shareUrl = () => home + (showScore ? pct + "/" : "");
  const shareText = () => (showScore ? fmt(U.shareText, { pct }) : U.title);
  // the share text cut up for the picture: the words before the score, the words after it, and the question
  function words() {
    if (!showScore) return { pct: null, ask: U.title };
    const [pre, rest] = U.shareText.split(/\{pct\}\s*%/), m = /^(.*?[.!])\s+(.+)$/.exec(rest.trim()) || [0, rest, ""];
    return { pct, pre: U.picPre || pre.trim(), post: U.picPre || m[1] === "." ? "" : m[1], ask: m[2] };
  }
  // The drawing code, the map and the fonts load while people answer, so the picture is ready at the end.
  const script = src => new Promise((ok, no) => { const e = document.createElement("script"); e.src = src; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
  function loadArt() {
    art = art || script("/assets/share-art.js").then(() => Promise.all([script("/assets/share-box.js"), window.ShareArt.ready([U.shareText, U.title, U.picPre])]));
    art.catch(() => { art = null; });
    return art;
  }
  async function sharing() {
    text("rShareH", U.shareH);
    try { await loadArt(); } catch (_) { $("#rShareH").hidden = $("#rShare").hidden = true; return; }
    if (box) return box.refresh(true);
    const opt = document.createElement("label"), tick = document.createElement("input"), name = document.createElement("span");
    opt.className = "sbox-opt"; tick.type = "checkbox"; tick.checked = showScore; name.textContent = U.showScore; opt.append(tick, name);
    tick.addEventListener("change", () => { showScore = tick.checked; box.refresh(); });
    box = window.ShareBox($("#rShare"), {
      draw: (canvas, o) => window.ShareArt.quiz(canvas, { ...o, ...words(), url: home.replace(/^https?:\/\/|\/$/g, "") }),
      link: shareUrl, text: shareText, alt: shareText, file: "how-federal-are-you", extra: opt,
      labels: { story: U.story, square: U.square, share: U.shareImage, save: U.save, copy: U.shareLink, copied: U.copied, saved: U.downloaded, hold: U.hold, tip: U.storyTip, privacy: U.sharePrivacy },
      onShare: (method, format) => track("Quiz share", { method, format })
    });
  }

  $("#qStart").addEventListener("click", start);
  init();
})();
