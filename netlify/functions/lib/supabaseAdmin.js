const { createClient } = require("@supabase/supabase-js");

let client = null;

// Server-side only client using the service_role key, which bypasses Row
// Level Security. Never send this key to the browser.
function getSupabaseAdmin() {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error(
        "Server not configured: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing."
      );
    }
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

module.exports = { getSupabaseAdmin };
