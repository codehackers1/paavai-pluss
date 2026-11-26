import { describe, expect, it } from "vitest";
import {
  isAnnouncementVisible,
  priorityWeight,
  resolveEffectiveAnnouncementStatus,
} from "@/lib/announcements/rules";

const now = new Date("2026-10-11T00:00:00Z");

describe("resolveEffectiveAnnouncementStatus", () => {
  it("archives a published announcement after expiry", () => {
    expect(
      resolveEffectiveAnnouncementStatus(
        { status: "PUBLISHED", publishedAt: new Date("2026-10-01T00:00:00Z"), expiresAt: new Date("2026-10-05T00:00:00Z") },
        now,
      ),
    ).toBe("ARCHIVED");
  });

  it("keeps an unexpired published announcement PUBLISHED", () => {
    expect(
      resolveEffectiveAnnouncementStatus(
        { status: "PUBLISHED", publishedAt: new Date("2026-10-01T00:00:00Z"), expiresAt: new Date("2026-11-05T00:00:00Z") },
        now,
      ),
    ).toBe("PUBLISHED");
  });

  it("passes through DRAFT and ARCHIVED", () => {
    expect(resolveEffectiveAnnouncementStatus({ status: "DRAFT", publishedAt: null, expiresAt: null }, now)).toBe("DRAFT");
    expect(resolveEffectiveAnnouncementStatus({ status: "ARCHIVED", publishedAt: null, expiresAt: null }, now)).toBe("ARCHIVED");
  });
});

describe("isAnnouncementVisible", () => {
  it("hides DRAFT announcements", () => {
    expect(isAnnouncementVisible({ status: "DRAFT", publishedAt: null, expiresAt: null }, now)).toBe(false);
  });

  it("hides announcements scheduled for the future", () => {
    expect(
      isAnnouncementVisible({ status: "PUBLISHED", publishedAt: new Date("2026-10-12T00:00:00Z"), expiresAt: null }, now),
    ).toBe(false);
  });

  it("shows live, unexpired announcements", () => {
    expect(
      isAnnouncementVisible({ status: "PUBLISHED", publishedAt: new Date("2026-10-10T00:00:00Z"), expiresAt: null }, now),
    ).toBe(true);
  });

  it("hides expired announcements", () => {
    expect(
      isAnnouncementVisible(
        { status: "PUBLISHED", publishedAt: new Date("2026-10-01T00:00:00Z"), expiresAt: new Date("2026-10-05T00:00:00Z") },
        now,
      ),
    ).toBe(false);
  });
});

describe("priorityWeight", () => {
  it("orders priorities deterministically", () => {
    expect(priorityWeight("URGENT")).toBeGreaterThan(priorityWeight("HIGH"));
    expect(priorityWeight("HIGH")).toBeGreaterThan(priorityWeight("NORMAL"));
    expect(priorityWeight("NORMAL")).toBeGreaterThan(priorityWeight("LOW"));
    expect(priorityWeight("LOW")).toBeGreaterThan(priorityWeight("UNKNOWN"));
  });
});
