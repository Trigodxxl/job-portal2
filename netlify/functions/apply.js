const { getSupabaseAdmin } = require("./lib/supabaseAdmin");
const { sendEmail } = require("./lib/email");
const { randomCode } = require("./lib/auth");

// The browser uploads files directly to Supabase Storage first (see
// public/index.html), then calls this function with just the metadata and
// the storage paths of whatever was uploaded. This keeps file bytes off of
// Netlify's function payload entirely.
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const body = JSON.parse(event.body || "{}");

    const name = (body.name || "").toString().trim();
    const email = (body.email || "").toString().trim().toLowerCase();
    const phone = (body.phone || "").toString().trim();
    const age = body.age ? parseInt(body.age, 10) : null;
    const jobApplied = (body.job_applied || "").toString().trim();
    const desiredSalary = (body.desired_salary || "").toString().trim();
    const resumePath = body.resume_path || null;
    const idCardPath = body.id_card_path || null;
    const incomeProofPaths = Array.isArray(body.income_proof_paths) ? body.income_proof_paths : [];

    if (!name || !email || !jobApplied) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Name, email, and job/role are required." }),
      };
    }

    const referenceCode = randomCode(8);
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from("applications").insert({
      name,
      email,
      phone,
      age,
      job_applied: jobApplied,
      desired_salary: desiredSalary,
      resume_path: resumePath,
      id_card_path: idCardPath,
      income_proof_paths: incomeProofPaths,
      status: "pending",
      visa_stage: "not_started",
      reference_code: referenceCode,
    });

    if (error) throw error;

    await sendEmail({
      to: email,
      subject: "We received your application",
      html: `
        <p>Hi ${name},</p>
        <p>Thanks for applying for <strong>${jobApplied}</strong>. We've received your application and will review it shortly.</p>
        <p>You can check your status anytime using:</p>
        <ul>
          <li>Email: ${email}</li>
          <li>Reference code: <strong>${referenceCode}</strong></li>
        </ul>
        <p>Keep this reference code safe - you'll need it to check your status.</p>
      `,
    });

    if (process.env.ADMIN_EMAIL) {
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: `New application: ${name} (${jobApplied})`,
        html: `<p>${name} (${email}) applied for ${jobApplied}. Log in to the admin dashboard to review.</p>`,
      });
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true, referenceCode }) };
  } catch (err) {
    console.error(err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || "Something went wrong submitting your application." }),
    };
  }
};
