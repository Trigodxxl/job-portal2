const { requireAdmin } = require("./lib/auth");
const { getSupabaseAdmin } = require("./lib/supabaseAdmin");

// kind is one of: resume, id_card, income_proof_0, income_proof_1, ...
exports.handler = async (event) => {
  const admin = requireAdmin(event);
  if (!admin) return { statusCode: 401, body: JSON.stringify({ error: "Unauthorized" }) };

  const { id, kind } = event.queryStringParameters || {};
  if (!id || !kind) return { statusCode: 400, body: JSON.stringify({ error: "Missing id or kind" }) };

  try {
    const supabase = getSupabaseAdmin();
    const { data: row, error } = await supabase
      .from("applications")
      .select("resume_path, id_card_path, income_proof_paths")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!row) return { statusCode: 404, body: JSON.stringify({ error: "Not found" }) };

    let path = null;
    if (kind === "resume") path = row.resume_path;
    else if (kind === "id_card") path = row.id_card_path;
    else if (kind.startsWith("income_proof_")) {
      const idx = parseInt(kind.replace("income_proof_", ""), 10);
      path = (row.income_proof_paths || [])[idx];
    }

    if (!path) return { statusCode: 404, body: JSON.stringify({ error: "File not found" }) };

    // Files live in a private bucket, so generate a short-lived signed URL
    // (only the service_role key used here can do this) and redirect to it.
    const { data: signed, error: signErr } = await supabase.storage
      .from("documents")
      .createSignedUrl(path, 60 * 5); // valid 5 minutes

    if (signErr || !signed) {
      return { statusCode: 500, body: JSON.stringify({ error: "Could not generate file link" }) };
    }

    return {
      statusCode: 302,
      headers: { Location: signed.signedUrl },
      body: "",
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: "Something went wrong." }) };
  }
};
