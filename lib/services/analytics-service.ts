import { AnnouncementStatus, EventStatus, PollStatus } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import {
  averageInterestsPerEvent,
  engagementRate,
  interestAgreement,
  participationRate,
  percentageChange,
  rankEvents,
  type RankedEvent,
} from "@/lib/analytics/formulas";
import { formatInAppZone } from "@/lib/dates";

/**
 * AnalyticsService — every figure is derived from stored records via
 * aggregation queries. No mock or hard-coded numbers. Metrics that lack a valid
 * denominator return `null` and are rendered as "insufficient data".
 *
 * The platform is anonymous, so the population denominator is "reach" (distinct
 * anonymous visitors seen) rather than a student roster. Rates that compare
 * activity to reach are approximations — reach includes visitors who never
 * interacted — and are labelled as such in the UI.
 */

export interface DashboardKpis {
  reach: number;
  totalEvents: number;
  publishedEvents: number;
  totalInterests: number;
  totalPollResponses: number;
  activePolls: number;
  publishedAnnouncements: number;
  /** totalInterests / reach — how engaged visitors are, as an approximation. */
  engagementRate: number | null;
  /** INTERESTED / (INTERESTED + NOT_INTERESTED) — the share of reactions that are positive. */
  interestAgreement: number | null;
  averageInterestsPerEvent: number | null;
}

export async function getDashboardKpis(now: Date = new Date()): Promise<DashboardKpis> {
  const [
    reach,
    totalEvents,
    publishedEvents,
    totalInterests,
    interested,
    notInterested,
    totalPollResponses,
    activePolls,
    publishedAnnouncements,
  ] = await Promise.all([
    prisma.anonymousVisitor.count(),
    prisma.event.count(),
    prisma.event.count({ where: { status: EventStatus.PUBLISHED } }),
    prisma.eventInterest.count(),
    prisma.eventInterest.count({ where: { direction: "INTERESTED" } }),
    prisma.eventInterest.count({ where: { direction: "NOT_INTERESTED" } }),
    prisma.pollBallot.count(),
    prisma.poll.count({
      where: {
        status: { in: [PollStatus.OPEN, PollStatus.SCHEDULED] },
        closesAt: { gt: now },
      },
    }),
    prisma.announcement.count({ where: { status: AnnouncementStatus.PUBLISHED } }),
  ]);

  return {
    reach,
    totalEvents,
    publishedEvents,
    totalInterests,
    totalPollResponses,
    activePolls,
    publishedAnnouncements,
    engagementRate: engagementRate(totalInterests, reach),
    interestAgreement: interestAgreement(interested, notInterested),
    averageInterestsPerEvent: averageInterestsPerEvent(totalInterests, publishedEvents),
  };
}

export interface KpiTrend {
  current: number;
  previous: number;
  change: number | null;
}

