import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/admin/kpi-card";
import { Panel } from "@/components/ui/panel";
import { TableWrap, THead, TH, TBody, TR, TD } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { getParticipationOverview } from "@/lib/services/participation-service";
import { formatInAppZone } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Participation · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminParticipationPage() {
  await requirePermission(PERMISSIONS.ANALYTICS_READ);
  const overview = await getParticipationOverview();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Students"
        title="Participation"
        description="Every student's event and hackathon participation in one place. Students only ever see their own record."
        action={
          <Link href="/admin/hackathons" className={buttonClasses({ size: "sm" })}>
            Hackathons
          </Link>
        }
      />

      <section aria-label="Participation totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Students participating"
          value={formatNumber(overview.participatingStudents)}
          hint={`${overview.totalStudents} active student accounts`}
          emphasis
        />
        <KpiCard
          label="Total participations"
          value={formatNumber(overview.totalParticipations)}
          hint="Event + hackathon records"
        />
        <KpiCard
          label="Hackathon participations"
          value={formatNumber(overview.totalHackathons)}
          hint="Workshop-category events"
        />
        <KpiCard
          label="Avg. per participant"
          value={
            overview.averagePerParticipant === null
              ? "—"
              : overview.averagePerParticipant.toFixed(1)
          }
          hint="Participations ÷ participating students"
        />
      </section>

      <Panel
        eyebrow="All students"
        title="Participation details"
        description="Aggregated from student-marked participation. Poll votes and anonymous reactions are never linked to a student."
      >
        {overview.rows.length === 0 ? (
          <EmptyState
            title="No student accounts yet"
            description="Participation appears once students sign in and mark events they take part in."
          />
        ) : (
          <TableWrap label="Student participation">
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
              {overview.rows.map((row) => (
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
    </div>
  );
}
