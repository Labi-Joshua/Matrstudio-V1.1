# Admin portal: security checklist

Two parts. **DONE** is what is in the code and how each item was checked. **TODO FOR THE USER** is what
only you can do, because it needs the Cloudflare or GitHub dashboard, a paid feature, or a secret value.
Background: `docs/SECURITY-AUTH.md` (section 6 is the two locks) and `packages/backend/ADMIN-AUTH.md`.

Nothing here has been applied to production. The admin Worker is not deployed, and the deploy pipeline
will not deploy it until you switch it on (TODO 9).

"Test" means an automated test that runs in CI (`pnpm turbo run test`). "Live" means it was run against
the local Worker + local D1 + headless Chrome on a developer machine (`docs/ADMIN-LOCAL.md`), not
against Cloudflare. Nothing below was verified against real Cloudflare Access, because it is not set up.

---

## DONE

### Access control

| Item | How it is verified |
|---|---|
| Every `/api/admin/**` route needs the Cloudflare Access JWT. The route list is read from the router itself, so a new route cannot be added without the guard. | Test `admin-route-guards.test.ts`, "every route refuses a request with no Cloudflare Access identity" |
| Every route except sign-in, 2-step, sign-out and the invite flow needs an admin session. | Same file, "...refuses an Access identity with no admin session" |
| Every area route refuses a signed-in admin whose role has no permission (403). Only `/me`, `/reauth`, `/password`, `/notifications`, `/search`, `/topics` are open to any signed-in admin, and the test lists them by name. | Same file, "every area route refuses a signed-in admin whose role has no permission at all" |
| Roles: per-area `none / view / manage`, Super admin computed and not editable, custom roles capped at View on team, roles and audit log (code, DB triggers, clamped on read). | Tests `admin-roles-team.test.ts` |
| The Access email must equal the admin account email on every request, so a stolen session cookie fails from another identity. | Tests `admin-access-totp.test.ts`, `admin-auth.test.ts` |
| Access verification: RS256 signature against the team's keys, `iss`, `aud`, `exp`, `nbf`, non-empty email; unknown key refetched at most once a minute; fails closed (503) when not configured. | Tests `admin-access-totp.test.ts` |
| Dev bypass of Access only when `ENVIRONMENT` is exactly `development` and `ADMIN_DEV_BYPASS_ACCESS=true`. | Test in `admin-access-totp.test.ts`; `wrangler.toml` has `ENVIRONMENT = "production"` |

### Sessions, passwords, 2-step

| Item | How it is verified |
|---|---|
| Cookie `__Host-ms_admin_session`: `HttpOnly; Secure; SameSite=Lax; Path=/`, no `Domain`. | Test `admin-auth.test.ts` (cookie attributes) |
| Idle timeout 30 minutes (sliding), absolute 12 hours. | Tests `admin-auth.test.ts` |
| Sessions are revoked on password change, role change, suspension, removal, MFA reset and "sign out everywhere"; the new session is rotated after the 2-step code. | Tests `admin-auth.test.ts`, `admin-team-api.test.ts` |
| Passwords: scrypt N=131072, r=8, p=1 (OWASP minimum) in production; 12+ characters; breached-password check; unknown accounts cost the same scrypt run and a padded response time. | Tests `admin-auth.test.ts`; parameters in `src/auth/password.ts` |
| TOTP (RFC 6238 vectors), +/-1 step window, the used time-step is stored so a code cannot be used twice. | Tests `admin-access-totp.test.ts` |
| TOTP secrets encrypted at rest (AES-GCM, HKDF key, admin id as authenticated data). Backup codes: 10 per admin, keyed hashes, single use. | Tests `admin-access-totp.test.ts` |
| Fresh step-up (password + code, valid 5 minutes) on destructive actions: invite, remove, role change, suspend, restore, delete learner, unlock, publish and others. | Tests `admin-team-api.test.ts`, `admin-roles-team.test.ts`, `admin-people.test.ts` |
| Rate limits and lockouts: sign-in 5 per 15 min per email and 20 per IP; wrong codes 5 per 15 min with 5/10/20 s delays; invite endpoints 30 per 15 min per IP; link preview limited per admin; "sign-in paused" email once per window. | Tests `admin-auth.test.ts`, `admin-content.test.ts` |

