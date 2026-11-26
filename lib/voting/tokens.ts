import { randomToken, sha256Hex } from "@/lib/security/hash";

/**
 * Poll-scoped, one-use eligibility credentials.
 *
 * Design (see docs/PRIVACY.md):
 *  - Any anonymous visitor may obtain a credential once per open poll,
 *    identified only by the peppered hash of their device cookie.
 *  - The server mints a high-entropy random token and stores ONLY its SHA-256
 *    hash (`tokenHash`). The raw token is returned once, to the browser.
 *  - Submitting a ballot consumes the credential atomically inside a
 *    transaction, which guarantees at most one ballot per credential even under
 *    concurrent requests (enforced also by a unique constraint).
 *  - The credential is scoped to a single poll and one device, but contains no
 *    device identifier itself, so a leaked ballot cannot be traced to a voter
 *    through the ballot table.
 *
 * NOT claimed: cryptographic unlinkability against an operator who can join the
 * `poll_eligibility_tokens` table at vote time. Residual risk is documented.
 */

export const ELIGIBILITY_TOKEN_TTL_MINUTES = 30;

/** base64url of 32 random bytes is always 43 characters. */
export const CREDENTIAL_LENGTH = 43;

export interface IssuedCredential {
  token: string;
  tokenHash: string;
  expiresAt: Date;
}

export function issueCredential(
  now: Date = new Date(),
  ttlMinutes: number = ELIGIBILITY_TOKEN_TTL_MINUTES,
): IssuedCredential {
  const token = randomToken(32);
  return {
    token,
    tokenHash: hashCredential(token),
    expiresAt: new Date(now.getTime() + ttlMinutes * 60_000),
  };
}

export function hashCredential(token: string): string {
  return sha256Hex(token);
}

export function isValidCredentialFormat(token: string): boolean {
  return new RegExp(`^[A-Za-z0-9_-]{${CREDENTIAL_LENGTH}}$`).test(token);
}
