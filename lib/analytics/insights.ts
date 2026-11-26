/**
 * AI Insights — a deterministic rule engine.
 *
 * These are not outputs of an external LLM. Each insight is computed from the
 * live analytics aggregates below using explicit thresholds, so the same data
 * always produces the same insight (and the numbers shown are always real).
 * The engine deliberately returns only *actionable* observations, ordered by
 * importance.
 */

export type InsightTone = "positive" | "neutral" | "attention";

export interface Insight {
  id: string;
  tone: InsightTone;
  title: string;
  body: string;
}

export interface InsightInput {
  reach: number;
  totalEvents: number;
  publishedEvents: number;
  activePolls: number;
  totalInterests: number;
  totalPollResponses: number;
  /** totalInterests / reach, or null when reach is zero. */
  engagementRate: number | null;
  /** INTERESTED share of reactions, or null when there are none. */
  interestAgreement: number | null;
  /** 30-day vs previous-30-day change, or null. */
  interestTrend: number | null;
  /** 30-day vs previous-30-day change, or null. */
  ballotTrend: number | null;
  /** Dominant event category by interest share, if there is one. */
  topCategory?: { label: string; interestShare: number };
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

const LOW_ENGAGEMENT_THRESHOLD = 0.2;
const STRONG_AGREEMENT_THRESHOLD = 0.8;
const GROWTH_THRESHOLD = 0.25;

/** Compute deterministic insights from a snapshot of real aggregates. */
export function generateInsights(input: InsightInput): Insight[] {
  const insights: Insight[] = [];

  if (input.reach === 0) {
    insights.push({
      id: "no-visitors",
      tone: "attention",
      title: "No anonymous visitors yet",
      body: "Share the platform link with students. Reach grows as devices visit the portal — no accounts are needed.",
    });
  }

  if (input.totalEvents === 0) {
    insights.push({
      id: "no-events",
      tone: "attention",
      title: "No events exist yet",
      body: "Create an event from the dashboard to give students something to discover and react to.",
    });
  } else if (input.publishedEvents === 0) {
    insights.push({
      id: "no-published-events",
      tone: "attention",
      title: "No published events",
      body: "All events are drafts or scheduled. Publishing an event makes it visible to visitors.",
    });
  }

  if (input.activePolls === 0) {
    insights.push({
      id: "no-open-polls",
      tone: "attention",
      title: "No polls are currently open",
      body: "Open polls keep students returning. Start one from the dashboard quick actions.",
    });
  } else if (input.totalPollResponses > 0 && input.ballotTrend !== null) {
    if (input.ballotTrend >= GROWTH_THRESHOLD) {
      insights.push({
        id: "poll-growth",
        tone: "positive",
        title: `Poll participation is up ${percent(input.ballotTrend)}`,
        body: "Ballots submitted in the last 30 days grew versus the previous 30. The current momentum suggests students are engaged with live polls.",
      });
    } else if (input.ballotTrend <= -GROWTH_THRESHOLD) {
      insights.push({
        id: "poll-decline",
        tone: "attention",
        title: `Poll participation is down ${percent(Math.abs(input.ballotTrend))}`,
        body: "Fewer ballots were submitted this period. Consider promoting open polls in announcements or on the home feed.",
      });
    }
  }

  if (input.interestTrend !== null && input.interestTrend >= GROWTH_THRESHOLD) {
    insights.push({
      id: "interest-growth",
      tone: "positive",
      title: `Interest expression is up ${percent(input.interestTrend)}`,
      body: "The number of Interested / Not Interested reactions grew versus the previous 30 days — engagement momentum is positive.",
    });
  }

  if (
    input.engagementRate !== null &&
    input.engagementRate < LOW_ENGAGEMENT_THRESHOLD
  ) {
    insights.push({
      id: "low-engagement",
      tone: "attention",
      title: `Only ${percent(input.engagementRate)} of visitors have reacted`,
      body: "Reactions (Interested / Not Interested) remain low relative to reach. Try shorter, clearly-dated events and a poll on the home feed to invite participation.",
    });
  }

  if (
    input.interestAgreement !== null &&
    input.interestAgreement >= STRONG_AGREEMENT_THRESHOLD
  ) {
    insights.push({
      id: "strong-agreement",
      tone: "positive",
      title: `${percent(input.interestAgreement)} of reactions are Interested`,
      body: "The campus is largely responding positively to the current event mix. There is clear demand to build on.",
    });
  }

  if (input.topCategory && input.topCategory.interestShare >= 0.5) {
    insights.push({
      id: "dominant-category",
      tone: "neutral",
      title: `${input.topCategory.label} dominates interest`,
      body: `${percent(input.topCategory.interestShare)} of all interest reactions land on ${input.topCategory.label.toLowerCase()} events. Consider programming more of this type of event.`,
    });
  }

  return insights;
}