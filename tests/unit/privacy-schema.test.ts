import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Privacy regression guard — no database required.
 *
 * The core privacy property of Paavai+ is that:
 *  - a submitted ballot (poll_ballots / ballot_choices) carries NO link to a
 *    visitor, student or user;
 *  - a visitor is represented only by a non-reversible `visitorHash`;
 *  - eligibility tokens store only hashes, never raw tokens;
 *  - optional student accounts are linked to campus activity only through the
 *    explicit `StudentParticipation` opt-in record.
 * This test fails loudly if someone later regresses any of these invariants.
 */

const rootDir = path.resolve(__dirname, "..", "..");
const schema = readFileSync(path.join(rootDir, "prisma", "schema.prisma"), "utf8");

function modelBlock(name: string): string {
  const match = new RegExp(`model\\s+${name}\\s*\\{([\\s\\S]*?)\\n\\}`).exec(schema);
  if (!match) throw new Error(`Model ${name} not found in schema.prisma`);
  return match[1]!;
}

describe("privacy-critical schema invariants (anonymous model)", () => {
  it("poll_ballots has no visitor, student or user reference", () => {
    const block = modelBlock("PollBallot");
    expect(block).not.toMatch(/visitor/i);
    expect(block).not.toMatch(/student/i);
    expect(block).not.toMatch(/userId\b/);
    expect(block).not.toMatch(/\buser\b/);
  });

  it("ballot_choices stores only a ballot + option reference", () => {
    const block = modelBlock("BallotChoice");
    expect(block).not.toMatch(/visitor/i);
    expect(block).not.toMatch(/student/i);
    expect(block).not.toMatch(/userId\b/);
    expect(block).toContain("ballotId");
    expect(block).toContain("optionId");
  });

  it("poll_eligibility_tokens stores only a hash, never a raw token", () => {
    const block = modelBlock("PollEligibilityToken");
    expect(block).toContain("tokenHash");
    expect(block).toMatch(/tokenHash\s+String/);
    // The raw token must not be persisted anywhere.
    expect(block).not.toMatch(/\btoken\s+String/);
  });

  it("at most one credential per (poll, visitorHash), preventing duplicate votes", () => {
    const block = modelBlock("PollEligibilityToken");
    expect(block).toContain("@@unique([pollId, visitorHash])");
  });

  it("anonymous_visitors stores only a hash and timestamps — no personal data", () => {
    const block = modelBlock("AnonymousVisitor");
    expect(block).toMatch(/visitorHash\s+String\s+@unique/);
    expect(block).not.toMatch(/email|name|roll|phone|device/i);
  });

  it("event_interests scopes reactions by (eventId, visitorHash) with a direction", () => {
    const block = modelBlock("EventInterest");
    expect(block).toContain("@@unique([eventId, visitorHash])");
    expect(block).toContain("direction");
  });

  it("student accounts are linked to activity only through explicit participation", () => {
    // Student accounts exist, but the ONLY activity relation on them is the
    // opt-in participation record. No ballots, reactions or visitor hashes.
    const student = modelBlock("Student");
    expect(student).toContain("participations StudentParticipation[]");
    expect(student).not.toMatch(/ballot|poll|visitorHash|interest/i);

    const participation = modelBlock("StudentParticipation");
    expect(participation).toContain("studentId");
    expect(participation).toContain("eventId");
    expect(participation).toContain("@@unique([studentId, eventId])");
    expect(participation).not.toMatch(/poll|ballot|visitor|interest/i);

    // Voting and reaction models must never reference a student account.
    for (const name of [
      "PollBallot",
      "BallotChoice",
      "PollEligibilityToken",
      "EventInterest",
    ]) {
      expect(modelBlock(name)).not.toMatch(/student/i);
    }
  });

  it("the generated migration keeps ballots free of any visitor/student foreign key", () => {
    const migration = readFileSync(
      path.join(rootDir, "prisma", "migrations", "20261011000000_init", "migration.sql"),
      "utf8",
    );
    const ballotsTable = /CREATE TABLE "poll_ballots" \(([\s\S]*?)\);/.exec(migration)?.[1] ?? "";
    expect(ballotsTable).not.toMatch(/visitor/i);
    expect(ballotsTable).not.toMatch(/student/i);
    expect(ballotsTable).not.toMatch(/userId/i);
  });
});