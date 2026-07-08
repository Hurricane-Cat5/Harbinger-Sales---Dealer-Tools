const { createClient } = require('@supabase/supabase-js');

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables');
  }
  // Uses the service_role key — this file must only ever be imported from
  // server-side code (the /api functions), never shipped to the browser.
  return createClient(url, key, { auth: { persistSession: false } });
}

module.exports = { getSupabase };
