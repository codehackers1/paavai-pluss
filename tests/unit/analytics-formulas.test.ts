import { describe, expect, it } from "vitest";
import {
  average,
  averageInterestsPerEvent,
  engagementRate,
  interestAgreement,
  participationRate,
  percentageChange,
  rankEvents,
  safeRatio,
} from "@/lib/analytics/formulas";

describe("safeRatio", () => {
  it("returns null for a zero denominator instead of dividing by zero", () => {
    expect(safeRatio(5, 0)).toBeNull();
    expect(safeRatio(0, 0)).toBeNull();
    expect(safeRatio(5, -1)).toBeNull();
  });

  it("returns the ratio otherwise", () => {
    expect(safeRatio(3, 4)).toBe(0.75);
  });

  it("returns null for non-finite inputs", () => {
    expect(safeRatio(Number.NaN, 4)).toBeNull();
    expect(safeRatio(3, Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe("rate metrics (anonymous model)", () => {
  it("computes engagement rate as reactions ÷ reach, or null with no reach", () => {
    expect(engagementRate(45, 90)).toBe(0.5);
    expect(engagementRate(45, 0)).toBeNull();
  });

  it("computes participation rate as ballots ÷ reach, or null with no reach", () => {
    expect(participationRate(25, 100)).toBe(0.25);
    expect(participationRate(0, 0)).toBeNull();
  });

  it("computes interest agreement (positive share of reactions), or null with none", () => {
    expect(interestAgreement(30, 10)).toBe(0.75);
    expect(interestAgreement(0, 0)).toBeNull();
  });

  it("computes average interests per event, or null with no events", () => {
    expect(averageInterestsPerEvent(30, 3)).toBe(10);
    expect(averageInterestsPerEvent(30, 0)).toBeNull();
  });
});

describe("average", () => {
  it("returns null for an empty series", () => {
    expect(average([])).toBeNull();
  });

  it("averages values", () => {
    expect(average([2, 4, 6])).toBe(4);
  });
});

describe("percentageChange", () => {
  it("computes growth", () => {
    expect(percentageChange(150, 100)).toBeCloseTo(0.5);
  });

  it("computes decline", () => {
    expect(percentageChange(50, 100)).toBeCloseTo(-0.5);
  });

  it("returns null when there is no baseline", () => {
    expect(percentageChange(10, 0)).toBeNull();
    expect(percentageChange(10, -5)).toBeNull();
  });
});

describe("rankEvents", () => {
  it("scores interests at 3x and views at 1x", () => {
    const [top] = rankEvents([{ id: "a", title: "A", interests: 2, views: 0 }]);
    expect(top.score).toBe(6);
  });

  it("orders by score descending", () => {
    const ranked = rankEvents([
      { id: "low", title: "Low", interests: 1, views: 0 },
      { id: "high", title: "High", interests: 5, views: 0 },
    ]);
    expect(ranked.map((event) => event.id)).toEqual(["high", "low"]);
  });

  it("breaks score ties by interests, then by title", () => {
    const ranked = rankEvents([
      { id: "b", title: "Beta", interests: 1, views: 3 },
      { id: "a", title: "Alpha", interests: 1, views: 3 },
    ]);
    // Same score (6) and same interests → alphabetical by title.
    expect(ranked.map((event) => event.id)).toEqual(["a", "b"]);
  });

  it("does not mutate the input array", () => {
    const input = [
      { id: "a", title: "A", interests: 1, views: 1 },
      { id: "b", title: "B", interests: 5, views: 5 },
    ];
    const snapshot = JSON.parse(JSON.stringify(input));
    rankEvents(input);
    expect(input).toEqual(snapshot);
  });
});