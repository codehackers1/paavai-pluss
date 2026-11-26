# Paavai+ — Privacy

This document is the privacy contract of the platform: what data exists, what
is retained, how identity is separated from votes, and — explicitly — what
privacy could **not** be guaranteed with this architecture.

## 1. Design principle

The platform is **anonymous by default**. Browsing, reacting and voting collect
**no personal data**. A visitor is represented only by a randomly-generated
opaque token stored in an HttpOnly, SameSite=Lax cookie (`paavai_anon`); the
database stores only the peppered SHA-256 hash of that token (`visitorHash`),
which cannot be reversed into a device identity, let alone a person.

Students may **optionally** sign in to the participation portal. That account
stores name, roll number, department, year, semester, section, email and an
optional phone number, and is used only to show that student their own
participation record. It is never joined to ballots, reactions or the anonymous
visitor hash.

```
browser cookie (opaque token) ──peppered SHA-256──► visitorHash
                                                     │
   reacts (event_interests)                          │
   one credential per poll (poll_eligibility_tokens) │
                                                     ▼
                                    event_interests / poll_eligibility_tokens
                                    (hashes only — no personal data)
                                                     │
                                                     │  (both link to polls /
                                                     │   events, NOT to people)
                                                     ▼
                                    poll_ballots ──► ballot_choices
                                    (no visitor, student or user id — the
                                     privacy anchor)
```

## 2. Retained data

| Table | Contains | Notes |
| --- | --- | --- |
| `users` | email, name, scrypt hash, MFA flag + encrypted secret | **administrators** |
| `students` | name, roll number, department, year, semester, section, email, optional phone, scrypt hash | **optional student accounts** — participation portal only |
| `student_participation` | student FK, event FK, `attendedAt` | the only student↔activity link; explicit opt-in per event |
| `anonymous_visitors` | `visitorHash` (unique), `firstSeenAt`, `lastSeenAt` | one row per device seen; identifies nothing personal |
| `event_interests` | event FK, `visitorHash`, direction (INTERESTED / NOT_INTERESTED), timestamp | anonymous reaction meter; unique `(eventId, visitorHash)` gives one reaction per device (toggle) |
| `poll_eligibility_tokens` | poll FK, `visitorHash`, `tokenHash` (≠ token), issue/expiry/consumed timestamps | proves a device could/does vote; stores **no** choices; raw token never stored |
| `poll_ballots` | poll FK, `submittedAt` | **no visitor/student/user FK — this is the privacy anchor** |
| `ballot_choices` | ballot FK + option FK | anonymous by inheritance |
| `analytics_events` | type, per-day **actor hash** (non-reversible) | used only for de-duplication (e.g. event views) |
| `audit_logs` | hashed IP/user-agent, action, actor email | admin security operations only |
| `login_attempts` | identifier hash, IP hash, outcome | admin login rate limiting/forensics |
| `application_settings` | key/value preferences | admins only |

No table stores a name, roll number, email, or any personal identifier for
anonymous browsing, reactions or voting. There is **no roster requirement**:
student accounts are optional and exist only for the participation portal.
`student_participation` is the only link between a student and campus activity.

### Google Sheets mirror (optional)

When configured, identified admin/student/participation rows are mirrored to an
operator-controlled Google Sheet via Apps Script for reporting. The mirror
contains name, email, phone, roll number, department/year/semester/section,
event/hackathon participation, and event/announcement/poll metadata. It never
contains password hashes, session tokens, TOTP secrets, poll ballots, anonymous
visitor hashes, or per-device reactions. The Web App URL is treated as a secret
and is never printed in application logs. See `docs/GOOGLE-SHEETS.md`.

## 3. What the platform protects

- The **admin UI and results pages show aggregate counts only** — no voter
  identity is rendered anywhere, because none is stored.
- A poll's `resultsVisibility` policy controls when counts are shown
  (`ALWAYS`, `AFTER_VOTE`, `HIDDEN_UNTIL_CLOSE`, `ADMINS_ONLY`); raw ballots
  are never returned to any client.
- The anonymous cookie is HttpOnly and SameSite=Lax; the raw token is never
  logged, sent in the request body, or stored server-side.
- Credential tokens are hashed at rest; the plaintext token exists only in the
  voter's browser for the duration of a vote session (30-minute TTL).
- IPs/user-agents in admin logs are peppered hashes; analytics actors are
  hashed per-day and never rendered.

## 4. Protections the schema alone provides

- `poll_ballots` / `ballot_choices` carry **no** visitor/student/user reference.
- `student_participation` links a student to an event and nothing else — no
  poll, ballot, reaction or visitor hash.
- A build-time regression guard (`tests/unit/privacy-schema.test.ts`) and its
  migration counterpart fail the test suite if such a column or FK is ever
  added.
- Duplicate voting is prevented structurally (unique `(pollId, visitorHash)`
  credential; single-use compare-and-swap consumption inside a `Serializable`
  transaction).

## 5. Explicit residual risks (not claimed)

1. **Per-device voting is best-effort.** Clearing cookies, private browsing, or
   a shared machine lets the same person vote more than once. This is the
   honest trade-off of collecting no identity and is why the platform should
   not be used for legally binding ballots.
2. **Operator join at vote time.** `poll_eligibility_tokens` records which
   `visitorHash` was issued a credential *for which poll*, and when it was
   consumed. An operator with live administrative access to the database could
   correlate *"this hash's credential was consumed at 14:31"* with *"a ballot
   was submitted at 14:31"*. The admin UI never performs or presents such a
   join, and it is never surfaced in code paths outside the deployment team.
3. **Browser history / screenshots** are outside the platform's control.
4. **Full anonymity** (e.g. mixnet, blind signatures, threshold decryption)
   would change the architecture; it is documented as future work, not a
   guarantee made here.

## 6. Minimality & retention

- Only non-personal interaction scopes are stored: hashed visitor tokens and
  timestamps. No free-text visitor data is collected.
- `retention.analyticsDays` and `retention.auditDays` are configuration-backed;
  the ops team is expected to schedule a cleanup job per those values
  (documented, not silently ignored).
- `SEED_DEMO_DATA=true` creates clearly-labelled `[DEMO]` records with
  `DEMO-`-prefixed hashes; they are never installed by default.

## 7. Visitor controls

- The anonymous token is a cookie: visitors can clear it at any time, which
  resets their per-device reactions and voting scope (this is the documented
  duplicate-vote loophole above).
- The privacy policy is published at `/privacy` for every visitor.

## 8. Data processing answers (for an institutional privacy review)

- **Processor/controller:** the deploying institution controls all data; no
  third-party analytics or advertising SDKs are embedded.
- **Cross-border:** deploys wherever the institution places its PostgreSQL.
- **College-only access:** enforced at deployment level (campus VPN / edge
  allow-list), because the product deliberately collects no identity that the
  app itself could verify.
- **Export:** administrators can export analytics datasets (CSV); ballots are
  intentionally not identity-bearing and are not exported per-visitor, since
  no visitor identity exists to join them to.