# Paavai+ — Security

This document describes the security model of Paavai+ and how to operate it
hardened. It is written for administrators and the deployment team, and it is
honest about what is and is not provided.

## 1. Threat model

Trust boundaries:

- **The college (deployment operator)** is trusted with the platform's data and
  configuration. Poll *results* are aggregate counts; ballot contents are
  stored, but ballot rows carry **no identity** (see `docs/PRIVACY.md`).
- **Administrators** are authenticated accounts. Every privileged action is
  permission-checked and audit-logged.
- **Students** are optional authenticated accounts. They can read only their own
  profile and participation record; they never receive admin permissions and
  cannot read another student's record.
- **Anonymous visitors** are fully untrusted. They can browse, react, and vote
  on anything published; the abuse surface is limited to duplicate reactions /
  votes (best-effort, documented) and abuse of the anonymous identity cookie.

## 2. Authentication & sessions (administrators and students)

- **Passwords**: hashed with Node's built-in **scrypt** (`lib/security/passwords.ts`).
  Stored format `scrypt$N$r$p$keylen$salt$hash`; verified with constant-time
  comparison. **Upgrade path**: replace the two functions with an Argon2id
  wrapper (e.g. `argon2` npm package) — nothing else changes. Password policy:
  ≥12 chars, upper+lower+digit+symbol.
- **Student accounts**: a separate `students` table and `/student/login` flow.
  The JWT carries `userType: "STUDENT"` with no admin permissions; the route
  guard only permits the student portal and redirects students away from
  `/admin`.
- **Sessions**: next-auth v5 JWT sessions signed with `AUTH_SECRET`. Every
  login failure/success is AUDIT-logged and stored in `login_attempts`.
- **Revocation**: the session embeds the user's `sessionVersion`. Changing the
  password or suspending a user increments it, invalidating all of their
  sessions server-side (DB-backed revocation on top of the stateless JWT).
- **MFA**: optional TOTP for administrators (`lib/security/totp.ts`) — a
  direct implementation of RFC 4226/6238 over Node's HMAC. Secrets are stored
  **AES-256-GCM encrypted** with `SETTINGS_ENCRYPTION_KEY`
  (`lib/security/encryption.ts`). MFA is only available when the key is set.
- **Login rate limiting**: per-identifier + per-IP window counters
  (`lib/security/rate-limit.ts`, tuned by `AUTH_MAX_ATTEMPTS` /
  `AUTH_WINDOW_MINUTES`).

## 3. Authorization (permissions, not roles)

All checks use explicit permission strings (`lib/auth/permissions.ts`):

- `middleware.ts` protects `/admin` with `ADMIN_AREA_PERMISSIONS` — a UX guard.
- **Server actions and API routes re-check the specific permission** — this is
  the real authorization boundary. Removing a permission or role in the
  database changes access without a code deploy.
- Exactly one administrator role is seeded: `ADMIN` (all permissions). Student
  accounts are a separate identity type with no permissions and no admin role;
  they are created by the seed or by an administrator, not by a public
  `/register` route.

## 4. Voting integrity (anonymous model)

- Any visitor may vote on an open poll via a poll-scoped, one-use credential
  (30-minute TTL) issued per `(pollId, visitorHash)`. Only the token's SHA-256
  hash is stored; the raw credential is never logged.
- Consumption is a compare-and-swap (`consumedAt: null`) inside a
  **`Serializable` transaction**: concurrent submissions cannot both succeed.
- A unique `(pollId, visitorHash)` index guarantees at most one credential per
  device per poll even if application logic regresses.
- Ballots are stored without any visitor/student/user reference; the
  schema-level privacy guard test (`tests/unit/privacy-schema.test.ts`) fails
  the build if that invariant regresses.
- **Documented limitation**: per-device de-duplication is best-effort (cookie
  clearing / private mode / shared machines). See `docs/PRIVACY.md` § 5.

## 5. Data at rest & in logs

- TOTP secrets are encrypted at rest.
- Student participation is stored only in `student_participation` (student,
  event, timestamp). It is never joined to ballots, reactions or visitor hashes.
- Audit logs record **hashed** IPs and user agents (peppered SHA-256), never
  plaintext identifiers beyond email addresses of admin actors.
- Anonymous visitor hashes use a **dedicated pepper** (`VISITOR_HASH_PEPPER`),
  distinct from the audit pepper. Keep it secret and **stable** — rotating it
  invalidates existing visitor scopes (devices would appear new).
- `login_attempts` stores an identifier hash, not the identifier itself.
- The retention settings (`retention.analyticsDays`, `retention.auditDays`)
  are surfaced in Settings and are enacted operationally until a scheduled job
  is configured.
- The optional Google Sheets mirror uses a shared secret
  (`GOOGLE_SHEETS_SHARED_SECRET` / Apps Script `SHEETS_SHARED_SECRET`) and the
  Web App URL itself is a capability token: do not commit `.env`, and do not
  publish the URL. The script must be deployed as **Execute as: Me**,
  **Who has access: Anyone** so it can be called server-to-server. See
  `docs/GOOGLE-SHEETS.md`.

## 6. App-level hardening

- Validation is centralised in Zod schemas shared by actions, API routes, and
  forms — no "two sources of truth".
- Anonymous identity is an HttpOnly, SameSite=Lax cookie; validator functions
  reject malformed tokens (`lib/anonymous/identity.ts`), and the voting
  service rejects malformed credentials at the door.
- CSV export neutralises spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`)
  by prefixing dangerous leading characters (`lib/csv.ts`).
- Rate-limited admin login; every privileged action is audit-logged.
- All pages that touch data are `force-dynamic`; the build is DB-independent.

## 7. Go-live checklist (secrets & config)

| Item | Required |
| --- | --- |
| `AUTH_SECRET` | 32 random bytes (base64), never the `.env.example` placeholder |
| `SETTINGS_ENCRYPTION_KEY` | 32-byte base64 key **before** enrolling admin MFA |
| `AUDIT_HASH_PEPPER` | random high-entropy value, rotated rarely, holdout on loss |
| `VISITOR_HASH_PEPPER` | a second, distinct random value; do **not** rotate casually |
| `DATABASE_URL` | managed Postgres, least-privilege user, TLS |
| Network | DB only reachable from the app runtime; no public exposure |
| College-only access | edge enforcement (VPN / allow-list) — see `docs/PRIVACY.md` § 8 |
| Backups | scheduled, tested-restore (Postgres) |
| Secrets | external secret store or CI-managed; never commit `.env` |

## 8. What is intentionally NOT claimed

- No claim of cryptographic unlinkability for ballots against an operator who
  can join `poll_eligibility_tokens` at vote time (see `docs/PRIVACY.md`).
- No claim that student participation is anonymous — it is explicitly
  identified and visible to that student and to administrators.
- No claim of per-device vote uniqueness beyond best-effort cookie scoping.
- No claim of having been penetration-tested or audited.
- E2E/integration/vuln tooling is provided, but this environment had no
  running PostgreSQL or deployed app, so those suites were **not** executed.