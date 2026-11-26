import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

/**
 * Password hashing using Node's built-in scrypt KDF.
 *
 * Rationale (see docs/SECURITY.md): scrypt is a vetted, memory-hard key
 * derivation function available in the Node standard library, which removes a
 * native build dependency while fully satisfying "no custom password hashing".
 * Argon2id is documented as the recommended upgrade path and is a drop-in
 * change to this module's two functions.
 *
 * Stored format:  scrypt$N$r$p$keylen$saltB64$hashB64
 */

const N = 2 ** 15; // CPU/memory cost (32768)
const R = 8; // block size
const P = 1; // parallelisation
const KEYLEN = 64;
const SALT_LENGTH = 16;
const MAXMEM = 128 * 1024 * 1024;

async function derive(
  password: string,
  salt: Buffer,
  n: number,
  r: number,
  p: number,
  keylen: number,
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    scryptCallback(
      password.normalize("NFKC"),
      salt,
      keylen,
      { N: n, r, p, maxmem: MAXMEM },
      (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey);
      },
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const hash = await derive(password, salt, N, R, P, KEYLEN);
  return [
    "scrypt",
    N.toString(),
    R.toString(),
    P.toString(),
    KEYLEN.toString(),
    salt.toString("base64"),
    hash.toString("base64"),
  ].join("$");
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  try {
    const parts = stored.split("$");
    if (parts.length !== 7 || parts[0] !== "scrypt") return false;
    const [, nStr, rStr, pStr, keylenStr, saltB64, hashB64] = parts as [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    const salt = Buffer.from(saltB64, "base64");
    const expected = Buffer.from(hashB64, "base64");
    const actual = await derive(
      password,
      salt,
      Number(nStr),
      Number(rStr),
      Number(pStr),
      Number(keylenStr),
    );
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

const MIN_PASSWORD_LENGTH = 12;

export interface PasswordPolicyResult {
  valid: boolean;
  errors: string[];
}

export function checkPasswordPolicy(password: string): PasswordPolicyResult {
  const errors: string[] = [];
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }
  if (!/[a-z]/.test(password)) errors.push("Password must include a lowercase letter.");
  if (!/[A-Z]/.test(password)) errors.push("Password must include an uppercase letter.");
  if (!/[0-9]/.test(password)) errors.push("Password must include a number.");
  if (!/[^A-Za-z0-9]/.test(password)) errors.push("Password must include a symbol.");
  return { valid: errors.length === 0, errors };
}

export { MIN_PASSWORD_LENGTH };
