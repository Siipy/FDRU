-- SUPERSEDED once emp/supabase/star-signup.sql is run: it redefines this function to count map-only stars and confirmed members. Do not re-run this file after that.
-- Public star counter for federalise.eu (and any other campaign site).
--
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run. Safe to re-run.
--
-- The site calls campaign_star_count('federalise-europe') and gets back one number.
-- Member rows stay unreadable: the function runs as its owner, returns only an aggregate,
-- and the public key still has no access to the members table itself.
--
-- Why the number is a little blurred
-- join_campaign() deliberately never reveals whether an email is already on a list. An exact,
-- instant count would undo that: read the count, submit someone's email, read it again, and
-- "no change" would tell you they are a member. Political opinions are special-category data
-- under GDPR, so the count only includes sign-ups from before the current hour and is rounded
-- down to the nearest 10. Nobody can test a single address against it.

create or replace function public.campaign_star_count(p_campaign text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (floor(count(*) / 10.0) * 10)::int
  from public.members
  where campaign = p_campaign
    and created_at < date_trunc('hour', now());
$$;

revoke all on function public.campaign_star_count(text) from public;
grant execute on function public.campaign_star_count(text) to anon, authenticated;
