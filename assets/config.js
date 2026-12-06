/* Supabase connection for the membership form.
   These values are public by design: the database only lets this key call
   join_campaign(), join_helper(), leave_campaign(), campaign_star_count() and campaign_star_map(), plus the contributor functions once signed in by email link (see supabase/schema.sql in the Siipy/emp repo, which owns the shared database).
   Never put the secret or service_role key here. */
window.EMP_CONFIG = {
  supabaseUrl: "https://qcpxvlskszgglzvrxdsz.supabase.co",
  supabaseKey: "sb_publishable_c_IO9XLUwarIbm6wv7-x6Q_3uy0go5g",
  campaign: "federalise-europe"   // this site's list in the shared members table
};
