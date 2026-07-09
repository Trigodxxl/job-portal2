const { requireAdmin } = require("./lib/auth");
const { getSupabaseAdmin } = require("./lib/supabaseAdmin");
const { sendEmail } = require("./lib/email");

exports.handler = async (event) => {
  const admin = requireAdmin(event);
  if (!admin) return { statusCode: 401, body: JSON.stringify({ error: "Unauthorized" }) };

  const id = (event.queryStringParameters || {}).id;
  if (!id) return { statusCode: 400, body: JSON.stringify({ error: "Missing id" }) };

  const supabase = getSupabaseAdmin();

  try {
    if (event.httpMethod === "GET") {
      const { data, error } = await supabase.from("applications").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data) return { statusCode: 404, body: JSON.stringify({ error: "Not found" }) };

      return {
        statusCode: 200,
        body: JSON.stringify({
          ok: true,
          application: {
            ...data,
            files: {
              resume: !!data.resume_path,
              id_card: !!data.id_card_path,
              income_proof_count: (data.income_proof_paths || []).length,
            },
          },
        }),
      };
    }

    if (event.httpMethod === "POST") {
      const body = JSON.parse(event.body || "{}");
      const { data: row, error: fetchErr } = await supabase
        .from("applications")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (fetchErr) throw fetchErr;
      if (!row) return { statusCode: 404, body: JSON.stringify({ error: "Not found" }) };

      let update = {};
      let emailSubject = null;
      let emailHtml = null;

      if (body.action === "accept") {
        update = { status: "accepted", visa_stage: "in_progress" };
        emailSubject = "Your application has been accepted";
        emailHtml = `<p>Hi ${row.name},</p><p>Good news - you qualify and your application for <strong>${row.job_applied}</strong> has been accepted. You can now check your dashboard to move forward with your visa application.</p>`;
      } else if (body.action === "reject") {
        update = { status: "rejected" };
        emailSubject = "Update on your application";
        emailHtml = `<p>Hi ${row.name},</p><p>Thanks for your interest in <strong>${row.job_applied}</strong>. After review, we won't be moving forward with your application at this time.</p>`;
      } else if (body.action === "set_stage") {
        update = {
          visa_stage: body.stage || row.visa_stage,
          stage_note: body.stage_note || row.stage_note,
        };
        emailSubject = "Update on your visa progress";
        emailHtml = `<p>Hi ${row.name},</p><p>There's an update on your visa progress for <strong>${row.job_applied}</strong>. Check your dashboard for details.</p>`;
      } else {
        return { statusCode: 400, body: JSON.stringify({ error: "Unknown action" }) };
      }

      update.updated_at = new Date().toISOString();

      const { error: updateErr } = await supabase.from("applications").update(update).eq("id", id);
      if (updateErr) throw updateErr;

      if (emailSubject) {
        await sendEmail({ to: row.email, subject: emailSubject, html: emailHtml });
      }

      return { statusCode: 200, body: JSON.stringify({ ok: true }) };
    }

    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message || "Something went wrong." }) };
  }
};
