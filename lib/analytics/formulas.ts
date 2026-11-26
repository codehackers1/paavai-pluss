/**
 * Analytics formulas.
 *
 * Every metric has an explicit definition, denominator and duplicate handling.
 * These functions are pure and are the single source of truth for the numbers
 * the dashboard and analytics module present — no figures are fabricated.
 *
 * Definitions (anonymous model)
 * ------------------------------
 *  * reach              — count of anonymous_visitors rows (distinct devices
 *                         seen). There is no roster, so "reach" replaces
 *                         "students".
 *  * acceptedBallots    — count of poll_ballots rows (one per consumed
 *                         credential; duplicates are impossible by design).
 *  * participationRate  — acceptedBallots / reach. Null when the denominator
 *                         is zero (rendered as "insufficient data"). It is an
 *                         approximation, not a true turnout, because reach and
 *                         the voter pool are not the same population.
 *  * totalInterests     — count of event_interests rows (any direction). The
 *                         unique (eventId, visitorHash) constraint prevents
 *                         duplicates.
 *  * avgInterestsPerEvent — totalInterests / publishedEvents (null if none).
 *  * engagementRate     — totalInterests / reach (null if none).
 *  * interestAgreement  — interested / (interested + notInterested). The share
 *                         of reactions that are positive. Null if no reactions.
 *  * views              — reserved for analytics_events rows of a given type,
 *                         de-duplicated per (visitor, entity, day).
 */

export function safeRatio(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) return null;
  if (denominator <= 0) return null;
  return numerator / denominator;
}

export function participationRate(
  acceptedBallots: number,
  reach: number,
): number | null {
  return safeRatio(acceptedBallots, reach);
}

export function averageInterestsPerEvent(
  totalInterests: number,
  publishedEvents: number,
): number | null {
  return safeRatio(totalInterests, publishedEvents);
}

export function engagementRate(
  totalInterests: number,
  reach: number,
): number | null {
  return safeRatio(totalInterests, reach);
}

export function interestAgreement(
  interested: number,
  notInterested: number,
): number | null {
  return safeRatio(interested, interested + notInterested);
}

export function average(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Percentage change between two periods. Returns null when there is no
 * meaningful baseline (previous period is zero or negative) rather than
 * manufacturing a number.
 */
export function percentageChange(
  current: number,
  previous: number,
): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous <= 0) return null;
  return (current - previous) / previous;
}

/** Documented weights for the "top events" ranking. */
export const TOP_EVENT_WEIGHTS = {
  interest: 3,
  view: 1,
} as const;

export interface EventRankInput {
  id: string;
  title: string;
  interests: number;
  views: number;
}

export interface RankedEvent extends EventRankInput {
  score: number;
}

/**
 * Rank events by a documented, deterministic score:
 *   score = interests × 3 + views × 1
 * Ties are broken by interests, then by title (stable, reproducible ordering).
 */
export function rankEvents(input: readonly EventRankInput[]): RankedEvent[] {
  return input
    .map((event) => ({
      ...event,
      score:
        event.interests * TOP_EVENT_WEIGHTS.interest +
        event.views * TOP_EVENT_WEIGHTS.view,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.interests !== a.interests) return b.interests - a.interests;
      return a.title.localeCompare(b.title);
    });
}

/** A single label/value pair suitable for CSV export or a chart series. */
export interface SeriesPoint {
  label: string;
  value: number;
}

export const CSV_MAX_ROWS = 20000;