### Request handling

| Item | How it is verified |
|---|---|
| CSRF: every state-changing request to `/api/admin/**` needs an `Origin` equal to `PUBLIC_ADMIN_URL`; the learner origins are refused there. | Test "every state-changing route refuses a foreign or missing Origin" (all POST/PUT/PATCH/DELETE routes) |
| Input validation: every body goes through a strict zod schema (unknown fields are a 400). The raw `req.json()` calls (five) are each followed by a schema parse. | Code review (grep), plus the tests above |
| SQL is parameterised. The few dynamic statements only interpolate fixed column names or a count of `?` placeholders. | Code review (grep for template-string SQL), not an automated test |
| Link checks and previews: https only, every redirect hop re-validated, private/loopback/link-local/metadata addresses refused, 150 KB cap, 5 s timeout. | Test `admin-content.test.ts` "previews a link and never fetches private or looping addresses", "never fetches a stored private address" |
| Image uploads (cover, thumbnail): PNG/JPEG/WebP by magic bytes only (an SVG or HTML file is refused whatever its Content-Type says), 150 KB. | Test `admin-content.test.ts` "stores a path cover..."; live (local) upload accepted and a non-image refused |
| Errors do not leak: one answer for every sign-in failure reason, one `access_denied` for every Access failure, generic 500 body. | Tests `admin-auth.test.ts` |
| Secrets are never logged: logs carry reasons and error names only; audit rows hold ids and keyed hashes, never emails, tokens, passwords or codes. | Test "never emails, tokens, passwords, codes or secrets" in `admin-auth.test.ts`; log statements reviewed |
| Response headers: API sends a closed CSP, HSTS (preload), nosniff, referrer and permissions policies, `Cache-Control: no-store` on admin responses. Admin Worker sends the same plus a per-page CSP with script hashes and no `unsafe-inline` for scripts, and `X-Robots-Tag: noindex, nofollow`; `robots.txt` disallows everything. | Tests `apps/admin/worker/security.test.ts`, `packages/backend` security-header tests |
| CSP hashes are current: `apps/admin/worker/csp-hashes.json` is regenerated by `pnpm --filter @matr/admin build` (done in this change), and CI now fails a pull request if a build changes it. | CI step "Admin CSP hashes are current" in `.github/workflows/ci.yml` |

### Audit

| Item | How it is verified |
|---|---|
| Every admin action writes an audit row (sign-in outcomes, MFA, reauth, invites, roles, suspensions, content changes incl. cover and thumbnail, settings, user actions, exports). | Tests assert the audit rows per feature; `GET /api/admin/audit` and its CSV export were read live |
| The audit table is append-only at database level (triggers abort UPDATE and DELETE). | Migration `0004_auth_support.sql`; test "is append-only" in `auth-api.test.ts` |

### Configuration and pipeline (prepared, not applied)

| Item | State |
|---|---|
| `apps/admin/wrangler.toml`: `workers_dev = false`, custom domain `admin.matrstudio.com`, service binding to `matr-api`, no vars or secrets in the file, observability on. | Reviewed; `wrangler deploy --dry-run` was not run for the admin Worker in this change |
| `packages/backend/wrangler.toml`: `workers_dev = false`, `ENVIRONMENT = "production"`, `PUBLIC_ADMIN_URL`, no secrets in the file, observability on. | Reviewed |
| Deploy pipeline knows the admin Worker: `deploy.yml` (job `deploy-admin`, after the API, smoke test, automatic rollback), `plan-targets.sh`, `smoke.sh admin`, `rollback.yml` (choice `admin`). **Opt-in**: it only runs when the repository variable `ADMIN_DEPLOY_ENABLED` is `true`, so a missing admin configuration cannot break a web or API deploy. | `actionlint` clean; `plan-targets.sh` run by hand with the variable false (admin skipped) and true (admin planned) |
| `smoke.sh admin` checks that the admin host redirects signed-out requests to Cloudflare Access (so a missing Access policy fails the deploy and rolls back) and that the API refuses `/api/admin/me` without an Access token. | Syntax checked; not run against production |
| `scripts/github-setup.sh` (repo settings, ruleset, secret scanning, push protection, Dependabot, CodeQL, private vulnerability reporting) and `scripts/github-admin-enable.sh`. `CODEOWNERS` covers the admin Worker, the admin routes, the middleware and the scripts. | `bash -n` only; not run (needs `gh auth login`) |

