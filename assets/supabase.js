/* Tiny client for the database functions. No library needed. */
window.empDb = (function () {
  const cfg = window.EMP_CONFIG || {};
  const ready = !!(cfg.supabaseUrl && cfg.supabaseKey && cfg.campaign);
  async function rpc(fn, args) {
    if (!ready) throw new Error("not-configured");
    const headers = { "Content-Type": "application/json", apikey: cfg.supabaseKey };
    // Legacy anon keys are JWTs and also go in Authorization; new sb_publishable_ keys don't.
    if (!cfg.supabaseKey.startsWith("sb_")) headers.Authorization = "Bearer " + cfg.supabaseKey;
    const r = await fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
      method: "POST", headers, body: JSON.stringify(args)
    });
    if (!r.ok) throw new Error("http-" + r.status);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }
  return {
    ready,
    // inviteCode: this member's own new code; invitedBy: the code of the link they arrived on;
    // country: the two-letter code the member confirmed on the form ("ZZ" = prefer not to say).
    // Each newer argument is dropped if the database doesn't know it yet (it answers 404 for an
    // unknown argument), so nobody is ever turned away: first without country (supabase/
    // member-country-choice.sql in Siipy/emp), then without invite links (referrals.sql).
    // kind: "member" (campaign emails; the database sends a confirmation link first) or "star" (map only, never emailed).
    // Resolves to "confirm" when a confirmation email was sent, otherwise "ok".
    // Needs supabase/star-signup.sql in Siipy/emp. Until it is run, "star" is refused (it must never become a member by accident)
    // and "member" falls back to the older calls, as before.
    join: async (email, firstName, consentText, inviteCode, invitedBy, country, kind) => {
      const base = { p_campaign: cfg.campaign, p_email: email, p_first_name: firstName, p_consent_text: consentText };
      const withInvite = (inviteCode || invitedBy) ? Object.assign({ p_invite_code: inviteCode || null, p_invited_by: invitedBy || null }, base) : base;
      const full = Object.assign({ p_membership: kind === "star" ? "star" : "member" }, country ? { p_country: country } : {}, withInvite);
      try { const r = await rpc("join_campaign", full); return r === "confirm" ? "confirm" : "ok"; }
      catch (e) { if (e.message !== "http-404" || kind === "star") throw e; }
      const tries = [];
      if (country) tries.push(Object.assign({ p_country: country }, withInvite));
      tries.push(withInvite);
      if (withInvite !== base) tries.push(base);
      for (let i = 0; i < tries.length; i++) {
        try { await rpc("join_campaign", tries[i]); return "ok"; }
        catch (e) { if (e.message !== "http-404" || i === tries.length - 1) throw e; }
      }
    },
    // True once supabase/star-signup.sql has been run (the two-choice sign-up works); false before.
    signupReady: () => rpc("star_signup_ready", {}).then(r => r === true, () => false),
    confirm: token => rpc("confirm_membership", { p_token: token }),
    stopEmails: token => rpc("stop_emails", { p_token: token }),
    removeStar: token => rpc("remove_star", { p_token: token }),
    requestRemoval: email => rpc("request_star_removal", { p_campaign: cfg.campaign, p_email: email }),
    // Two-letter country of the visitor's connection (only the country, never the IP address), or null.
    // Needs supabase/member-country-choice.sql in Siipy/emp; until it is run this answers 404 and
    // the sign-up form hides its country box.
    visitorCountry: () => rpc("visitor_country", {}),
    // The "Join the team" form (federalise.eu/help/). Needs supabase/helpers.sql in Siipy/emp.
    helper: h => rpc("join_helper", { p_campaign: cfg.campaign, p_name: h.name, p_email: h.email, p_country: h.country || null, p_skills: h.skills, p_message: h.message || null, p_consent_text: h.consentText }),
    invites: code => rpc("invite_count", { p_code: code }),
    // Needs supabase/leaderboard.sql in Siipy/emp. Until it is run these answer 404 and the page hides the board.
    summary: code => rpc("invite_summary", { p_code: code }),
    boardName: (code, name) => rpc("set_leaderboard_name", { p_code: code, p_name: name }),
    board: () => rpc("invite_leaderboard", { p_campaign: cfg.campaign, p_limit: 10 }),
    leave: token => rpc("leave_campaign", { p_token: token }), // now stops emails and keeps the star (star-signup.sql)
    count: () => rpc("campaign_star_count", { p_campaign: cfg.campaign }),
    map: () => rpc("campaign_star_map", { p_campaign: cfg.campaign }),
    // The open letter (federalise.eu/petition/). Needs supabase/petition.sql in Siipy/emp.
    petition: {
      status: slug => rpc("petition_status", { p_petition: slug }),
      recent: (slug, n) => rpc("petition_recent", { p_petition: slug, p_limit: n || 8 }),
      countries: slug => rpc("petition_countries", { p_petition: slug }),
      // Needs supabase/petition-removal.sql in Siipy/emp. The address is only used to email one removal link.
      requestRemoval: (slug, email) => rpc("request_signature_removal", { p_petition: slug, p_email: email }),
      removeSignature: token => rpc("remove_petition_signature", { p_token: token }),
      sign: a => rpc("sign_petition", {
        p_petition: a.petition, p_name: a.name || null, p_show_name: !!a.showName, p_email: a.email,
        p_country: a.country || null, p_show_country: !!a.showCountry, p_statement: a.statement,
        p_join: !!a.join, p_consent_text: a.join ? a.consentText : null,
        p_invite_code: a.join ? (a.inviteCode || null) : null, p_invited_by: a.join ? (a.invitedBy || null) : null,
        p_hp: a.hp || null
      })
    }
  };
})();
