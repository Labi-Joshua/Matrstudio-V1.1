# Running the admin portal locally (Windows, Git Bash)

Everything below runs on your machine only: a local SQLite copy of D1, the API Worker on
`http://localhost:8787`, and the built admin app on `http://localhost:4210`. Nothing touches
Cloudflare, Vercel or the real database. Run all commands from the repo root.

## 1. Install and build

```bash
pnpm install --frozen-lockfile
pnpm --filter @matr/admin build
```

## 2. Create `packages/backend/.dev.vars` (untracked, never commit it)

These are throwaway dev values. `ENVIRONMENT=development` plus `ADMIN_DEV_BYPASS_ACCESS=true` is what
turns on the local stand-in for Cloudflare Access (see step 7).

```bash
cat > packages/backend/.dev.vars <<'EOF'
ENVIRONMENT=development
ALLOWED_ORIGINS=http://localhost:4210
PUBLIC_WEB_URL=http://localhost:3000
PUBLIC_API_URL=http://localhost:8787
PUBLIC_ADMIN_URL=http://localhost:4210
VERIFY_SECRET=local-dev-verify-secret-change-me
ADMIN_API_TOKEN=local-dev-admin-token
R2_ACCOUNT_ID=dev
R2_ACCESS_KEY_ID=dev
R2_SECRET_ACCESS_KEY=dev
CF_ACCOUNT_ID=dev
CF_API_TOKEN=dev
ALERT_WEBHOOK_URL=http://localhost:9999/hook
BETTER_AUTH_SECRET=local-dev-only-replace-with-32-plus-random-characters
PASSWORD_SCRYPT_N=16384
AUTH_MIN_RESPONSE_MS=0
ADMIN_DEV_BYPASS_ACCESS=true
ADMIN_BOOTSTRAP_EMAIL=owner@example.test
EOF
```

`.dev.vars` is git-ignored. Emails are not sent locally (no `RESEND_API_KEY`); the Worker only logs
"auth email skipped".

## 3. Apply the migrations to the LOCAL database only

```bash
cd packages/backend && npx wrangler d1 migrations apply matr-d1 --local && cd ../..
```

Always keep `--local`. Never run this with `--remote`.

## 4. Start the API Worker (leave this terminal open)

```bash
cd packages/backend && npx wrangler dev --port 8787 --test-scheduled
```

Check it: `curl http://localhost:8787/health`.

## 5. Seed the first super admin (second terminal, repo root)

The bootstrap invite is created by the Worker's scheduled tick for `ADMIN_BOOTSTRAP_EMAIL`. Locally the
email is not sent, so a small script turns the pending invite into a link:

```bash
curl "http://localhost:8787/__scheduled?cron=*/30+*+*+*+*"
node packages/backend/scripts/dev-admin-invite.mjs
```

The scheduled call may print an unrelated usage-monitor error; ignore it. The script prints a link like
`http://localhost:4210/accept-invite?token=...`. Keep it for step 6 (it works once, for 72 hours).

## 6. Serve the admin app (third terminal) and sign up the first admin

```bash
node apps/admin/scripts/dev-server.mjs
```

This serves the built app and forwards `/api/*` to the Worker on one URL, `http://localhost:4210`.
Open the invite link from step 5:

1. Set a name and a password (12+ characters, with a number and a symbol).
2. On "Set up 2-step verification" the page shows a key under "Can't scan it? Enter this key in the app
   instead" (for example `ABCD EFGH ...`). Do not scan the QR code with a phone unless you want to; for a
   local test, generate the code on the command line:

   ```bash
   node packages/backend/scripts/dev-totp.mjs "ABCD EFGH IJKL ..."
   ```

   It prints the current 6-digit code (it changes every 30 seconds). Type it into the six boxes.
3. Save or ignore the backup codes (local data only), tick the box and open the dashboard.

Write the key down (or keep the terminal): every later sign-in needs a fresh code from the same
command. A backup code from step 3 also works once.

## 7. Signing in later, and how the Access stand-in works

In production Cloudflare Access is the first lock and the admin session is the second. Locally the
Worker accepts the header `X-Dev-Access-Email` as the Access identity, but only when
`ENVIRONMENT=development` and `ADMIN_DEV_BYPASS_ACCESS=true` (any other value refuses it). The dev
server adds that header for you, using `owner@example.test`. To act as another admin (for example one
you invited with a different role), open `http://localhost:4210/__dev/email?e=other@example.test`
first; the identity must match the admin account's email.

Sign in at `http://localhost:4210/sign-in` with the email and password, then the code from
`dev-totp.mjs`. Idle sessions end after 30 minutes.

### 7b. Signing in from the learner sign-in screen

Admins can also start at the learner sign-in page. Locally that needs the web app next to the other three:

1. Add to `packages/backend/.dev.vars`: `ALLOWED_ORIGINS=http://localhost:4210,http://localhost:3000` (the web
   origin joins the list; the admin origin stays admin-only on the API) and keep `PUBLIC_ADMIN_URL=http://localhost:4210`,
   `PUBLIC_WEB_URL=http://localhost:3000`. Restart the Worker.
2. Build and serve the web app on port 3000 with `/api/*` forwarded to the Worker: `pnpm --filter @matr/web build`
   then `node apps/web/scripts/dev-server.mjs` (third and fourth terminals alongside the admin dev server).
3. Open `http://localhost:3000/sign-in`, enter the admin email and password. The learner check fails, the screen asks
   for the 2-step code (`node packages/backend/scripts/dev-totp.mjs "<key>"`), and then the browser lands on
   `http://localhost:4210/handoff?ticket=...`, which signs you in (the dev server adds the Access stand-in header) and
   opens the dashboard. A wrong email or password shows the normal learner error, whoever it was.

## 8. Optional sample data

Learners, tickets, submissions and a waitlist can be added with plain SQL through
`npx wrangler d1 execute matr-d1 --local --file your-seed.sql` (run from `packages/backend`). Resources,
paths, roles and team members are easiest to create through the portal itself.

## 9. Start over

Stop the servers, then delete the local database and repeat from step 3:

```bash
rm -rf packages/backend/.wrangler
```

## 10. Stop everything

Press Ctrl+C in the Worker terminal and in the dev-server terminal. If a process is left behind:

```bash
netstat -ano | grep -E ":(8787|4210) " 
taskkill //PID <pid> //F
```

## Using other ports (a second copy next to the first)

`ADMIN_DEV_PORT=4211 ADMIN_API_PORT=8791 node apps/admin/scripts/dev-server.mjs` serves on 4211 and forwards to an API on 8791.
Start that API with `npx wrangler dev --port 8791 --inspector-port 9291 --persist-to <dir>` after
`npx wrangler d1 migrations apply matr-d1 --local --persist-to <dir>`, set `ALLOWED_ORIGINS`/`PUBLIC_ADMIN_URL` in `.dev.vars` to the
new origin, and run `WRANGLER_PERSIST_TO=<dir> node packages/backend/scripts/dev-admin-invite.mjs` to mint the invite link.