---

## TODO FOR THE USER

Do them in this order. Replace `matrstudio` if your Zero Trust team name differs.

### 1. Cloudflare Zero Trust and the Access application
1. Dashboard > Zero Trust. If it asks, pick the Free plan (up to 50 users) and choose a **team name**, for
   example `matrstudio`. Your team domain is then `matrstudio.cloudflareaccess.com`.
2. Zero Trust > Settings > Authentication: keep **One-time PIN** on, and add Google or GitHub as an identity
   provider if you want one that enforces MFA.
3. Zero Trust > Access > Applications > Add an application > **Self-hosted**.
   - Name: `Matr Studio admin`
   - Application domain: `admin.matrstudio.com` (no path, so the app and `/api/*` are both covered)
   - Session duration: `12 hours` or less
   - Identity providers: the ones you enabled; turn **Instant Auth** off.
4. Policy: name `Admins`, action **Allow**, Include > **Emails** > one line per admin (the same address as the
   admin account). If your identity provider supports it, add Require > **Authentication method** > `mfa`.
   Add nothing else; everything not matched is denied.
5. Save, open the application, copy the **Application Audience (AUD) Tag**.

### 2. Worker secrets and variables (API Worker, `matr-api`)
Run in `packages/backend` (each prompts for the value, nothing is echoed to a file):
```
npx wrangler secret put CF_ACCESS_AUD            # paste the AUD tag from step 1.5
npx wrangler secret put CF_ACCESS_TEAM_DOMAIN    # matrstudio  (or matrstudio.cloudflareaccess.com)
npx wrangler secret put ADMIN_BOOTSTRAP_EMAIL    # the first Super admin's email, same as the Access policy
npx wrangler secret put ADMIN_TOTP_KEY           # 32+ random bytes, e.g. from: openssl rand -base64 48
```
`ADMIN_TOTP_KEY` is optional (without it `BETTER_AUTH_SECRET` is used) but choose it now: changing either one
later makes every stored 2-step secret unreadable. Check the existing ones with `npx wrangler secret list`:
`BETTER_AUTH_SECRET`, `VERIFY_SECRET`, `RESEND_API_KEY`, `R2_*`, `CF_*` as listed in `SECURITY-AUTH.md`.
Never set `ADMIN_DEV_BYPASS_ACCESS` outside a local `.dev.vars`.

### 3. DNS and route for `admin.matrstudio.com`
`apps/admin/wrangler.toml` already declares `routes = [{ pattern = "admin.matrstudio.com", custom_domain = true }]`,
so the first `wrangler deploy` creates the DNS record and certificate. You only need `matrstudio.com` to be a
zone on the same Cloudflare account. If a record named `admin` already exists, delete it first (a custom domain
will not overwrite one).

### 4. Deploy the admin Worker, then switch the pipeline on
1. Apply nothing by hand: migrations `0005`, `0013` to `0016` are applied by the normal deploy of the API.
2. `gh auth login`, then `bash scripts/github-admin-enable.sh`. The next run of the Deploy workflow on `main`
   (or Actions > Deploy > Run workflow > target `admin`) builds and deploys the admin Worker and runs
   `smoke.sh admin`. If the smoke test fails the Worker is rolled back automatically.
3. Switch it off again any time with `bash scripts/github-admin-enable.sh off`.

### 5. Create the first Super admin and enrol 2-step
1. Make sure the email is on the Access policy and `ADMIN_BOOTSTRAP_EMAIL` is set (step 2).
2. Within 30 minutes the Worker's cron tick emails an invite (needs `RESEND_API_KEY`). To force it, open
   Workers & Pages > `matr-api` > Triggers > Cron > run, or wait.
3. Open the link on `https://admin.matrstudio.com` (Access asks you to sign in first, with that same email).
   Set a password, scan the QR code with an authenticator app, type the code, and **store the 10 backup codes**
   in a password manager.
4. `npx wrangler secret delete ADMIN_BOOTSTRAP_EMAIL`.
5. Invite the other admins from Team. Each needs an Access policy entry first.

