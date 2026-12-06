/* "Join the team" form (/help/). Sends one row through join_helper() (see supabase/helpers.sql in
   the Siipy/emp repo). Stores nothing on the device. English only, like the question pages.
   Events: "Helper form submitted" (sent to the database), "Helper sign-up" (it worked, a conversion),
   "Helper sign-up blocked" / "Helper sign-up failed" with a reason. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const form = $("#helpForm"), done = $("#helpDone");
  const msg = $(".form-msg", form), btn = $(".submit", form);
  const track = (n, d, conv) => { if (window.track) window.track(n, d, conv); };
  const say = (t, err) => { msg.textContent = t; msg.classList.toggle("err", !!err); };

  // Country names come from the browser, so there is no list to keep. EU members first.
  const EU = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" ");
  const MORE = "AL AD AM AZ BY BA GE IS XK LI MD MC ME MK NO RU SM RS CH TR UA GB VA".split(" ");
  let dn = null; try { dn = new Intl.DisplayNames(["en-GB"], { type: "region" }); } catch (_) {}
  const nm = c => c === "XK" ? "Kosovo" : (dn && dn.of(c)) || c;
  const byName = (a, b) => nm(a).localeCompare(nm(b), "en-GB");
  const opts = l => l.slice().sort(byName).map(c => `<option value="${c}">${nm(c)}</option>`).join("");
  $("#h-country").insertAdjacentHTML("beforeend", `<optgroup label="European Union">${opts(EU)}</optgroup><optgroup label="Elsewhere in Europe">${opts(MORE)}</optgroup><option value="ZZ">Somewhere else</option>`);

  // Handled in a window capture listener so it runs before analytics.js's generic "Form submitted".
  addEventListener("submit", async e => {
    if (e.target !== form) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (btn.disabled) return;   // already sending
    const name = form.elements.name.value.trim(), email = form.elements.email.value.trim();
    const badName = !name, badEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const consent = form.elements.consent;
    $("#h-name").closest("label").classList.toggle("err", badName);
    $("#h-email").closest("label").classList.toggle("err", badEmail);
    consent.closest("label").classList.toggle("err", !consent.checked);
    const block = (why, text, focus) => { say(text, 1); if (focus) focus.focus(); track("Helper sign-up blocked", { reason: why }); };
    if (form.elements.fe_hp.value) return block("honeypot", "Something went wrong. Please try again.");   // bots fill hidden fields
    if (badName) return block("name", "Please tell us your name or a handle.", $("#h-name"));
    if (badEmail) return block("email", "That email address doesn't look right.", $("#h-email"));
    if (!consent.checked) return block("consent", "Please tick the box so we can store your details.", consent);
    if (!window.empDb || !window.empDb.ready) return block("not-open", "This form isn't open yet. Please try again soon.");

    const skills = [...form.querySelectorAll("input[name=skill]:checked")].map(i => i.value);
    const country = form.elements.country.value;
    const consentText = $(".consent-text", form).textContent.replace(/\s+/g, " ").trim();
    btn.disabled = true; say("Sending…");
    track("Helper form submitted", { skills: skills.length });
    try {
      await window.empDb.helper({ name, email, country: country === "ZZ" ? "" : country, skills, message: form.elements.message.value.trim(), consentText });
    } catch (err) {
      btn.disabled = false; say("Something went wrong. Please try again.", 1);
      track("Helper sign-up failed", { error: String(err && err.message || err).slice(0, 40) });
      return;
    }
    track("Helper sign-up", { campaign: "federalise-europe", skills: skills.join(",") || "none" }, true);
    form.hidden = true; done.hidden = false; done.scrollIntoView({ block: "center" });
  }, true);
})();
