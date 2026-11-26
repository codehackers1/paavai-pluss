import { env } from "@/lib/env";
import { setDefaultResultOrder } from "node:dns";

// Google's endpoint advertises IPv6 first, but this machine intermittently
// times out connecting to it. Prefer IPv4 for these server-to-server calls.
try {
  setDefaultResultOrder("ipv4first");
} catch {
  // Older Node versions may not expose this helper; ignore.
}

/**
 * Google Sheets transport (Google Apps Script Web App).
 *
 * The site keeps PostgreSQL as its source of truth. This module mirrors rows
 * into a Google Sheet for reporting, without ever blocking or failing a user
 * action: every helper below resolves to a result object and never throws into
 * the caller's request path.
 *
 * Contract expected from the Apps Script Web App (see
 * `docs/google-sheets-apps-script.gs`):
 *
 *   POST { "action": "upsert", "sheet": "Students",
 *          "key": "STUDENT:<uuid>", "row": { "Name": "…" } }
 *   POST { "action": "batch", "sheet": "Events",
 *          "rows": [ { "_key": "EVENT:<uuid>", … } ] }
 *   POST { "action": "ping" }
 *   → { "ok": true, "updated": 1, "appended": 0 }
 *
 * The Web App must be deployed with "Who has access: Anyone", otherwise Google
 * answers with a sign-in redirect and the payload is not written.
 */

export type SheetCell = string | number | boolean | Date | null | undefined;
export type SheetRow = { _key?: string } & Record<string, SheetCell>;

export type SheetAction = "upsert" | "append" | "batch" | "ping";

export interface SheetRequest {
  action: SheetAction;
  sheet?: string;
  key?: string;
  row?: SheetRow;
  rows?: SheetRow[];
}

export interface SheetResult {
  ok: boolean;
  /** True when the integration is disabled or not configured. */
  skipped?: boolean;
  status?: number;
  updated?: number;
  appended?: number;
  error?: string;
  /** Actionable hint for the operator (never contains the URL). */
  hint?: string;
}

// Apps Script Web Apps can take >10s on a cold start; allow enough time before
// treating the request as a network failure.
const REQUEST_TIMEOUT_MS = 30_000;
const BATCH_SIZE = 200;
const MAX_ATTEMPTS = 5;

export function isGoogleSheetsConfigured(): boolean {
  return env.googleSheetsSyncEnabled && Boolean(env.googleSheetsWebhookUrl);
}

export function describeGoogleSheetsConfig(): string {
  if (!env.googleSheetsSyncEnabled) return "disabled (GOOGLE_SHEETS_SYNC_ENABLED=false)";
  if (!env.googleSheetsWebhookUrl) return "missing GOOGLE_SHEETS_WEBHOOK_URL";
  return "configured";
}

/** Never log the full Web App URL — it is a capability token. */
function maskUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const tail = parsed.pathname.slice(-6);
    return `${parsed.host}/…/${tail}`;
  } catch {
    return "invalid-url";
  }
}

function assertWebhookUrl(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("GOOGLE_SHEETS_WEBHOOK_URL is not a valid URL.");
  }
  const localHost =
    parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  const localHttp = localHost && parsed.protocol === "http:";
  if (
    localHttp &&
    process.env.GOOGLE_SHEETS_ALLOW_LOCALHOST === "true"
  ) {
    // Explicit opt-in for a local mock endpoint in tests. Never enable in
    // production; the flag is absent from .env/.env.example.
    return parsed.toString();
  }
  if (parsed.protocol !== "https:") {
    throw new Error("GOOGLE_SHEETS_WEBHOOK_URL must use https.");
  }
  if (!/^script\.google\.com$/i.test(parsed.hostname)) {
    throw new Error(
      "GOOGLE_SHEETS_WEBHOOK_URL must be a script.google.com Apps Script URL.",
    );
  }
  return parsed.toString();
}

function normaliseRows(rows: SheetRow[]): SheetRow[] {
  return rows.map((row) => {
    const clean: SheetRow = {};
    for (const [key, value] of Object.entries(row)) {
      if (value === undefined) continue;
      clean[key] =
        value instanceof Date ? value.toISOString() : (value as SheetCell);
    }
    return clean;
  });
}

