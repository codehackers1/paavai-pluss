import { describe, expect, it } from "vitest";
import {
  canTransitionEvent,
  isEventVisibleToVisitors,
  isPast,
  isUpcoming,
  resolveEffectiveEventStatus,
  validateEventWindow,
} from "@/lib/events/rules";

describe("validateEventWindow", () => {
  it("rejects an end before the start", () => {
    const result = validateEventWindow(new Date("2026-10-11T10:00:00Z"), new Date("2026-10-11T09:00:00Z"));
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/after the start/i);
  });

  it("rejects equal start and end", () => {
    const at = new Date("2026-10-11T10:00:00Z");
    expect(validateEventWindow(at, at).valid).toBe(false);
  });

  it("rejects invalid dates", () => {
    expect(validateEventWindow(new Date("nope"), new Date("2026-10-11T10:00:00Z")).valid).toBe(false);
  });

  it("accepts a valid forward window", () => {
    expect(
      validateEventWindow(new Date("2026-10-11T10:00:00Z"), new Date("2026-10-11T12:00:00Z")).valid,
    ).toBe(true);
  });
});

describe("canTransitionEvent", () => {
  it("allows DRAFT → PUBLISHED", () => {
    expect(canTransitionEvent("DRAFT", "PUBLISHED")).toBe(true);
  });

  it("allows PUBLISHED → CANCELLED but not PUBLISHED → DRAFT", () => {
    expect(canTransitionEvent("PUBLISHED", "CANCELLED")).toBe(true);
    expect(canTransitionEvent("PUBLISHED", "DRAFT")).toBe(false);
  });

  it("allows CANCELLED → ARCHIVED and nothing out of ARCHIVED", () => {
    expect(canTransitionEvent("CANCELLED", "ARCHIVED")).toBe(true);
    expect(canTransitionEvent("ARCHIVED", "PUBLISHED")).toBe(false);
  });

  it("treats a no-op transition as allowed", () => {
    expect(canTransitionEvent("DRAFT", "DRAFT")).toBe(true);
  });
});

describe("isEventVisibleToVisitors", () => {
  it("only PUBLISHED events are visible", () => {
    expect(isEventVisibleToVisitors("PUBLISHED")).toBe(true);
    expect(isEventVisibleToVisitors("DRAFT")).toBe(false);
    expect(isEventVisibleToVisitors("SCHEDULED")).toBe(false);
    expect(isEventVisibleToVisitors("CANCELLED")).toBe(false);
    expect(isEventVisibleToVisitors("ARCHIVED")).toBe(false);
  });
});

describe("resolveEffectiveEventStatus", () => {
  const now = new Date("2026-10-11T00:00:00Z");

  it("promotes a due SCHEDULED event to PUBLISHED", () => {
    expect(
      resolveEffectiveEventStatus({ status: "SCHEDULED", scheduledFor: new Date("2026-10-10T00:00:00Z") }, now),
    ).toBe("PUBLISHED");
  });

  it("keeps a future SCHEDULED event SCHEDULED", () => {
    expect(
      resolveEffectiveEventStatus({ status: "SCHEDULED", scheduledFor: new Date("2026-10-12T00:00:00Z") }, now),
    ).toBe("SCHEDULED");
  });

  it("passes through non-SCHEDULED statuses", () => {
    expect(resolveEffectiveEventStatus({ status: "PUBLISHED", scheduledFor: null }, now)).toBe("PUBLISHED");
  });
});

describe("isUpcoming / isPast", () => {
  const now = new Date("2026-10-11T00:00:00Z");

  it("classifies times relative to now", () => {
    expect(isUpcoming(new Date("2026-10-12T00:00:00Z"), now)).toBe(true);
    expect(isUpcoming(new Date("2026-10-10T00:00:00Z"), now)).toBe(false);
    expect(isPast(new Date("2026-10-10T00:00:00Z"), now)).toBe(true);
    expect(isPast(new Date("2026-10-12T00:00:00Z"), now)).toBe(false);
  });
});
