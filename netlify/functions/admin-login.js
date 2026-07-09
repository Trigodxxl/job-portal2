const { createSessionToken } = require("./lib/auth");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const body = JSON.parse(event.body || "{}");
  const password = (body.password || "").toString();

  if (!process.env.ADMIN_PASSWORD) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Server not configured: ADMIN_PASSWORD is missing." }),
    };
  }

  if (password !== process.env.ADMIN_PASSWORD) {
    return { statusCode: 401, body: JSON.stringify({ error: "Incorrect password." }) };
  }

  const token = createSessionToken({ admin: true, exp: Date.now() + 1000 * 60 * 60 * 12 });

  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `admin_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`,
    },
    body: JSON.stringify({ ok: true }),
  };
};