async function postOnce(url: string, request: SheetRequest): Promise<SheetResult> {
  const body: Record<string, unknown> = { ...request };
  const secret = env.googleSheetsSharedSecret;
  if (secret) body.secret = secret;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      redirect: "follow",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      error: `network error: ${message}`,
      hint: "Check the Web App URL and that script.google.com is reachable.",
    };
  }

  const text = await response.text();
  const contentType = response.headers.get("content-type") ?? "";

  // A restricted deployment answers with a Google sign-in page (HTML).
  if (
    contentType.includes("text/html") ||
    text.trimStart().startsWith("<")
  ) {
    return {
      ok: false,
      status: response.status,
      error: "Google returned an HTML page instead of JSON.",
      hint:
        'The Web App is not public. In Apps Script: Deploy → Manage deployments → Edit → "Who has access: Anyone", then redeploy and update GOOGLE_SHEETS_WEBHOOK_URL.',
    };
  }

  let payload: unknown = null;
  try {
    payload = JSON.parse(text);
  } catch {
    return {
      ok: false,
      status: response.status,
      error: `unexpected response (${response.status}): ${text.slice(0, 180)}`,
    };
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : `HTTP ${response.status}`;
    return { ok: false, status: response.status, error: message };
  }

  const responseObject =
    payload && typeof payload === "object"
      ? (payload as {
          ok?: unknown;
          success?: unknown;
          error?: unknown;
          updated?: number;
          appended?: number;
        })
      : null;

  // The supplied Web App replies with { success: true } rather than { ok: true }.
  // Accept both shapes, but never treat an explicit false as success.
  if (responseObject?.ok === false || responseObject?.success === false) {
    return {
      ok: false,
      status: response.status,
      error: String(responseObject.error ?? "Apps Script rejected the request."),
    };
  }

  const parsed = responseObject ?? {};

  return {
    ok: true,
    status: response.status,
    updated: typeof parsed.updated === "number" ? parsed.updated : undefined,
    appended: typeof parsed.appended === "number" ? parsed.appended : undefined,
  };
}

function shouldRetry(result: SheetResult): boolean {
  if (result.ok) return false;
  if (result.status === 429) return true;
  if (result.status && result.status >= 500) return true;
  return typeof result.status === "undefined";
}

/** Low-level request with bounded retries. Never throws. */
export async function sendToGoogleSheets(
  request: SheetRequest,
): Promise<SheetResult> {
  if (!env.googleSheetsSyncEnabled) {
    return { ok: false, skipped: true, error: "Google Sheets sync is disabled." };
  }
  const rawUrl = env.googleSheetsWebhookUrl;
  if (!rawUrl) {
    return {
      ok: false,
      skipped: true,
      error: "GOOGLE_SHEETS_WEBHOOK_URL is not configured.",
    };
  }

  let url: string;
  try {
    url = assertWebhookUrl(rawUrl);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }

  let last: SheetResult = { ok: false, error: "not attempted" };
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    last = await postOnce(url, request);
    if (last.ok || !shouldRetry(last)) break;
    if (attempt < MAX_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, 800 * 2 ** (attempt - 1)));
    }
  }

  if (!last.ok) {
    console.warn(
      `[google-sheets] ${request.action} ${request.sheet ?? ""} failed via ${maskUrl(url)}: ${last.error ?? "unknown error"}`,
    );
  }
  return last;
}

/** Upsert a single row into a tab. `_key` makes the operation idempotent. */
export async function upsertSheetRow(
  sheet: string,
  key: string,
  row: SheetRow,
): Promise<SheetResult> {
  return sendToGoogleSheets({
    action: "upsert",
    sheet,
    key,
    row: normaliseRows([{ _key: key, ...row }])[0]!,
  });
}

/** Append a row (no deduplication). Prefer `upsertSheetRow` for entities. */
export async function appendSheetRow(
  sheet: string,
  row: SheetRow,
): Promise<SheetResult> {
  return sendToGoogleSheets({
    action: "append",
    sheet,
    row: normaliseRows([row])[0]!,
  });
}

/** Upsert many rows in batched requests. */
export async function upsertSheetRows(
  sheet: string,
  rows: SheetRow[],
): Promise<SheetResult> {
  const normalised = normaliseRows(rows);
  let updated = 0;
  let appended = 0;
  for (let i = 0; i < normalised.length; i += BATCH_SIZE) {
    const chunk = normalised.slice(i, i + BATCH_SIZE);
    const result = await sendToGoogleSheets({
      action: "batch",
      sheet,
      rows: chunk,
    });
    if (!result.ok) return { ...result, updated, appended };
    updated += result.updated ?? 0;
    appended += result.appended ?? 0;
  }
  return { ok: true, updated, appended };
}

/** Connectivity check used by `npm run sheets:check` and the backfill script. */
export async function pingGoogleSheets(): Promise<SheetResult> {
  return sendToGoogleSheets({ action: "ping" });
}
