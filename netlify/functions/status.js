const { getSupabaseAdmin } = require("./lib/supabaseAdmin");

exports.handler = async (event) => {
  const params = event.queryStringParameters || {};
  const email = (params.email || "").trim().toLowerCase();
  const code = (params.code || "").trim().toUpperCase();

  if (!email || !code) {
    return { statusCode: 400, body: JSON.stringify({ error: "Email and reference code are required." }) };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("applications")
      .select("name, job_applied, status, visa_stage, stage_note, created_at, updated_at")
      .eq("email", email)
      .eq("reference_code", code)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: "No application found for that email and reference code." }),
      };
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true, application: data }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: "Something went wrong." }) };
  }
};
