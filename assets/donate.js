/* Support running costs (/donate/). Bank details stay hidden until the visitor clicks, and nothing is stored.
   Events: "Donate bank details reveal" (the reveal button, via data-track), "Donate copy" with field = name | iban | bic.
   To add a platform, add a button to the .donate-options list in donate/index.html (see the comment there). */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const btn = $("#bankReveal"), panel = $("#bankPanel");
  if (!btn || !panel) return;
  btn.addEventListener("click", () => {
    const open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  });
  panel.addEventListener("click", async e => {
    const b = e.target.closest(".copy");
    if (!b) return;
    const row = b.closest("dd"), text = $("[data-copy]", row).textContent.trim();
    const field = b.closest("div").querySelector("dt").textContent.trim().toLowerCase();
    try { await navigator.clipboard.writeText(text); }
    catch (_) { const r = document.createRange(); r.selectNodeContents($("[data-copy]", row)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    if (window.track) window.track("Donate copy", { field });
    const old = b.textContent; b.textContent = "Copied"; b.classList.add("done");
    setTimeout(() => { b.textContent = old; b.classList.remove("done"); }, 1800);
  });
})();
