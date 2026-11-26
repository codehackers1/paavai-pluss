import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import { KpiCard } from "@/components/admin/kpi-card";
import { InsightList } from "@/components/admin/insight-list";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  getCategoryComparison,
  getDashboardKpis,
  getKpiTrends,
  getPollPerformance,
  getTopEvents,
  resolveRange,
} from "@/lib/services/analytics-service";
import { generateInsights } from "@/lib/analytics/insights";
import { listAuditLogs } from "@/lib/services/audit-service";
import { formatInAppZone } from "@/lib/dates";
import { formatNumber, formatPercent } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin dashboard" };
export const dynamic = "force-dynamic";

function trendBadge(value: number | null): string | null {
  if (value === null) return null;
  const direction = value >= 0 ? "+" : "−";
  return `${direction}${Math.abs(Math.round(value))}% vs previous 30 days`;
}

function trendTone(value: number | null): "up" | "down" | "flat" {
  if (value === null) return "flat";
  if (value > 0) return "up";
  if (value < 0) return "down";
  return "flat";
}

export default async function AdminDashboardPage() {
  await requirePermission(PERMISSIONS.ANALYTICS_READ);

  const range = resolveRange();
  const [kpis, trends, topEvents, pollPerformance, audit, categories] =
    await Promise.all([
      getDashboardKpis(),
      getKpiTrends(),
      getTopEvents(range, 5),
      getPollPerformance(5),
      listAuditLogs({ pageSize: 8 }),
      getCategoryComparison(range),
    ]);

  const categoryShares = categories.reduce((sum, row) => sum + row.interests, 0);
  const leading = categories[0];
  const topCategory =
    categoryShares > 0 && leading && leading.interests / categoryShares >= 0.5
      ? { label: leading.category, interestShare: leading.interests / categoryShares }
      : undefined;

  const insights = generateInsights({
    reach: kpis.reach,
    totalEvents: kpis.totalEvents,
    publishedEvents: kpis.publishedEvents,
    activePolls: kpis.activePolls,
    totalInterests: kpis.totalInterests,
    totalPollResponses: kpis.totalPollResponses,
    engagementRate: kpis.engagementRate,
    interestAgreement: kpis.interestAgreement,
    interestTrend: trends.interests.change,
    ballotTrend: trends.ballots.change,
    topCategory,
  });

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Administration"
        title="Dashboard"
        description="Live figures derived from stored records. Metrics without a valid denominator are shown as insufficient rather than estimated."
        action={
          <Link href="/admin/events/new" className={buttonClasses({ size: "sm" })}>
            New event
          </Link>
        }
      />

      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Reach"
          value={formatNumber(kpis.reach)}
          trend={trendBadge(trends.reach.change)}
          trendTone={trendTone(trends.reach.change)}
          hint="Distinct anonymous devices"
          emphasis
        />
        <KpiCard
          label="Total events"
          value={formatNumber(kpis.totalEvents)}
          trend={trendBadge(trends.events.change)}
          trendTone={trendTone(trends.events.change)}
          hint={`${formatNumber(kpis.publishedEvents)} published`}
        />
        <KpiCard
          label="Active polls"
          value={formatNumber(kpis.activePolls)}
          trend={trendBadge(trends.polls.change)}
          trendTone={trendTone(trends.polls.change)}
          hint={`${formatNumber(kpis.totalPollResponses)} responses all-time`}
        />
        <KpiCard
          label="Avg. engagement"
          value={kpis.engagementRate === null ? "—" : formatPercent(kpis.engagementRate)}
          trend={trendBadge(trends.interests.change)}
          trendTone={trendTone(trends.interests.change)}
          hint={
            kpis.engagementRate === null
              ? "Reactions ÷ reach — needs activity"
              : "Reactions ÷ reach (approx.)"
          }
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          eyebrow="AI insights"
          title="What the data suggests"
          description="Deterministic rules over live aggregates — no external model. The numbers shown are always real."
        >
          <InsightList insights={insights} />
        </Panel>

        <Panel
          eyebrow="Quick actions"
          title="Manage content"
          description="Create or open something new for students."
        >
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/admin/events/new" className="flex items-center justify-between rounded-xl border-2 border-black bg-[#ffe17c] px-4 py-3 transition-transform hover:-translate-y-0.5">
                <span className="font-extrabold">New event</span>
                <span className="text-xs font-medium text-black/60">Draft or schedule →</span>
              </Link>
            </li>
            <li>
              <Link href="/admin/polls/new" className="flex items-center justify-between rounded-xl border-2 border-black bg-[#b7c6c2] px-4 py-3 transition-transform hover:-translate-y-0.5">
                <span className="font-extrabold">New poll</span>
                <span className="text-xs font-medium text-black/60">Open to every visitor →</span>
              </Link>
            </li>
            <li>
              <Link href="/admin/announcements/new" className="flex items-center justify-between rounded-xl border-2 border-black bg-white px-4 py-3 transition-transform hover:-translate-y-0.5">
                <span className="font-extrabold">New announcement</span>
                <span className="text-xs font-medium text-black/60">Reach the campus feed →</span>
              </Link>
            </li>
            <li>
              <Link href="/admin/analytics" className="flex items-center justify-between rounded-xl border-2 border-black bg-[#171e19] px-4 py-3 text-white transition-transform hover:-translate-y-0.5">
                <span className="font-extrabold">Open analytics</span>
                <span className="text-xs font-medium text-[#b7c6c2]">Trends, categories, exports →</span>
              </Link>
            </li>
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          eyebrow="Engagement"
          title="Top events"
          description="Ranked by interests × 3 + views, within the last 30 days."
        >
          {topEvents.length === 0 ? (
            <EmptyState
              title="No event activity yet"
              description="Rankings appear once events are published and students engage."
            />
          ) : (
            <ol className="divide-y divide-line text-sm">
              {topEvents.map((event, index) => (
                <li key={event.id} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="flex items-baseline gap-3">
                    <span className="type-meta text-ink-muted">{index + 1}</span>
                    <span className="font-medium">{event.title}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-ink-muted">
                    {formatNumber(event.interests)} interests · {formatNumber(event.views)} views
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel
          eyebrow="Participation"
          title="Recent polls"
          description="Participation is accepted ballots ÷ reach (approx.)."
        >
          {pollPerformance.length === 0 ? (
            <EmptyState title="No polls yet" description="Create a poll to start collecting anonymous votes." />
          ) : (
            <ul className="divide-y divide-line text-sm">
              {pollPerformance.map((poll) => (
                <li key={poll.pollId} className="flex items-center justify-between gap-4 py-2.5">
                  <Link href={`/admin/polls/${poll.pollId}`} className="truncate font-medium hover:underline">
                    {poll.title}
                  </Link>
                  <span className="shrink-0 tabular-nums text-ink-muted">
                    {formatNumber(poll.acceptedBallots)} ballots ·{" "}
                    {poll.participationRate === null ? "—" : formatPercent(poll.participationRate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        eyebrow="Accountability"
        title="Recent admin activity"
        description="A tamper-evident, append-only trail. Vote choices are never recorded."
        action={
          <Link href="/admin/audit" className={buttonClasses({ variant: "ghost", size: "sm" })}>
            Full audit log
          </Link>
        }
      >
        {audit.items.length === 0 ? (
          <EmptyState title="No activity recorded yet" />
        ) : (
          <ul className="divide-y divide-line text-sm">
            {audit.items.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="font-mono text-xs">{entry.action}</span>
                <span className="text-xs text-ink-muted">
                  {entry.actor?.email ?? "system"} ·{" "}
                  {formatInAppZone(entry.createdAt, "dd MMM yyyy, HH:mm")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}