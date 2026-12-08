# Legitimate interests assessment: visitor statistics (draft)

**Status:** draft for the controller (D. Alcoy) to review, edit and sign. Research and drafting aid, not legal advice. Written 8 December 2026. Review at least once a year and whenever the analytics change.

**Verified against the repo:** `assets/analytics.js` stores nothing on the device and sends no IP address. **Not verified (the analytics SQL is not in this repo):** the daily-rotating hash key, the 25-month purge and who can read the tables. These are taken from the privacy policy; check them against the live database before signing.

Applies to: UK GDPR and EU GDPR Article 6(1)(f), for the first-party page-view statistics described in the privacy policy (`assets/analytics.js`, tables and functions in `analytics/`).

## 1. Purpose test: what is the interest?
- Learn which pages people read, which campaign links and posts bring visitors, which countries and languages to prioritise, and whether sign-up flows work.
- Improve the site and the campaign with a very small team and no budget for guesswork.
- The interest is legitimate in itself and is not unlawful or unethical. It is the controller's own and also benefits visitors (a site that works in their language).

## 2. Necessity test: is the processing needed?
- Page, referrer, campaign tag, country, device type, browser, language, time on page, scroll depth, and clicks on sign-up/share/links.
- No cookies or device storage; no IP address stored. A daily-rotating one-way hash tells visits apart within a day only.
- Less intrusive options considered: server-side counts only (cannot show sign-up funnel or language use); no analytics at all (cannot tell what works). The collected fields are the minimum for the purposes in section 1. Open item: confirm each field is actually used, and drop any that is not.
- Third-party analytics were rejected: data stays in our own Supabase database (London), with no advertising or profiling partner.

## 3. Balancing test: do the visitor's interests override?
| Factor | Assessment |
|---|---|
| Nature of data | Technical and behavioural, pseudonymous. Not special-category on its own. A page view of a politically themed page could hint at political interest, which is a risk factor. |
| Link to member list | Statistics are not joined to email addresses. Keep it that way (see actions). A click on "sign up" is counted, not tied to who signed up. |
| Reasonable expectations | Visitors expect basic visit counting on a website; the privacy policy explains it in plain words, and no cookie banner is needed because nothing is stored on the device. Expectation is weaker for scroll and click detail, so the policy lists them. |
| Impact | Low: no profiling, no decisions about individuals, no sharing or sale, 25-month retention. |
| Safeguards | Daily key deleted so no cross-day tracking; no IP address stored; country only; access limited to the controller (confirm); right to object offered. |
| Children / vulnerable people | Site is not aimed at children. Low additional risk. |

**Outcome (draft):** legitimate interests can be relied on, because the impact on visitors is low and the safeguards are strong. Re-check if any of the actions below is not true.

## 4. Conditions to keep true
1. Never join statistics rows to member records, emails or tokens.
2. Never store the raw IP address or a stable identifier that lasts longer than a day.
3. Keep the retention period at 25 months or shorter and run the purge.
4. Honour objections: if someone objects, we can only exclude them from statistics if we can find them, which the design deliberately prevents. Offer an opt-out (for example honouring Do Not Track / Global Privacy Control) if the controller wants a stronger position.
5. Keep the privacy policy wording in step with what `analytics.js` collects.

## 5. PECR / ePrivacy note
No information is stored on or read from the visitor's device, so the consent rule for cookies and similar technologies (PECR reg. 6; ePrivacy Art. 5(3)) is intended not to apply. Regulators differ on whether a daily hash computed from device characteristics counts as "access"; have this checked by a lawyer.

## 6. Sign-off
Controller: ____________  Date: ____________  Next review: ____________