### 6. R2 (cover images later)
Not needed now: covers and thumbnails are stored in the database (150 KB cap). When you want R2, add a payment
method, Dashboard > R2 > enable, `npx wrangler r2 bucket create matr-assets`, uncomment `[[r2_buckets]]` in
`packages/backend/wrangler.toml`, and change the two functions `storeImage` and `removeImage` in
`packages/backend/src/content/images.ts` (the only place that touches image storage).

### 7. GitHub repository security
After `gh auth login` as a repository admin, with the pipeline files on `main`:
```
bash scripts/github-setup.sh
```
This sets squash-only merges, secret scanning and push protection, Dependabot alerts and updates, CodeQL,
private vulnerability reporting, the `production` environment (main only) and the `main` ruleset
(`.github/rulesets/main.json`: pull request required, `Verify` and `Conventional title` must pass, no force
push, no deletion). Then in Settings:
- Environments > production > add yourself as a **required reviewer** for deploys (optional, recommended).
- Branches/Rulesets > `main` > turn on **Require review from Code Owners** once there is a second person.
- Secrets and variables > Actions: confirm `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` exist, and that
  the token is limited to this account with only Workers Scripts (edit), D1 (edit), Workers Routes (edit)
  and Zone DNS (edit, for the custom domain) permissions.

### 8. Rotate and revoke
- Revoke the **old DNS API token** (Cloudflare > My Profile > API Tokens > the DNS token > Roll or Delete).
- Rotate anything that was ever pasted into a chat, a log or a ticket: check `wrangler secret list`, then
  `wrangler secret put` a new value for each (rotating `BETTER_AUTH_SECRET` signs every learner out; rotating
  it or `ADMIN_TOTP_KEY` also invalidates admin 2-step secrets, so every admin must be reset in Team).
- Review Cloudflare > Manage Account > Members and Audit Log for people or tokens you do not recognise.

### 9. Backups
D1 has Time Travel (30 days on paid, 7 on free). Check Dashboard > D1 > `matr-d1` > Time Travel. Take a
manual export before the first admin deploy:
`npx wrangler d1 export matr-d1 --remote --output matr-d1-backup.sql` and keep the file private (it holds
learner data).

### 10. After the first deploy: smoke checklist
- [ ] `https://admin.matrstudio.com/` while signed out redirects to `matrstudio.cloudflareaccess.com`.
- [ ] `https://api.matrstudio.com/api/admin/me` (no Access token) answers 403 `access_denied`, not 401 and not 200.
- [ ] Signed in to Access with an email that is **not** on the policy: Access refuses it.
- [ ] Sign in with the Super admin account: password, then code; the dashboard loads.
- [ ] A wrong password and a wrong code give the generic messages; five wrong codes pause sign-in.
- [ ] Response headers on the admin page include `content-security-policy` (no `unsafe-inline` for scripts),
      `strict-transport-security`, `x-robots-tag: noindex, nofollow`.
- [ ] Open Team, Roles and Audit log: the sign-in and the invite are listed.
- [ ] Invite a test admin with a limited role; confirm they only see their areas and get a 403 on others.
- [ ] Sign out; the next request to an admin route answers 401.
- [ ] Settings > Topics: add a topic, it appears in the resource and path dropdowns.

### Not verified, and residual risks (be aware)
- Nothing was run against real Cloudflare Access. The JWT code is tested with generated keys and a stubbed
  key endpoint; the first real sign-in is the real test (step 10).
- The audit log is append-only (database triggers) but not cryptographically chained. Someone with direct
  database access could still drop the table or edit the database file. Export the audit CSV regularly if you
  need an off-system copy.
- Covers and thumbnails live in the database as data URLs (150 KB each). Fine for a few hundred, but it makes
  list responses heavier; move to R2 (step 6) before the library grows.
- Reminder emails from "Nudge rules" are **stored only**: the rules save but nothing sends them yet (the screen
  says so). Library "Most opened" and "No-result searches" show as not recorded, because the learner app does
  not record opens or searches yet.
- Learner notifications for review decisions now have their own kinds; the learner site also derives the same
  decisions from the submissions list, so a learner may see both until the site stops deriving them.
