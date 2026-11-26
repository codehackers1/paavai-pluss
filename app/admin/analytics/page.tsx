import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { KpiCard } from "@/components/admin/kpi-card";
import { Panel } from "@/components/ui/panel";
import { TableWrap, THead, TH, TBody, TR, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TrendChart } from "@/components/charts/trend-chart";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  getCategoryComparison,
  getDashboardKpis,
  getInterestTrend,
  getPollParticipationTrend,
  getPollPerformance,
  getTopEvents,
  resolveRange,
} from "@/lib/services/analytics-service";
import { formatInAppZone } from "@/lib/dates";
import { formatNumber, formatPercent } from "@/lib/utils";
import { getParticipationOverview } from "@/lib/services/participation-service";

export const metadata: Metadata = { title: "Analytics · Admin" };
export const dynamic = "force-dynamic";

function rangeHref(from: Date, to: Date): string {
  return `from=${formatInAppZone(from, "yyyy-MM-dd")}&to=${formatInAppZone(to, "yyyy-MM-dd")}`;
}

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.ANALYTICS_READ);
  const params = await searchParams;
  const from = typeof params.from === "string" ? params.from : undefined;
  const to = typeof params.to === "string" ? params.to : undefined;
  const range = resolveRange(from, to);

  const [
    kpis,
    interestTrend,
    participationTrend,
    categories,
    topEvents,
    pollPerformance,
    participationOverview,
  ] = await Promise.all([
    getDashboardKpis(),
    getInterestTrend(range),
    getPollParticipationTrend(range),
    getCategoryComparison(range),
    getTopEvents(range, 10),
    getPollPerformance(10),
    getParticipationOverview(),
  ]);

  const exportQuery = rangeHref(range.from, range.to);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Insight"
        title="Analytics"
        description="Every figure is aggregated from stored records. Ratios without a valid denominator are shown as insufficient."
      />

      <FilterBar action="/admin/analytics">
        <FilterField label="From">
          <Input type="date" name="from" defaultValue={formatInAppZone(range.from, "yyyy-MM-dd")} />
        </FilterField>
        <FilterField label="To">
          <Input type="date" name="to" defaultValue={formatInAppZone(range.to, "yyyy-MM-dd")} />
        </FilterField>
        <Button type="submit" variant="secondary" size="sm">
          Apply range
        </Button>
      </FilterBar>

      <section aria-label="Totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Reach"
          value={formatNumber(kpis.reach)}
          hint="Distinct anonymous devices seen"
        />
        <KpiCard
          label="Total events"
          value={formatNumber(kpis.totalEvents)}
          hint={`${kpis.publishedEvents} published`}
        />
        <KpiCard
          label="Active polls"
          value={formatNumber(kpis.activePolls)}
          hint={`${kpis.totalPollResponses} responses all-time`}
        />
        <KpiCard
          label="Avg. engagement"
          value={kpis.engagementRate === null ? "—" : formatPercent(kpis.engagementRate)}
          hint={kpis.engagementRate === null ? "Insufficient data" : "Reactions ÷ reach (approx.)"}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel eyebrow="Trend" title="Expressions of interest" description="Per day within the selected range.">
          <TrendChart data={interestTrend} label="Interests" color="#171e19" />
        </Panel>
        <Panel eyebrow="Trend" title="Poll participation" description="Accepted ballots per day within the selected range.">
          <TrendChart data={participationTrend} label="Ballots" color="#b7c6c2" />
        </Panel>
      </div>

      <Panel
        eyebrow="Engagement"
        title="Engagement by category"
        description="Events scheduled in the range, with total interest received."
        action={
          <a
            href={`/api/admin/analytics/export?dataset=categories&${exportQuery}`}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            Export CSV
          </a>
        }
      >
        {categories.length === 0 ? (
          <EmptyState title="No events in this range" />
        ) : (
          <TableWrap label="Engagement by category">
            <THead>
              <TH>Category</TH>
              <TH className="text-right">Events</TH>
              <TH className="text-right">Interests</TH>
            </THead>
            <TBody>
              {categories.map((row) => (
                <TR key={row.category}>
                  <TD>{row.category}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(row.events)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(row.interests)}</TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
        )}
      </Panel>

      <Panel
        eyebrow="Engagement"
        title="Top events"
        description="Score = interests × 3 + views × 1."
        action={
          <a
            href={`/api/admin/analytics/export?dataset=events&${exportQuery}`}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            Export CSV
          </a>
        }
      >
        {topEvents.length === 0 ? (
          <EmptyState title="No event activity in this range" />
        ) : (
          <TableWrap label="Top events">
            <THead>
              <TH>Rank</TH>
              <TH>Event</TH>
              <TH className="text-right">Interests</TH>
              <TH className="text-right">Views</TH>
              <TH className="text-right">Score</TH>
            </THead>
            <TBody>
              {topEvents.map((event, index) => (
                <TR key={event.id}>
                  <TD className="tabular-nums">{index + 1}</TD>
                  <TD>{event.title}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(event.interests)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(event.views)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(event.score)}</TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
        )}
      </Panel>

      <section aria-label="Student participation totals" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="type-eyebrow">Students</p>
            <h2 className="type-title mt-1">Participation</h2>
            <p className="mt-1 max-w-2xl text-sm font-medium text-ink-muted">
              Opt-in records from signed-in students. Poll votes and anonymous
              reactions are never linked to a student account.
            </p>
          </div>
          <Link
            href="/admin/participation"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Full participation report
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Students participating"
            value={formatNumber(participationOverview.participatingStudents)}
            hint={`${formatNumber(participationOverview.totalStudents)} active student accounts`}
            emphasis
          />
          <KpiCard
            label="Total participations"
            value={formatNumber(participationOverview.totalParticipations)}
            hint="Event + hackathon records"
          />
          <KpiCard
            label="Hackathon participations"
            value={formatNumber(participationOverview.totalHackathons)}
            hint="Workshop-category events"
          />
          <KpiCard
            label="Avg. per participant"
            value={
              participationOverview.averagePerParticipant === null
                ? "—"
                : participationOverview.averagePerParticipant.toFixed(1)
            }
            hint="Participations ÷ participating students"
          />
        </div>
      </section>

      <Panel
        eyebrow="Students"
        title="Participation by student"
        description="Every active student's own event and hackathon totals. Students only ever see their own row."
      >
        {participationOverview.rows.length === 0 ? (
          <EmptyState
            title="No student accounts yet"
            description="Participation appears once students sign in and mark the events they take part in."
          />
        ) : (
          <TableWrap label="Participation by student">
            <THead>
              <TH>Student</TH>
              <TH>Roll no.</TH>
              <TH>Department</TH>
              <TH className="text-right">Events</TH>
              <TH className="text-right">Hackathons</TH>
              <TH className="text-right">Total</TH>
              <TH>Last activity</TH>
            </THead>
            <TBody>
              {participationOverview.rows.map((row) => (
                <TR key={row.studentId}>
                  <TD>
                    <span className="font-extrabold">{row.name}</span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {row.email}
                    </span>
                  </TD>
                  <TD className="whitespace-nowrap text-xs font-bold uppercase tracking-[0.06em]">
                    {row.rollNumber}
                  </TD>
                  <TD>{row.department}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(row.events)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(row.hackathons)}</TD>
                  <TD className="text-right font-extrabold tabular-nums">
                    {formatNumber(row.total)}
                  </TD>
                  <TD className="whitespace-nowrap">
                    {row.lastAttendedAt
                      ? formatInAppZone(row.lastAttendedAt, "dd MMM yyyy")
                      : "—"}
                  </TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
        )}
      </Panel>

      <Panel
        eyebrow="Participation"
        title="Poll performance"
        description="Participation = accepted ballots ÷ reach (approx.). Individual votes are never exposed."
        action={
          <a
            href={`/api/admin/analytics/export?dataset=polls&${exportQuery}`}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            Export CSV
          </a>
        }
      >
        {pollPerformance.length === 0 ? (
          <EmptyState title="No polls yet" />
        ) : (
          <TableWrap label="Poll performance">
            <THead>
              <TH>Poll</TH>
              <TH>Status</TH>
              <TH className="text-right">Ballots</TH>
              <TH className="text-right">Reach</TH>
              <TH className="text-right">Participation</TH>
              <TH>Closes</TH>
            </THead>
            <TBody>
              {pollPerformance.map((poll) => (
                <TR key={poll.pollId}>
                  <TD>{poll.title}</TD>
                  <TD>{poll.status}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(poll.acceptedBallots)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(poll.reach)}</TD>
                  <TD className="text-right tabular-nums">
                    {poll.participationRate === null ? "—" : formatPercent(poll.participationRate)}
                  </TD>
                  <TD className="whitespace-nowrap">
                    {formatInAppZone(poll.closesAt, "dd MMM yyyy")}
                  </TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
        )}
      </Panel>
    </div>
  );
}
