-- SUPERSEDED once emp/supabase/star-signup.sql is run: it redefines this function to count map-only stars and confirmed members. Do not re-run this file after that.
-- Public star map for federalise.eu/map/ (and the small map on the homepage).
--
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run. Safe to re-run.
-- Needs country.sql (in the Siipy/emp repo) to have been run first, which it has.
--
-- The site calls campaign_star_map('federalise-europe') and gets back one row per country:
--   country (two-letter code, or null when we don't know it) and stars (how many members).
-- It never returns a member row, an email, a name or a sign-up time. The function runs as
-- its owner, and the public key still has no access to the members table itself.
--
-- Two small blurs, so nobody can use the map to test whether an email is already signed up
-- (join_campaign() deliberately never reveals that, and the total counter is rounded for the
-- same reason):
-- • The map counts sign-ups from before the start of the current hour, so a new star
--   appears within the hour.
-- • Each country's number is nudged by −1, 0 or +1, re-drawn every hour from a secret that
--   only the database knows, so the change after one sign-up can't be read off exactly.
--   A country with members always shows at least 1, and a country with none always shows
--   nothing. On the map the difference is invisible.
--
-- Updating from the first version: just run this whole file again.

-- Stop with a clear message if this is the wrong Supabase project.
do $$ begin
  if to_regclass('public.members') is null then
    raise exception 'No members table here, so this is the wrong Supabase project. Open the project whose address starts with qcpxvlskszgglzvrxdsz (the one with the members list and /admin) and run this again.';
  end if;
end $$;

create or replace function public.campaign_star_map(p_campaign text)
returns table (country text, stars integer)
language sql
stable
security definer
set search_path = ''
as $$
  with secret as (
    select coalesce((select m.unsubscribe_token::text from public.members m
                     order by m.created_at, m.id limit 1), '') as s
  ),
  counts as (
    select m.country, count(*)::int as n
    from public.members m
    where m.campaign = p_campaign
      and m.created_at < date_trunc('hour', now())
    group by m.country
  )
  select c.country,
         greatest(1, c.n + get_byte(decode(md5(
           s.s || coalesce(c.country, '??') || to_char(now() at time zone 'UTC', 'YYYY-MM-DD HH24')
         ), 'hex'), 0) % 3 - 1)
  from counts c cross join secret s
  order by 2 desc;
$$;

revoke all on function public.campaign_star_map(text) from public;
grant execute on function public.campaign_star_map(text) to anon, authenticated;
