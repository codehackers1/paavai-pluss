import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";
import { sha256Hex } from "@/lib/security/hash";

/**
 * Login throttling. Attempts are persisted so the limit is shared across all
 * server instances (unlike an in-memory counter). Failures are counted per
 * identifier and per IP inside a rolling window.
 */

export function identifierHash(email: string): string {
  return sha256Hex(email.trim().toLowerCase());
}

export interface RateLimitState {
  limited: boolean;
  failures: number;
  limit: number;
  windowMinutes: number;
}

export async function getLoginRateLimitState(
  idHash: string,
  ipHash: string | null,
): Promise<RateLimitState> {
  const since = new Date(Date.now() - env.authWindowMinutes * 60_000);
  const orConditions: Array<Record<string, unknown>> = [{ identifierHash: idHash }];
  if (ipHash) orConditions.push({ ipHash });

  const failures = await prisma.loginAttempt.count({
    where: {
      succeeded: false,
      createdAt: { gte: since },
      OR: orConditions,
    },
  });

  return {
    limited: failures >= env.authMaxAttempts,
    failures,
    limit: env.authMaxAttempts,
    windowMinutes: env.authWindowMinutes,
  };
}

export async function recordLoginAttempt(
  idHash: string,
  ipHash: string | null,
  succeeded: boolean,
): Promise<void> {
  await prisma.loginAttempt.create({
    data: { identifierHash: idHash, ipHash, succeeded },
  });
}

/** Clear failure history after a successful, fully-verified login. */
export async function clearLoginFailures(idHash: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({
    where: { identifierHash: idHash, succeeded: false },
  });
}

/**
 * Best-effort in-process throttle for non-auth endpoints (registration, voting
 * pre-checks). Documented as defence-in-depth only: it is per-instance and
 * therefore not authoritative behind multiple instances. The platform or
 * reverse proxy must enforce edge rate limiting (see SECURITY.md).
 */
const buckets = new Map<string, number[]>();

export function inProcessThrottle(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): { allowed: boolean; retryAfterMs: number } {
  const timestamps = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= limit) {
    const oldest = timestamps[0];
    buckets.set(key, timestamps);
    return { allowed: false, retryAfterMs: Math.max(0, windowMs - (now - oldest)) };
  }
  timestamps.push(now);
  buckets.set(key, timestamps);
  return { allowed: true, retryAfterMs: 0 };
}

/** Test-only helper to reset the in-process throttle state. */
export function __resetInProcessThrottle(): void {
  buckets.clear();
}
