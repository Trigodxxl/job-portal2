// Sends email via Resend (https://resend.com). Sign up, verify a sending
// domain (or use their test domain while developing), create an API key,
// and set it as RESEND_API_KEY in Netlify's environment variables.

async function sendEmail({ to, subject, html }) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY not set - skipping email send:", subject, "to", to);
    return { skipped: true };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || "onboarding@resend.dev",
      to: [to],
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("Email send failed:", res.status, text);
  }

  return res;
}

module.exports = { sendEmail };
