import { describe, expect, it } from "vitest";
import { generateInsights, type InsightInput } from "@/lib/analytics/insights";

/**
 * The dashboard "AI insights" are a deterministic rule engine over live
 * aggregates — never an external model. These tests pin the rules so the same
 * data always produces the same insight, with real numbers in the titles.
 */

const emptyInput: InsightInput = {
  reach: 0,
  totalEvents: 0,
  publishedEvents: 0,
  activePolls: 0,
  totalInterests: 0,
  totalPollResponses: 0,
  engagementRate: null,
  interestAgreement: null,
  interestTrend: null,
  ballotTrend: null,
};

describe("generateInsights", () => {
  it("is deterministic — identical inputs produce identical output", () => {
    const input: InsightInput = {
      reach: 120,
      totalEvents: 8,
      publishedEvents: 6,
      activePolls: 2,
      totalInterests: 40,
      totalPollResponses: 60,
      engagementRate: 40 / 120,
      interestAgreement: 0.9,
      interestTrend: 0.4,
      ballotTrend: 0.3,
      topCategory: { label: "Workshops", interestShare: 0.6 },
    };
    expect(generateInsights(input)).toEqual(generateInsights(input));
  });

  it("flags an empty platform with the three setup insights", () => {
    const insights = generateInsights(emptyInput);
    const ids = insights.map((insight) => insight.id);
    expect(ids).toContain("no-visitors");
    expect(ids).toContain("no-events");
    expect(ids).toContain("no-open-polls");
    expect(insights.every((insight) => insight.tone === "attention")).toBe(true);
  });

  it("flags published-events-missing when events exist but none are published", () => {
    const insights = generateInsights({
      ...emptyInput,
      reach: 5,
      totalEvents: 3,
      publishedEvents: 0,
    });
    expect(insights.map((insight) => insight.id)).toContain("no-published-events");
  });

  it("calls out positive poll growth with the real percentage", () => {
    const insights = generateInsights({
      ...emptyInput,
      reach: 200,
      totalEvents: 4,
      publishedEvents: 4,
      activePolls: 1,
      totalPollResponses: 30,
      ballotTrend: 0.5,
    });
    const growth = insights.find((insight) => insight.id === "poll-growth");
    expect(growth).toBeDefined();
    expect(growth?.title).toContain("50%");
    expect(growth?.tone).toBe("positive");
  });

  it("calls out declining poll participation", () => {
    const insights = generateInsights({
      ...emptyInput,
      reach: 200,
      totalEvents: 4,
      publishedEvents: 4,
      activePolls: 1,
      totalPollResponses: 20,
      ballotTrend: -0.5,
    });
    const decline = insights.find((insight) => insight.id === "poll-decline");
    expect(decline).toBeDefined();
    expect(decline?.title).toContain("50%");
    expect(decline?.tone).toBe("attention");
  });

  it("calls out interest growth above the threshold", () => {
    const insights = generateInsights({
      ...emptyInput,
      reach: 100,
      totalEvents: 3,
      publishedEvents: 3,
      activePolls: 1,
      totalInterests: 10,
      interestTrend: 0.3,
    });
    expect(insights.some((insight) => insight.id === "interest-growth")).toBe(true);
  });

  it("warns about low engagement with the real percentage", () => {
    const insights = generateInsights({
      ...emptyInput,
      reach: 500,
      totalEvents: 2,
      publishedEvents: 2,
      activePolls: 1,
      totalInterests: 50,
      engagementRate: 0.1,
    });
    const low = insights.find((insight) => insight.id === "low-engagement");
    expect(low).toBeDefined();
    expect(low?.title).toContain("10%");
  });

  it("celebrates strong interest agreement", () => {
    const insights = generateInsights({
      ...emptyInput,
      reach: 100,
      totalEvents: 2,
      publishedEvents: 2,
      activePolls: 1,
      totalInterests: 40,
      interestAgreement: 0.85,
    });
    const agreement = insights.find((insight) => insight.id === "strong-agreement");
    expect(agreement).toBeDefined();
    expect(agreement?.title).toContain("85%");
  });

  it("flags a dominant category", () => {
    const insights = generateInsights({
      ...emptyInput,
      reach: 100,
      totalEvents: 2,
      publishedEvents: 2,
      activePolls: 1,
      totalInterests: 20,
      topCategory: { label: "Cultural Fests", interestShare: 0.75 },
    });
    const dominant = insights.find((insight) => insight.id === "dominant-category");
    expect(dominant).toBeDefined();
    expect(dominant?.title).toContain("Cultural Fests");
    expect(dominant?.tone).toBe("neutral");
  });

  it("returns no insights for a quiet-but-healthy platform", () => {
    const insights = generateInsights({
      reach: 400,
      totalEvents: 12,
      publishedEvents: 10,
      activePolls: 3,
      totalInterests: 120,
      totalPollResponses: 90,
      engagementRate: 0.3,
      interestAgreement: 0.7,
      interestTrend: 0.1,
      ballotTrend: 0.05,
    });
    expect(insights).toEqual([]);
  });
});