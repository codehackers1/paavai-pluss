import { describe, expect, it } from "vitest";
import {
  canViewPollResults,
  isCredentialUsable,
  isPollAcceptingBallots,
  resolveEffectivePollStatus,
  validateBallotSelection,
} from "@/lib/voting/rules";

const window = (status: "DRAFT" | "SCHEDULED" | "OPEN" | "CLOSED" | "ARCHIVED", opens: string, closes: string) => ({
  status,
  opensAt: new Date(opens),
  closesAt: new Date(closes),
});

describe("resolveEffectivePollStatus", () => {
  const poll = window("OPEN", "2026-10-01T00:00:00Z", "2026-10-20T00:00:00Z");

  it("returns SCHEDULED before the window opens", () => {
    expect(resolveEffectivePollStatus(poll, new Date("2026-09-30T23:59:59Z"))).toBe("SCHEDULED");
  });

  it("returns OPEN inside the window", () => {
    expect(resolveEffectivePollStatus(poll, new Date("2026-10-11T00:00:00Z"))).toBe("OPEN");
  });

  it("returns CLOSED after the window closes", () => {
    expect(resolveEffectivePollStatus(poll, new Date("2026-10-21T00:00:00Z"))).toBe("CLOSED");
  });

  it("never reopens a DRAFT or ARCHIVED poll regardless of the clock", () => {
    const draft = window("DRAFT", "2026-10-01T00:00:00Z", "2026-10-20T00:00:00Z");
    expect(resolveEffectivePollStatus(draft, new Date("2026-10-11T00:00:00Z"))).toBe("DRAFT");
    const archived = window("ARCHIVED", "2026-10-01T00:00:00Z", "2026-10-20T00:00:00Z");
    expect(resolveEffectivePollStatus(archived, new Date("2026-10-11T00:00:00Z"))).toBe("ARCHIVED");
  });
});

describe("isPollAcceptingBallots", () => {
  it("accepts ballots only in the OPEN window", () => {
    const poll = window("OPEN", "2026-10-01T00:00:00Z", "2026-10-20T00:00:00Z");
    expect(isPollAcceptingBallots(poll, new Date("2026-10-11T00:00:00Z"))).toBe(true);
    expect(isPollAcceptingBallots(poll, new Date("2026-10-21T00:00:00Z"))).toBe(false);
  });
});

describe("validateBallotSelection", () => {
  const options = new Set(["a", "b", "c"]);
  const single = { allowMultiple: false, maxSelections: 1 };

  it("rejects an empty selection", () => {
    expect(validateBallotSelection([], options, single).valid).toBe(false);
  });

  it("rejects duplicate selections", () => {
    const result = validateBallotSelection(["a", "a"], options, { allowMultiple: true, maxSelections: 3 });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/duplicate/i);
  });

  it("rejects options that do not belong to the poll", () => {
    const result = validateBallotSelection(["z"], options, single);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/do not belong/i);
  });

  it("accepts a valid single choice", () => {
    expect(validateBallotSelection(["b"], options, single).valid).toBe(true);
  });

  it("enforces the maximum for multi-select polls", () => {
    expect(validateBallotSelection(["a", "b"], options, { allowMultiple: true, maxSelections: 2 }).valid).toBe(true);
    expect(validateBallotSelection(["a", "b", "c"], options, { allowMultiple: true, maxSelections: 2 }).valid).toBe(false);
  });

  it("caps single-choice polls at one even if maxSelections is higher", () => {
    expect(validateBallotSelection(["a", "b"], options, { allowMultiple: false, maxSelections: 5 }).valid).toBe(false);
  });
});

describe("canViewPollResults", () => {
  const now = new Date("2026-10-11T00:00:00Z");
  const base = { ...window("OPEN", "2026-10-01T00:00:00Z", "2026-10-20T00:00:00Z") };

  it("always allows administrators", () => {
    expect(
      canViewPollResults({ ...base, resultsVisibility: "ADMINS_ONLY" }, { hasVoted: false, isAdministrator: true }, now),
    ).toBe(true);
  });

  it("hides ADMINS_ONLY results from visitors", () => {
    expect(
      canViewPollResults({ ...base, resultsVisibility: "ADMINS_ONLY" }, { hasVoted: true, isAdministrator: false }, now),
    ).toBe(false);
  });

  it("ALWAYS shows results", () => {
    expect(
      canViewPollResults({ ...base, resultsVisibility: "ALWAYS" }, { hasVoted: false, isAdministrator: false }, now),
    ).toBe(true);
  });

  it("AFTER_VOTE requires a vote or a closed poll", () => {
    const poll = { ...base, resultsVisibility: "AFTER_VOTE" as const };
    expect(canViewPollResults(poll, { hasVoted: false, isAdministrator: false }, now)).toBe(false);
    expect(canViewPollResults(poll, { hasVoted: true, isAdministrator: false }, now)).toBe(true);
    expect(
      canViewPollResults(poll, { hasVoted: false, isAdministrator: false }, new Date("2026-10-21T00:00:00Z")),
    ).toBe(true);
  });

  it("HIDDEN_UNTIL_CLOSE only shows after close", () => {
    const poll = { ...base, resultsVisibility: "HIDDEN_UNTIL_CLOSE" as const };
    expect(canViewPollResults(poll, { hasVoted: true, isAdministrator: false }, now)).toBe(false);
    expect(
      canViewPollResults(poll, { hasVoted: true, isAdministrator: false }, new Date("2026-10-21T00:00:00Z")),
    ).toBe(true);
  });
});

describe("isCredentialUsable", () => {
  const now = new Date("2026-10-11T00:00:00Z");

  it("rejects consumed credentials", () => {
    expect(isCredentialUsable({ consumedAt: now, expiresAt: new Date(now.getTime() + 1000) }, now)).toBe(false);
  });

  it("rejects expired credentials", () => {
    expect(isCredentialUsable({ consumedAt: null, expiresAt: new Date(now.getTime() - 1) }, now)).toBe(false);
  });

  it("accepts fresh, unconsumed credentials", () => {
    expect(isCredentialUsable({ consumedAt: null, expiresAt: new Date(now.getTime() + 1) }, now)).toBe(true);
  });
});