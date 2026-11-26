import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Integration tests for the anonymous voting flow against a REAL PostgreSQL
 * database.
 *
 * These are intentionally skipped unless TEST_DATABASE_URL is provided, so that
 * `npm test` remains green in environments without infrastructure. They are NOT
 * claimed to have been executed unless you run them with a live database:
 *
 *   1. Create a scratch database.
 *   2. Set TEST_DATABASE_URL to it (see .env.example).
 *   3. `npx prisma migrate deploy`
 *   4. `npm run test:integration`
 *
 * The scenarios pinned here are the product privacy core:
 *   - a visitor (identified only by a peppered hash) can vote once per poll;
 *   - replaying the same credential is rejected; a second credential for the
 *     same visitor is rejected;
 *   - the stored ballot carries no visitor/user identifier.
 */

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const describeDb = testDatabaseUrl ? describe : describe.skip;

// Imported lazily so the module graph (and Prisma client) is only touched when
// a database is actually configured.
describeDb("anonymous voting flow (database-backed)", () => {
  let prisma: typeof import("@/lib/db/client")["prisma"];
  let submitBallot: typeof import("@/lib/services/voting-service")["submitBallot"];
  let issueEligibilityCredential: typeof import("@/lib/services/voting-service")["issueEligibilityCredential"];
  let hasVisitorVoted: typeof import("@/lib/services/voting-service")["hasVisitorVoted"];

  let pollId: string;
  let optionIds: string[];
  let adminUserId: string;

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl;
    ({ prisma } = await import("@/lib/db/client"));
    ({ submitBallot, issueEligibilityCredential, hasVisitorVoted } = await import(
      "@/lib/services/voting-service"
    ));

    const admin = await prisma.user.create({
      data: {
        email: `it-admin-${Date.now()}@example.test`,
        name: "IT Admin",
        passwordHash: "scrypt$1$1$1$1$AA==$AA==",
        status: "ACTIVE",
      },
    });
    adminUserId = admin.id;

    const now = Date.now();
    const poll = await prisma.poll.create({
      data: {
        slug: `it-poll-${now}`,
        title: "IT Poll",
        description: "integration",
        status: "OPEN",
        opensAt: new Date(now - 60_000),
        closesAt: new Date(now + 3_600_000),
        allowMultiple: false,
        maxSelections: 1,
        createdById: adminUserId,
        resultsVisibility: "ALWAYS",
        options: { create: [{ label: "One", position: 1 }, { label: "Two", position: 2 }] },
      },
      include: { options: true },
    });
    pollId = poll.id;
    optionIds = poll.options.map((o) => o.id);
  });

  afterAll(async () => {
    if (!prisma) return;
    await prisma.pollBallot.deleteMany({ where: { pollId } });
    await prisma.pollEligibilityToken.deleteMany({ where: { pollId } });
    await prisma.poll.deleteMany({ where: { id: pollId } });
    await prisma.user.deleteMany({ where: { id: adminUserId } });
    await prisma.$disconnect();
  });

  function visitorHash(label: string): string {
    // A hash is an opaque digest; any fixed hex string is a stand-in for a
    // device cookie here. Production uses SHA-256 of the cookie + server pepper.
    return `it-visitor-${label}-${pollId}`.padEnd(64, "0");
  }

  it("issues a credential, accepts one ballot, and rejects a replay", async () => {
    const visitor = visitorHash("A");
    const credential = await issueEligibilityCredential(pollId, visitor);
    const first = await submitBallot({
      pollId,
      credentialToken: credential.token,
      optionIds: [optionIds[0]!],
    });
    expect(first.receiptId).toBeTruthy();

    await expect(
      submitBallot({ pollId, credentialToken: credential.token, optionIds: [optionIds[1]!] }),
    ).rejects.toThrow(/already been used/i);
  });

  it("stores a ballot with no visitor or user identifier", async () => {
    const ballot = await prisma.pollBallot.findFirst({
      where: { pollId },
      include: { choices: true },
    });
    expect(ballot).not.toBeNull();
    const columns = Object.keys(ballot as Record<string, unknown>);
    expect(columns).not.toContain("visitorHash");
    expect(columns).not.toContain("visitorId");
    expect(columns).not.toContain("studentId");
    expect(columns).not.toContain("userId");
  });

  it("prevents a second credential for the same visitor (one vote per device)", async () => {
    const visitor = visitorHash("B");
    const first = await issueEligibilityCredential(pollId, visitor);
    await submitBallot({ pollId, credentialToken: first.token, optionIds: [optionIds[0]!] });

    await expect(issueEligibilityCredential(pollId, visitor)).rejects.toThrow(
      /already voted/i,
    );
    await expect(hasVisitorVoted(pollId, visitor)).resolves.toBe(true);
  });

  it("rotates an unconsumed credential so an old token stops working", async () => {
    const visitor = visitorHash("C");
    const first = await issueEligibilityCredential(pollId, visitor);
    const second = await issueEligibilityCredential(pollId, visitor);

    await expect(
      submitBallot({ pollId, credentialToken: first.token, optionIds: [optionIds[0]!] }),
    ).rejects.toThrow(/not valid for this poll|already been used/i);

    const ballot = await submitBallot({
      pollId,
      credentialToken: second.token,
      optionIds: [optionIds[1]!],
    });
    expect(ballot.receiptId).toBeTruthy();
  });
});