export interface KpiTrends {
  reach: KpiTrend;
  interests: KpiTrend;
  ballots: KpiTrend;
  /** Events published in the window. */
  events: KpiTrend;
  /** Polls opened (published) in the window. */
  polls: KpiTrend;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function windowBounds(now: Date, days: number): { current: DateRange; previous: DateRange } {
  const to = now;
  const previousTo = new Date(to.getTime() - days * DAY_MS);
  const from = new Date(to.getTime() - 2 * days * DAY_MS);
  return {
    current: { from: previousTo, to },
    previous: { from, to: previousTo },
  };
}

function percentageChangeOrNull(current: number, previous: number): number | null {
  return percentageChange(current, previous);
}

/** Current vs previous period counts for the KPI trend badges. */
export async function getKpiTrends(now: Date = new Date()): Promise<KpiTrends> {
  const { current, previous } = windowBounds(now, 30);

  const [reachCurrent, reachPrevious, interestsCurrent, interestsPrevious, ballotsCurrent, ballotsPrevious, eventsCurrent, eventsPrevious, pollsCurrent, pollsPrevious] =
    await Promise.all([
      prisma.anonymousVisitor.count({
        where: { lastSeenAt: { gte: current.from, lte: current.to } },
      }),
      prisma.anonymousVisitor.count({
        where: { lastSeenAt: { gte: previous.from, lte: previous.to } },
      }),
      prisma.eventInterest.count({
        where: { createdAt: { gte: current.from, lte: current.to } },
      }),
      prisma.eventInterest.count({
        where: { createdAt: { gte: previous.from, lte: previous.to } },
      }),
      prisma.pollBallot.count({
        where: { submittedAt: { gte: current.from, lte: current.to } },
      }),
      prisma.pollBallot.count({
        where: { submittedAt: { gte: previous.from, lte: previous.to } },
      }),
      prisma.event.count({
        where: { publishedAt: { gte: current.from, lte: current.to } },
      }),
      prisma.event.count({
        where: { publishedAt: { gte: previous.from, lte: previous.to } },
      }),
      prisma.poll.count({
        where: { publishedAt: { gte: current.from, lte: current.to } },
      }),
      prisma.poll.count({
        where: { publishedAt: { gte: previous.from, lte: previous.to } },
      }),
    ]);

  return {
    reach: {
      current: reachCurrent,
      previous: reachPrevious,
      change: percentageChangeOrNull(reachCurrent, reachPrevious),
    },
    interests: {
      current: interestsCurrent,
      previous: interestsPrevious,
      change: percentageChangeOrNull(interestsCurrent, interestsPrevious),
    },
    ballots: {
      current: ballotsCurrent,
      previous: ballotsPrevious,
      change: percentageChangeOrNull(ballotsCurrent, ballotsPrevious),
    },
    events: {
      current: eventsCurrent,
      previous: eventsPrevious,
      change: percentageChangeOrNull(eventsCurrent, eventsPrevious),
    },
    polls: {
      current: pollsCurrent,
      previous: pollsPrevious,
      change: percentageChangeOrNull(pollsCurrent, pollsPrevious),
    },
  };
}

export interface TrendPoint {
  date: string;
  value: number;
}

type DateRange = { from: Date; to: Date };

/** Event-interest counts per day within a range. */
export async function getInterestTrend(range: DateRange): Promise<TrendPoint[]> {
  const rows = await prisma.eventInterest.findMany({
    where: { createdAt: { gte: range.from, lte: range.to } },
    select: { createdAt: true },
  });
  return bucketByDay(rows.map((row) => row.createdAt), range);
}

/** Accepted ballot counts per day within a range. */
export async function getPollParticipationTrend(
  range: DateRange,
): Promise<TrendPoint[]> {
  const rows = await prisma.pollBallot.findMany({
    where: { submittedAt: { gte: range.from, lte: range.to } },
    select: { submittedAt: true },
  });
  return bucketByDay(rows.map((row) => row.submittedAt), range);
}

function bucketByDay(dates: Date[], range: DateRange): TrendPoint[] {
  const counts = new Map<string, number>();
  for (const date of dates) {
    const key = formatInAppZone(date, "yyyy-MM-dd");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const points: TrendPoint[] = [];
  const cursor = new Date(range.from);
  // Include empty buckets so the chart has a continuous axis.
  while (cursor.getTime() <= range.to.getTime()) {
    const key = formatInAppZone(cursor, "yyyy-MM-dd");
    points.push({ date: key, value: counts.get(key) ?? 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return points;
}

export interface CategoryComparison {
  category: string;
  events: number;
  interests: number;
}

export async function getCategoryComparison(range: DateRange): Promise<CategoryComparison[]> {
  const events = await prisma.event.findMany({
    where: { startsAt: { gte: range.from, lte: range.to } },
    select: { category: true, id: true },
  });
  const interestRows = await prisma.eventInterest.findMany({
    where: { eventId: { in: events.map((event) => event.id) } },
    select: { eventId: true },
  });
  const eventById = new Map(events.map((event) => [event.id, event.category]));
  const map = new Map<string, CategoryComparison>();
  const ensure = (category: string): CategoryComparison => {
    const existing = map.get(category) ?? { category, events: 0, interests: 0 };
    map.set(category, existing);
    return existing;
  };
  for (const event of events) ensure(event.category).events += 1;
  for (const interest of interestRows) {
    const category = eventById.get(interest.eventId);
    if (category) ensure(category).interests += 1;
  }
  return [...map.values()].sort((a, b) => b.interests - a.interests);
}

export async function getTopEvents(
  range: DateRange,
  limit = 5,
): Promise<RankedEvent[]> {
  const events = await prisma.event.findMany({
    where: { startsAt: { gte: range.from, lte: range.to } },
    select: { id: true, title: true },
  });
  const ids = events.map((event) => event.id);
  const [interests, views] = await Promise.all([
    prisma.eventInterest.groupBy({
      by: ["eventId"],
      where: { eventId: { in: ids } },
      _count: { _all: true },
    }),
    prisma.analyticsEvent.groupBy({
      by: ["eventId"],
      where: { eventId: { in: ids }, type: "EVENT_VIEW" },
      _count: { _all: true },
    }),
  ]);
  const interestMap = new Map(interests.map((row) => [row.eventId, row._count._all]));
  const viewMap = new Map(views.map((row) => [row.eventId, row._count._all]));

  return rankEvents(
    events.map((event) => ({
      id: event.id,
      title: event.title,
      interests: interestMap.get(event.id) ?? 0,
      views: viewMap.get(event.id) ?? 0,
    })),
  ).slice(0, limit);
}

/**
 * Poll performance. `reach` is the all-time anonymous visitor count — a coarse
 * upper bound, not the actual voter pool — so `participationRate` is an
 * approximation and is labelled as such.
 */
export interface PollPerformanceRow {
  pollId: string;
  title: string;
  acceptedBallots: number;
  reach: number;
  participationRate: number | null;
  status: PollStatus;
  closesAt: Date;
}

export async function getPollPerformance(
  limit = 10,
): Promise<PollPerformanceRow[]> {
  const reach = await prisma.anonymousVisitor.count();
  const polls = await prisma.poll.findMany({
    orderBy: { closesAt: "desc" },
    take: limit,
    include: { _count: { select: { ballots: true } } },
  });
  return polls.map((poll) => ({
    pollId: poll.id,
    title: poll.title,
    acceptedBallots: poll._count.ballots,
    reach,
    participationRate: participationRate(poll._count.ballots, reach),
    status: poll.status,
    closesAt: poll.closesAt,
  }));
}

export function resolveRange(
  fromParam?: string,
  toParam?: string,
  now: Date = new Date(),
): DateRange {
  const to = toParam ? new Date(`${toParam}T23:59:59.999Z`) : now;
  const defaultFrom = new Date(to.getTime() - 29 * DAY_MS);
  const from = fromParam ? new Date(`${fromParam}T00:00:00.000Z`) : defaultFrom;
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return { from: defaultFrom, to: now };
  }
  return from.getTime() <= to.getTime() ? { from, to } : { from: to, to: from };
}