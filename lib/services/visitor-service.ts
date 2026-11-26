import { cookies } from "next/headers";
import { prisma } from "@/lib/db/client";
import {
  ANON_COOKIE_NAME,
  isValidVisitorToken,
  mintVisitorToken,
  visitorCookieOptions,
  visitorHash,
} from "@/lib/anonymous/identity";

/**
 * VisitorService — persistence for anonymous visitor records.
 *
 * `visitorHash` is a peppered SHA-256 of an opaque browser token (see
 * lib/anonymous/identity.ts). Storing only the hash means the record carries no
 * recoverable identity; it exists to scope reactions and one-vote-per-poll and
 * to measure reach.
 */

/** Upsert a visitor record and refresh its last-seen time. */
export async function touchVisitor(visitorHash: string): Promise<void> {
  const now = new Date();
  await prisma.anonymousVisitor.upsert({
    where: { visitorHash },
    create: { visitorHash, firstSeenAt: now, lastSeenAt: now },
    update: { lastSeenAt: now },
  });
}

/**
 * Ensure the current request has a valid anonymous token cookie, minting one
 * when missing, and return its non-reversible hash. Must only be called from
 * route handlers and server actions (it mutates the cookie store).
 */
export async function ensureVisitor(): Promise<string> {
  const store = await cookies();
  const existing = store.get(ANON_COOKIE_NAME)?.value ?? null;
  if (existing && isValidVisitorToken(existing)) {
    const hash = visitorHash(existing);
    await touchVisitor(hash);
    return hash;
  }

  const token = mintVisitorToken();
  store.set(ANON_COOKIE_NAME, token, visitorCookieOptions());
  const hash = visitorHash(token);
  await touchVisitor(hash);
  return hash;
}

export async function countVisitors(): Promise<number> {
  return prisma.anonymousVisitor.count();
}

export async function countVisitorsSince(since: Date): Promise<number> {
  return prisma.anonymousVisitor.count({
    where: { lastSeenAt: { gte: since } },
  });
}

/** Unique visitor hashes that reacted to any of the given events. */
export async function distinctReactionVisitors(
  eventIds: string[],
): Promise<number> {
  if (eventIds.length === 0) return 0;
  const rows = await prisma.eventInterest.findMany({
    where: { eventId: { in: eventIds } },
    distinct: ["visitorHash"],
    select: { visitorHash: true },
  });
  return rows.length;
}