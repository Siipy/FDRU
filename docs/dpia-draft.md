# Data protection impact assessment (draft) — Federalise Europe sign-up

**Status:** draft for the controller (D. Alcoy) to review, edit and sign. Not legal advice. Written 8 December 2026 for the two-choice sign-up. Review again whenever the processing changes, and at least once a year.

## 1. Why a DPIA
Joining records support for a political cause, which is special-category data (UK/EU GDPR Art. 9). It is processed at modest scale (a growing public list) and published in aggregate on a map. A DPIA is a sensible safeguard and may be required if the list grows large (ICO / EDPB guidance: sensitive data plus scale).

## 2. The processing
| | |
|---|---|
| Controller | D. Alcoy, UK private individual, privacy@federalise.eu |
| Purposes | (1) Count and show stars on a public map (map-only choice). (2) Email campaign updates about every two weeks (member choice). |
| Data | Email address; optional first name; country (from the visitor's connection, editable, or none); choice made; notice text and version; consent time; random unsubscribe/removal token; invite codes; for members a confirmation time and email-send status. |
| Data subjects | People anywhere, mostly EU and UK, who choose to sign up. Children are not targeted; no age check (see risk 7). |
| Lawful basis | Explicit consent: Art. 6(1)(a) and Art. 9(2)(a). Two separate choices; email is not bundled into the map-only option. |
| Processors | Supabase (database, London), Resend (transactional email, EU), Brevo (newsletters, EU). Data processing agreements in place; confirm and file them. |
| Recipients / sharing | None. Never shared or sold. The public map shows only rounded per-country totals, delayed by up to an hour. |
| Retention | Until the person removes their star. (Unconfirmed sign-ups are deleted after 30 days if confirmation is ever re-enabled.) Unsubscribing from email keeps only the star. List deleted if the campaign ends or no email was sent in two years. |
| Transfers | UK to EU and EU to UK covered by adequacy decisions; Resend/Brevo transfers by their DPAs and standard clauses. Brevo is a French company that says its hosting is in the EU but that some subprocessors are in the US and India; check Brevo's current subprocessor list and transfer mechanism in its DPA. |

## 3. Necessity and proportionality
- Email is collected for map-only stars so each star is one real person and so a person can later find and remove their record. This is the main proportionality question: the alternative is no email for map-only stars, which would remove the ability to dedupe and to honour removal requests. Decision for the controller (see open items).
- Only the country is kept, never the IP address. Location is not collected beyond country.
- Data minimisation: name optional; no postcode, phone or age.
- Rights: access, correction, deletion, withdrawal handled by the self-service remove-star page and by privacy@federalise.eu within one month. Unsubscribing is one click and keeps the star; removing the star is separate and equally easy.

## 4. Risks and measures
| # | Risk | Likelihood | Severity | Measure | Residual |
|---|---|---|---|---|---|
| 1 | Someone is signed up by a third party using their email (political-opinion data about a person who did not consent) | Medium | Medium | **Email confirmation (double opt-in) is switched off** (decision of the controller, 7 Dec 2026: email quota/cost and sign-up flow). The code is kept and dormant: `update internal_settings set value='on' where key='double_opt_in'` re-enables it for new members. With it off, a third party could sign up someone else's address as a star or member and that person would get a welcome email. Mitigation: every email has a one-click unsubscribe (which stops all email), the remove-star page deletes the record, welcome and follow-ups are few, and the notice states what is recorded. Re-enable confirmation if abuse is seen or if advised. | Medium |
| 2 | Database breach exposes emails linked to a political opinion | Low | High | No public table access (row-level security, no direct reads); only defined functions callable; admin sign-in; Supabase hosting. Keep the secret key out of the site. Consider two-factor on all admin and hosting accounts. | Low-Medium |
| 3 | Map reveals individuals | Low | High | Only rounded per-country totals, hourly delay, small noise; random placement; very small countries could reveal a single person, so keep the "at least 1" rounding under review. | Low |
| 4 | Consent not freely given or not specific | Low | High | Two equally prominent buttons; email not bundled; notice and chosen wording stored with each sign-up. | Low |
| 5 | Emailing people who unsubscribed | Low | Medium | Unsubscribing sets the record to star-only and switches off welcome and follow-up emails; newsletters send only to confirmed members. | Low |
| 6 | Data kept too long / forgotten | Medium | Medium | Defined retention; daily purge of unconfirmed sign-ups; annual review. Referral counters keep a one-way hash of email plus invite code (cannot be reversed to an email) after removal. | Low |
| 7 | Children sign up | Low | Medium | Site is not aimed at children. No age gate. Consider a short "I am 16 or over" statement if the controller wants one. | Medium |
| 8 | Processor outside agreed terms | Low | Medium | DPAs; processors limited to hosting and email. | Low |
| 9 | Controller outside the EU with EU data subjects | n/a | Medium | UK controller; EU representative question (UK GDPR / EU Art. 27) for the controller to decide with advice. | Open |

## 5. Open items for the controller (not done by Claude)
1. Pay the ICO data protection fee, or confirm an exemption applies, and register if required.
2. Decide whether an EU representative (Art. 27) is needed, and appoint one if so.
3. Have the privacy notice, the two choice wordings and this DPIA checked by a data protection lawyer.
4. Confirmation is off by decision (risk 1): record the reasoning, review if abuse appears, and decide whether to collect email for map-only stars at all (section 3). Consider a lawyer's view on third-party sign-ups.
5. Confirm the data processing agreements with Supabase, Resend and Brevo are signed and filed, and check backup retention in Supabase so "deleted" means deleted.
6. Enable two-factor authentication on Supabase, Resend, Brevo, GitHub and the domain registrar.
7. Review annually; record the date and outcome here.

## 6. Sign-off
Controller: ____________  Date: ____________  Next review: ____________
