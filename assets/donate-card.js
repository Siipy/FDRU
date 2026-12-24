/* Give by card (/donate/). Sends the chosen amount to the donate-checkout edge function (supabase/functions/donate-checkout
   in the Siipy/emp repo), which creates a Stripe Checkout page and returns its address; the visitor is then sent there.
   No card details touch this site. Events: "Donate card click" (via data-track), "Donate card started", "Donate card failed",
   "Donate card thanks" (the visitor came back from a successful payment). */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const go = $("#cardGo"), msg = $("#cardMsg"), other = $("#c-amt");
  if (!go) return;
  const track = (n, d, conv) => { if (window.track) window.track(n, d, conv); };
  const say = (t, err) => { msg.textContent = t; msg.classList.toggle("err", !!err); };
  const SYM = { eur: "€", gbp: "£" };
  let amount = 10, cur = "eur";

  if (/[?&]thanks=1/.test(location.search)) {
    $("#cardPay").hidden = true; $("#cardThanks").hidden = false;
    track("Donate card thanks", {}, true);
  }

  $$(".amt").forEach(b => b.addEventListener("click", () => {
    amount = Number(b.dataset.amt); other.value = "";
    $$(".amt").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    say("");
  }));
  other.addEventListener("input", () => {
    $$(".amt").forEach(x => x.setAttribute("aria-pressed", "false"));
    amount = Number(other.value); say("");
  });
  $$(".cur-btn").forEach(b => b.addEventListener("click", () => {
    cur = b.dataset.cur;
    $$(".cur-btn").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    $$("[data-sym]").forEach(el => { el.textContent = SYM[cur]; });
  }));

  go.addEventListener("click", async () => {
    if (go.disabled) return;
    if (!(amount >= 2 && amount <= 500)) return say("Please choose an amount between 2 and 500.", 1);
    const c = window.EMP_CONFIG;
    if (!c || !c.supabaseUrl) return say("Card gifts aren't available just now. Please try again later.", 1);
    go.disabled = true; say("Taking you to Stripe…");
    track("Donate card started", { currency: cur });
    try {
      const r = await fetch(c.supabaseUrl + "/functions/v1/donate-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: c.supabaseKey },
        body: JSON.stringify({ amount, currency: cur })
      });
      let j = {}; try { j = await r.json(); } catch (_) {}
      if (r.ok && j.ok && /^https:\/\/checkout\.stripe\.com\//.test(j.url)) { location.href = j.url; return; }
      track("Donate card failed", { reason: String(j.code || r.status).slice(0, 30) });
      say(j.code === "bad-amount" || j.code === "closed" ? j.error : "We couldn't start the card payment just now. Please try again later.", 1);
    } catch (_) {
      track("Donate card failed", { reason: "network" });
      say("We couldn't start the card payment just now. Please try again later.", 1);
    }
    go.disabled = false;
  });
})();
