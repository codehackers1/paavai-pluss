# Google Sheets integration

Paavai+ mirrors its data into a Google Sheet through a Google Apps Script Web
App. PostgreSQL remains the source of truth; the sheet is a reporting mirror.
A Sheets outage can never block, slow down or fail a sign-in, registration,
participation or admin action.

## Tabs written

| Tab | What is stored |
| --- | --- |
| `Admins` | Administrator id, name, email, status, roles, MFA flag, last login, created date |
| `Students` | Student id, name, roll number, email, phone, department, year, semester, section, status, event/hackathon totals, last participation, last login |
| `Events` | Every event: title, slug, category, hackathon flag, status, location, start/end times, capacity, interest count, participating-student count, summary, description |
| `Hackathons` | The `WORKSHOP` category events, with participation counts |
| `Announcements` | Title, slug, priority, status, publish/expiry times, author, body |
| `Participation` | One row per registration state: student details, event details, hackathon flag, registered time, `ACTIVE` / `REMOVED`. Every join creates a new row; leaving appends a `REMOVED` row for that registration |
| `Polls` | Title, status, window, options, ballot count, results visibility |

Rows carry a hidden-ish first column `_key` (for example `STUDENT:<uuid>`).
The Apps Script upserts by `_key`, so re-running the sync updates rows instead
of creating duplicates. `_syncedAt` is maintained by the script.

## 1. Install the Apps Script

1. Open the target Google Sheet → **Extensions → Apps Script**.
2. Replace `Code.gs` with [`docs/google-sheets-apps-script.gs`](./google-sheets-apps-script.gs).
   If your current script only appends date/time rows, use the shorter
   [`docs/google-sheets-apps-script-simple.gs`](./google-sheets-apps-script-simple.gs)
   instead — it creates the proper tabs and columns.
3. **Project Settings → Script properties**:
   - `SHEETS_SHARED_SECRET` — optional but recommended. Copy the value of
     `GOOGLE_SHEETS_SHARED_SECRET` from `.env`.
   - `SPREADSHEET_ID` — only for a standalone script (not sheet-bound).
4. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** ← required
5. Authorise the script and copy the `/exec` URL.

> **Important:** “Anyone with a Google account” is not enough. The site calls
> the endpoint server-to-server with no Google session, and Google answers with
> a sign-in redirect instead of running `doPost`.

## 2. Configure the site

In `.env`:

```bash
GOOGLE_SHEETS_WEBHOOK_URL="https://script.google.com/macros/s/…/exec"
GOOGLE_SHEETS_SHARED_SECRET="same-value-as-SHEETS_SHARED_SECRET"
GOOGLE_SHEETS_SYNC_ENABLED="true"
```

Restart the web server after changing `.env`.

## 3. Check and backfill

```bash
npm run sheets:check     # connectivity + secret check
npm run sheets:sync      # push every current row
npm run sheets:dry-run   # print tabs/headers without network calls
```

`npm run sheets:sync -- --only=students,events` limits the run to specific tabs.
The sync is idempotent — run it as often as needed.

## 4. Automatic writes

These actions queue a background upsert (the response is never delayed):

| Action | Tabs updated |
| --- | --- |
| Event created / edited / published / scheduled / cancelled / archived | `Events`, plus `Hackathons` when category is `WORKSHOP` |
| Announcement created / edited / published / archived | `Announcements` |
| Poll created / edited / published / closed / archived | `Polls` |
| Student marks **“I’m participating”** | New `Participation` row (`ACTIVE`) + `Students` totals |
| Student removes participation | New `Participation` row (`REMOVED`) + `Students` totals |
| Student account created by the seed | `Students` |
| Administrator account created by the seed | `Admins` |

Anonymous reactions, poll ballots and visitor hashes are **never** sent to the
sheet. Password hashes, tokens and secrets are never sent either.

Public self-registration does not exist in Paavai+ (student accounts are
provisioned by the administration). The identified "registration" flow students
use is event participation, which is what the live hook mirrors.

## Error handling

- Every request has a 10 second timeout and up to 3 attempts (network errors,
  HTTP 429 and 5xx are retried with backoff).
- Failures are logged as `[google-sheets] …` and never thrown into a request.
- When the endpoint returns HTML (restricted deployment), the log explains that
  the Web App must be redeployed with access **Anyone**.
- The full Web App URL is never printed in logs — it is a capability token.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Google returned an HTML page instead of JSON` | Redeploy with **Who has access: Anyone** |
| `Unauthorized: bad shared secret` | Make `SHEETS_SHARED_SECRET` and `GOOGLE_SHEETS_SHARED_SECRET` identical |
| `No spreadsheet` | Bind the script to a sheet or set `SPREADSHEET_ID` |
| `Invalid sheet name` | Tab names must be letters, numbers, spaces, `_` or `-` |
| Rows duplicated | The tab was created by an older script without `_key`; clear it and run `npm run sheets:sync` once |
| Changes not appearing | `GOOGLE_SHEETS_SYNC_ENABLED` must be `true`, and the server restarted |
