const { requireAdmin } = require("./lib/auth");
const { getSupabaseAdmin } = require("./lib/supabaseAdmin");

exports.handler = async (event) => {
  const admin = requireAdmin(event);
  if (!admin) return { statusCode: 401, body: JSON.stringify({ error: "Unauthorized" }) };

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("applications")
      .select("id, name, email, phone, age, job_applied, desired_salary, status, visa_stage, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return { statusCode: 200, body: JSON.stringify({ ok: true, applications: data }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: "Something went wrong." }) };
  }
};
