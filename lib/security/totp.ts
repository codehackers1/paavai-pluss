import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Time-based One-Time Passwords for administrator MFA.
 *
 * This is a direct implementation of the published HOTP (RFC 4226) and TOTP
 * (RFC 6238) algorithms using Node's vetted HMAC primitive. It is a standard,
 * well-specified construction — no bespoke cryptography is introduced. Could be
 * swapped for a vetted library without changing call sites.
 */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TIME_STEP_SECONDS = 30;
const DEFAULT_DIGITS = 6;

export function base32Encode(input: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of input) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/g, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) throw new Error("Invalid base32 character in TOTP secret.");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** Generate a fresh, random base32 TOTP secret (20 bytes = 160 bits, RFC 4226). */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

function hotp(secret: Buffer, counter: number, digits = DEFAULT_DIGITS): string {
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", secret).update(buffer).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return (binary % 10 ** digits).toString().padStart(digits, "0");
}

/** Compute the current TOTP code for a base32 secret. */
export function generateTotp(secretBase32: string, at: number = Date.now()): string {
  const counter = Math.floor(at / 1000 / TIME_STEP_SECONDS);
  return hotp(base32Decode(secretBase32), counter);
}

/**
 * Verify a submitted TOTP code, tolerating ±`window` time steps for clock skew.
 * Uses a constant-time comparison to avoid leaking timing information.
 */
export function verifyTotp(
  secretBase32: string,
  token: string,
  window = 1,
  at: number = Date.now(),
): boolean {
  const candidate = token.trim();
  if (!/^\d{6,8}$/.test(candidate)) return false;
  let secret: Buffer;
  try {
    secret = base32Decode(secretBase32);
  } catch {
    return false;
  }
  const baseCounter = Math.floor(at / 1000 / TIME_STEP_SECONDS);
  for (let offset = -window; offset <= window; offset += 1) {
    const expected = hotp(secret, baseCounter + offset, candidate.length);
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(candidate, "utf8");
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  return false;
}

/** Build the otpauth:// URI an authenticator app consumes via QR or manual entry. */
export function buildOtpauthUri(
  secretBase32: string,
  accountName: string,
  issuer: string,
): string {
  const label = encodeURIComponent(`${issuer}:${accountName}`);
  const params = new URLSearchParams({
    secret: secretBase32,
    issuer,
    algorithm: "SHA1",
    digits: String(DEFAULT_DIGITS),
    period: String(TIME_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}
