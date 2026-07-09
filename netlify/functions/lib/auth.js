// Simple signed-cookie session auth for the admin dashboard.
// Not a full auth system - fine for a single admin user.

const crypto = require("crypto");

function toBase64Url(buf) {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4) str += "=";
  return Buffer.from(str, "base64");
}

function hmac(secret, message) {
  return toBase64Url(crypto.createHmac("sha256", secret).update(message).digest());
}

function createSessionToken(payload) {
  if (!process.env.SESSION_SECRET) {
    throw new Error("Server not configured: SESSION_SECRET missing.");
  }
  const body = JSON.stringify(payload);
  const encodedBody = toBase64Url(Buffer.from(body));
  const sig = hmac(process.env.SESSION_SECRET, encodedBody);
  return `${encodedBody}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || !token.includes(".") || !process.env.SESSION_SECRET) return null;
  const [encodedBody, sig] = token.split(".");
  const expectedSig = hmac(process.env.SESSION_SECRET, encodedBody);
  if (sig !== expectedSig) return null;
  try {
    const payload = JSON.parse(fromBase64Url(encodedBody).toString());
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function getCookie(event, name) {
  const cookieHeader = (event.headers && (event.headers.cookie || event.headers.Cookie)) || "";
  const match = cookieHeader.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function requireAdmin(event) {
  const token = getCookie(event, "admin_session");
  const payload = verifySessionToken(token);
  if (!payload || !payload.admin) return null;
  return payload;
}

function randomCode(length = 8) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I confusion
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

module.exports = {
  createSessionToken,
  verifySessionToken,
  getCookie,
  requireAdmin,
  randomCode,
};
