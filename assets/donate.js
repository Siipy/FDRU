/* Support running costs (/donate/). The bank details are NOT on this page or in this file: the visitor gives an email
   and the details are emailed to them by the donate-details edge function (supabase/functions/donate-details in the
   Siipy/emp repo; bank details live in the donate_settings table). Nothing is stored on the device.
   Events: "Donate bank details reveal" (the button, via data-track), "Donate details requested" (sent to the function),
   "Donate details emailed" (it worked), "Donate details blocked" / "Donate details failed" with a reason.
   To add a platform, add a button to the .donate-options list in donate/index.html (see the comment there). */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const btn = $("#bankReveal"), panel = $("#bankPanel"), form = $("#bankForm"), done = $("#bankDone");
  if (!btn || !panel || !form) return;
  const msg = $(".form-msg", form), send = $(".submit", form);
  const track = (n, d, conv) => { if (window.track) window.track(n, d, conv); };
  const say = (t, err) => { msg.textContent = t; msg.classList.toggle("err", !!err); };
  const FALLBACK = "We couldn't send it just now. Please try again later, or email hello@federalise.eu and we'll send the details by hand.";

  btn.addEventListener("click", () => {
    const open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open && !form.hidden) $("#b-email").focus();
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (send.disabled) return;
    const email = form.elements.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      $("#b-email").closest("label").classList.add("err"); say("That email address doesn't look right.", 1); $("#b-email").focus();
      return track("Donate details blocked", { reason: "email" });
    }
    $("#b-email").closest("label").classList.remove("err");
    const c = window.EMP_CONFIG;
    if (!c || !c.supabaseUrl) return say(FALLBACK, 1);
    send.disabled = true; say("Sending…");
    track("Donate details requested");
    try {
      const r = await fetch(c.supabaseUrl + "/functions/v1/donate-details", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: c.supabaseKey },
        body: JSON.stringify({ email, fe_hp: form.elements.fe_hp.value })
      });
      let j = {}; try { j = await r.json(); } catch (_) {}
      if (r.ok && j.ok) {
        track("Donate details emailed", {}, true);
        form.hidden = true; done.hidden = false;
        return;
      }
      send.disabled = false;
      track("Donate details failed", { reason: String(j.code || r.status).slice(0, 30) });
      say(j.code === "send-failed" || !j.error ? FALLBACK : j.error + (j.code === "cap" || j.code === "closed" ? " You can also email hello@federalise.eu and we'll send the details by hand." : ""), 1);
    } catch (_) {
      send.disabled = false;
      track("Donate details failed", { reason: "network" });
      say(FALLBACK, 1);
    }
  });
})();
