import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/** Plain SHA-256 hex digest. Used for one-use credential token hashes. */
export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Non-reversible hash of an identifier (IP, user-agent). A server-side pepper
 * prevents trivial rainbow-table reversal, and the value is never rendered.
 */
export function pepperedHash(value: string): string {
  return sha256Hex(`${env.auditHashPepper}:${value}`);
}

export function hashIp(value: string | null | undefined): string | null {
  if (!value) return null;
  return pepperedHash(value);
}

/** Cryptographically secure, URL-safe random token (default 32 bytes). */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Constant-time comparison of two hex/ASCII strings of equal length. */
export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Stable, low-cardinality per-day actor hash used only to de-duplicate views. */
export function dailyActorHash(userId: string, dayIso: string): string {
  return sha256Hex(`${env.auditHashPepper}:${userId}:${dayIso}`);
}
