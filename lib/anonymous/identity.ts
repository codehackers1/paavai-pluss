import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { randomToken, sha256Hex } from "@/lib/security/hash";

/**
 * Anonymous visitor identity.
 *
 * The student-facing platform requires no account. Each browser receives one
 * random, opaque token stored in an HttpOnly, SameSite=Lax cookie. Only the
 * peppered SHA-256 hash of that token is ever persisted (`visitorHash`), so the
 * database contains nothing that could be reversed into a device identity —
 * zero personal data is collected to browse, react, or vote.
 *
 * The cookie is needed:
 *  * once per device to scope "Interested / Not Interested" reactions, and
 *  * to allocate at most one vote per poll per device.
 *
 * Honest limitations (documented in docs/PRIVACY.md): this is best-effort
 * per-device de-duplication. Clearing cookies, private browsing, or a shared
 * machine can all circumvent it — an unavoidable consequence of collecting no
 * identity. The platform should be served only to the campus community and is
 * not a substitute for a verified ballot.
 */

export const ANON_COOKIE_NAME = "paavai_anon";

/** base64url encoding of a 32-byte random token (no padding). */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const ANON_COOKIE_MAX_AGE = 60 * 60 * 24 * 400; // ~400 days

export function isValidVisitorToken(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

/** Mint a fresh anonymous token (43-char base64url). */
export function mintVisitorToken(): string {
  return randomToken(32);
}

/** Non-reversible, peppered hash of the raw token — the only stored value. */
export function visitorHash(token: string): string {
  return sha256Hex(`${env.visitorHashPepper}:${token}`);
}

export function visitorCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.isProduction,
    path: "/",
    maxAge: ANON_COOKIE_MAX_AGE,
  };
}

/**
 * Read the raw anonymous token from the request cookie store. Usable in server
 * components, server actions and route handlers. Returns null when absent.
 */
export async function readVisitorToken(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(ANON_COOKIE_NAME)?.value ?? null;
  return token && isValidVisitorToken(token) ? token : null;
}

/**
 * Resolve the visitor hash for the current request without any side effect —
 * perfect for server components that want to pre-render per-device state
 * (e.g. "You voted") when the cookie already exists.
 */
export async function resolveVisitorHash(): Promise<string | null> {
  const token = await readVisitorToken();
  return token ? visitorHash(token) : null;
}