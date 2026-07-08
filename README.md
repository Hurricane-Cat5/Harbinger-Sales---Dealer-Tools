# Harbinger Motors — Sales Tools Landing Page

A single login-gated page that aggregates your existing HTML sales tools,
restricts access to @harbingermotors.com Google accounts, logs every login
for reporting, and gives a Super Admin a panel to block/grant access.

## How it works

- **Login**: "Sign in with Google" (Google Identity Services). Google
  verifies the user's identity; your own serverless function then checks
  the token's signature and confirms the email domain is
  `harbingermotors.com` before issuing a session.
- **Session**: a signed, httpOnly cookie (not readable by page JavaScript,
  can't be forged without your `SESSION_SECRET`).
- **Audit log**: every login attempt (success or blocked) is written to the
  `login_events` table in your database, with email, timestamp, IP, and
  browser/user agent.
- **Super Admin**: any account flagged `role = super_admin` in the `users`
  table can open `/admin.html` to see all users, their login history, and
  toggle each one between `active` and `blocked`.

This is a real (not cosmetic) access control system — the checks happen in
serverless functions on the server, not just in page JavaScript, so someone
can't bypass it by editing the page in their browser.

## One-time setup

### 1. Google OAuth client
1. Go to the [Google Cloud Console](https://console.cloud.google.com/) →
   create a project (or use an existing one tied to your Workspace).
2. APIs & Services → Credentials → Create Credentials → OAuth client ID →
   Application type: **Web application**.
3. Under "Authorized JavaScript origins," add the URL you'll deploy to
   (e.g. `https://sales-tools.harbingermotors.com` or your `*.vercel.app`
   URL).
4. Copy the generated **Client ID**.
5. Paste it into `GOOGLE_CLIENT_ID` in your environment variables, and also
   replace `YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com` inside
   `index.html` (the `data-client_id` attribute).

### 2. Database (Supabase — free tier is enough)
1. Create a project at [supabase.com](https://supabase.com).
2. Project → SQL Editor → New query → paste the contents of `schema.sql` →
   Run.
3. Project Settings → API → copy the **Project URL** and the
   **service_role key** (not the anon key — the service role key is what
   lets your server code read/write the tables; it must never be exposed
   to the browser).

### 3. Environment variables
Copy `.env.example` to `.env` locally, and set the same variables in your
hosting provider's dashboard (see step 4):

- `GOOGLE_CLIENT_ID`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`
- `SESSION_SECRET` — generate with `openssl rand -hex 32`
- `INITIAL_SUPER_ADMIN_EMAIL` — whichever @harbingermotors.com address
  should automatically become the first Super Admin the first time they
  sign in (e.g. `bob.hathaway@harbingermotors.com`)

### 4. Deploy
This project is set up to deploy as-is on **Vercel** (static pages +
serverless functions, no separate backend to run):

```
npm install -g vercel
cd harbinger-landing
vercel
```

Add the environment variables from step 3 in the Vercel project's Settings
→ Environment Variables, then redeploy (`vercel --prod`). Netlify works
the same way with its own Functions feature if you'd rather use that.

### 5. Add your tools
- Drop your existing HTML tool files into the `/tools` folder.
- List each one in `tools.json` at the project root (`name`, `description`,
  `url`, `newTab`).
- Optional but recommended: add
  `<script src="/tools/_guard.js"></script>` to the `<head>` of each tool
  file so a direct/bookmarked link also requires a valid session — see
  `tools/README.md`.

## Day-to-day admin

- Sign in as the `INITIAL_SUPER_ADMIN_EMAIL` account and open
  `/admin.html`.
- **Block/Grant**: toggles a user's access instantly — a blocked user is
  rejected at the login step and can't reach any tool.
- **Make Admin / Remove Admin**: promotes or demotes additional Super
  Admins. You can have more than one.
- **Recent Login Activity**: the full audit trail (last 200 events) for
  reporting on who's using the tools and when.

## Notes / limitations

- Anyone with a Google account on the `harbingermotors.com` domain can sign
  in and will appear as a regular `user` on first login — use the admin
  panel to block anyone who shouldn't have access, or tighten this further
  by pre-seeding the `users` table with only approved emails and removing
  the auto-create-on-first-login behavior in `api/auth/login.js` if you'd
  rather use an allowlist model instead of a blocklist model.
- IP addresses in the audit log come from the `x-forwarded-for` header,
  which is reliable on Vercel/Netlify but can be spoofed on other hosts
  without a trusted proxy in front.
