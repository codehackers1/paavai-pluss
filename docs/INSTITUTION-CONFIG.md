# Paavai+ — Institution configuration (go-live checklist)

Paavai+ is delivered as a single-tenant platform. Before launch, the
institution must supply the values below. Where a value depends on the
institution, the provided `.env.example` carries a **placeholder** — a
placeholder is never a real answer.

## 1. Institutional identity (required)

| `.env` key | What it is | Who provides it |
| --- | --- | --- |
| `NEXT_PUBLIC_COLLEGE_NAME` | Full college name shown in headers/footers | Registrar/communications |
| `NEXT_PUBLIC_COLLEGE_SHORT_NAME` | Short display name (navbar/brand) | Registrar/communications |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Support contact on public pages | IT helpdesk |
| `APP_TIMEZONE` | IANA zone for all poll/event boundaries (e.g. `Asia/Kolkata`) | Operations |

## 2. Access model (anonymous by default; optional student accounts)

Browsing, reacting and voting collect **no accounts and no personal data**;
they work anonymously, scoped by a per-device cookie hash. Students may
optionally sign in to the participation portal, which stores the details needed
to show that student their own event and hackathon record. There is still no
roster requirement and no eligibility tracking for anonymous voting.

Because the app cannot verify who a visitor is, **college-only access is a
deployment-level control**. One of these must be chosen before launch:

- [ ] Serve the platform only on the campus LAN/eduroam network, **or**
- [ ] Put it behind the institution's VPN / SSO edge proxy (SAML/OIDC at the
      reverse proxy, not inside the app), **or**
- [ ] Restrict by reverse-proxy allow-list (IP/network ranges of campus
      buildings or residences).

If institutional SSO (SAML/OIDC) is available later, it can be integrated at
the edge (recommended, keeps the app anonymous internally) or by replacing
the admin sign-in only — students never need an IdP assertion for the
anonymous experience.

## 3. Anonymous identity (required reading)

| Item | Why |
| --- | --- |
| `VISITOR_HASH_PEPPER` | A **second**, distinct random pepper (never reuse `AUDIT_HASH_PEPPER`). It hashes visitor cookies into `visitorHash`. Keep it secret and **stable** — rotating it makes every returning device appear new (all "already voted" scopes reset). |
| Ballot caveat | Per-device voting is best-effort (clearing cookies / private mode / shared machines). For high-stakes decisions, consider a verified (identity-based) ballot separately. |

## 4. Administrators

- [ ] Set `SEED_ADMIN_EMAIL`, a strong `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME`.
- [ ] Run `npm run prisma:seed` once (ADMIN role + administrator).
- [ ] Set `SETTINGS_ENCRYPTION_KEY` **before** enrolling admin TOTP MFA.
- [ ] Create additional administrators through the database/seed only — the app
      has no in-app admin provisioning UI.

## 5. Polls

- Set sensible defaults in Settings: `poll.defaults.resultsVisibility`,
  `poll.defaults.durationDays`.
- Every poll time is interpreted **in `APP_TIMEZONE`** — communicate this to
  students to avoid boundary confusion.
- Choose the results-visibility policy per poll (`ALWAYS`, `AFTER_VOTE`,
  `HIDDEN_UNTIL_CLOSE`, `ADMINS_ONLY`). Remember: every visitor is eligible to
  vote; visibility controls only *when* counts are shown.

## 6. Optional integrations

| Integration | Env keys | Status in this build |
| --- | --- | --- |
| Transactional email (announcement delivery) | `EMAIL_PROVIDER`, `EMAIL_FROM`, `RESEND_API_KEY` | Wiring present; **disabled when blank**; delivery queue is a future worker. |
| Managed Postgres | `DATABASE_URL` | Required. |
| Object storage for event images | — (only `imageUrl` link stored today) | Not implemented — use external URLs. |

## 7. Pre-launch smoke test (against real infra)

1. `npm ci && npm run build` and `npm run typecheck`.
2. Provision Postgres; set `DATABASE_URL`; `npx prisma migrate deploy`.
3. Seed; create one real administrator.
4. From a clean browser: browse events → react on an event meter (refresh shows
   the count, the same reaction toggles off) → view an open poll → vote → see
   results per policy → confirm a second vote attempt is rejected.
5. Verify privacy invariants directly:
   - `SELECT * FROM poll_ballots;` — expect no visitor/student/user column.
   - `SELECT * FROM anonymous_visitors;` — expect only opaque hashes + times.
6. Run `npm run test:integration` with `TEST_DATABASE_URL` pointed at a scratch
   database, and `npm run test:e2e` against the running app.
7. Confirm the college-only access control (VPN/allow-list) is effective by
   attempting access from outside the permitted network before launch.