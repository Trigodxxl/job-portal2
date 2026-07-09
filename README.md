# Job & Visa Portal — Netlify + Supabase

This version hosts on **Netlify** (static site + serverless functions) and
stores data/files in **Supabase** (Postgres database + file storage). No
Cloudflare, no card required to get file uploads working.

## How it works

- `public/*.html` — the site itself (apply form, status checker, admin login, admin dashboard)
- `netlify/functions/*.js` — the backend API, deployed as serverless functions
- Applicant documents are uploaded **directly from the browser to Supabase
  Storage** (bypassing Netlify's request size limits), then the browser
  tells `/api/apply` where they were stored. The public anon key used for
  this can only *upload* files — it can't read, list, or delete them (see
  `storage-policies.sql`).
- The admin dashboard reads files back out using short-lived signed URLs,
  generated server-side with the secret `service_role` key.

## 1. Set up the Supabase database

In your Supabase project: **SQL Editor → New query**, paste in the contents
of `schema.sql`, and run it. This creates the `applications` table.

## 2. Create the storage bucket

**Storage → New bucket**
- Name: `documents`
- Public: **off** (leave it private)

Then go back to **SQL Editor**, paste in the contents of
`storage-policies.sql`, and run it. This lets the apply form upload files
without letting anyone read them back except the admin backend.

## 3. Get a Resend API key (for emails)

- Sign up free at [resend.com](https://resend.com)
- Verify a sending domain, or use their test domain while developing
- Create an API key

## 4. Deploy to Netlify

Easiest path — drag and drop:
1. Zip this whole folder (or push it to a GitHub repo, which is better long-term since it gives you auto-deploys on every change)
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site**
3. If using GitHub: **Import an existing project** → pick the repo. If using a zip: **Deploy manually** and drag the folder in.

## 5. Set environment variables in Netlify

**Site settings → Environment variables**, add:

| Name | Value |
|---|---|
| `SUPABASE_URL` | `https://gcqtpisjosuvctyauhir.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | your `service_role` key from Supabase (Project Settings → API) |
| `ADMIN_PASSWORD` | a strong password for `/admin-login.html` |
| `SESSION_SECRET` | any long random string (40+ characters) |
| `RESEND_API_KEY` | from your Resend account |
| `ADMIN_EMAIL` | your real email, gets notified of new applications |
| `FROM_EMAIL` | sender address — must match your verified Resend domain |

Then **Deploys → Trigger deploy** so the functions pick up the new
variables.

## Notes

- The Supabase **anon** key is already hard-coded into `public/index.html`
  — that's intentional and safe, it's meant to be public, and the storage
  policy restricts what it can do to "upload only."
- Never put the `service_role` key anywhere in the `public/` folder or
  commit it to a public repo — it belongs only in Netlify's environment
  variables, where the functions in `netlify/functions/` read it from
  `process.env`.
- Max file size is 10MB per document (resume, ID, each income proof file) —
  adjust `MAX_FILE_BYTES` in `public/index.html` if you need more, and check
  Supabase's plan limits.
