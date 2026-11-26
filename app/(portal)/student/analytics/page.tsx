import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { StudentTabs } from "@/components/student/student-tabs";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { requireStudentPage } from "@/lib/auth/session";
import {
  getStudentParticipation,
  isHackathon,
} from "@/lib/services/participation-service";
import { formatInAppZone } from "@/lib/dates";

export const metadata: Metadata = { title: "My analytics · Student" };
export const dynamic = "force-dynamic";

export default async function StudentAnalyticsPage() {
  const student = await requireStudentPage("/student/analytics");
  const participation = await getStudentParticipation(student.id);

  const categoryCounts = new Map<string, number>();
  for (const item of participation.items) {
    const key = isHackathon(item.category) ? "HACKATHON" : item.category;
    categoryCounts.set(key, (categoryCounts.get(key) ?? 0) + 1);
  }
  const categories = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...categories.map(([, count]) => count));

  const kpis = [
    { label: "Events participated", value: participation.events },
    { label: "Hackathons", value: participation.hackathons },
    { label: "Total activities", value: participation.total },
    {
      label: "Last activity",
      value: participation.lastAttendedAt
        ? formatInAppZone(participation.lastAttendedAt, "dd MMM yyyy")
        : "—",
    },
  ];

  return (
    <Container className="py-8 sm:py-10">
      <StudentTabs />

      <header className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b-2 border-black pb-6">
        <div>
          <p className="type-eyebrow">Your record only</p>
          <h1 className="type-title mt-1">My participation analytics</h1>
          <p className="mt-1 max-w-2xl text-sm font-medium text-ink-muted">
            A private summary of the events and hackathons you chose to take
            part in. No other student&rsquo;s record is visible here.
          </p>
        </div>
        <StatusBadge tone="success">{student.rollNumber}</StatusBadge>
      </header>

      <section aria-label="Participation totals" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border-2 border-black bg-white px-5 py-4 neo-shadow-sm"
          >
            <p className="type-eyebrow">{kpi.label}</p>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm">
          <p className="type-eyebrow">Breakdown</p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight">
            Participation by category
          </h2>
          {categories.length === 0 ? (
            <p className="mt-4 text-sm font-medium text-ink-muted">
              Nothing to chart yet — join an event to see your breakdown.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {categories.map(([category, count]) => (
                <div key={category}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[0.75rem] font-extrabold uppercase tracking-[0.1em] text-black/70">
                      {category === "HACKATHON" ? "Hackathon" : category.toLowerCase()}
                    </span>
                    <span className="text-sm font-extrabold tabular-nums">{count}</span>
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full border-2 border-black bg-[#b7c6c2]">
                    <div
                      className="h-full rounded-full bg-[#171e19]"
                      style={{ width: `${Math.round((count / max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border-2 border-black bg-[#171e19] p-5 text-white neo-shadow-sm">
          <p className="type-eyebrow text-[#b7c6c2]">How this works</p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight">
            Your record, kept separate
          </h2>
          <ul className="mt-4 space-y-3 text-sm font-medium leading-relaxed text-[#b7c6c2]">
            <li>
              Participation is added only when you choose{" "}
              <span className="text-[#ffe17c]">&ldquo;I&rsquo;m participating&rdquo;</span>{" "}
              on an event.
            </li>
            <li>
              Polls and event reactions stay anonymous — they are never linked
              to your student account.
            </li>
            <li>
              Administrators see campus-wide participation for reporting; other
              students never see your record.
            </li>
          </ul>
          <Link
            href="/student"
            className="mt-5 inline-flex rounded-xl border-2 border-[#b7c6c2] bg-[#ffe17c] px-4 py-2 text-xs font-extrabold uppercase tracking-[0.08em] text-black"
          >
            Back to overview
          </Link>
        </section>
      </div>

      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow">Timeline</p>
            <h2 className="type-title mt-1">Every activity on record</h2>
          </div>
          <Link
            href="/events"
            className="text-xs font-extrabold uppercase tracking-[0.08em] underline-offset-4 hover:underline"
          >
            Add another →
          </Link>
        </div>

        <div className="mt-4">
          {participation.items.length === 0 ? (
            <EmptyState
              eyebrow="No data yet"
              title="Your analytics will appear here"
              description="Join an event or hackathon to start building your own participation record."
              action={
                <Link href="/events" className={buttonClasses({ size: "sm" })}>
                  Browse events
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4">
              {participation.items.map((item) => (
                <Link
                  key={item.id}
                  href={`/events/${item.slug}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-black bg-white p-4 transition-transform hover:-translate-y-0.5 neo-shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={isHackathon(item.category) ? "warning" : "info"}>
                        {isHackathon(item.category) ? "Hackathon" : item.category.toLowerCase()}
                      </StatusBadge>
                      <span className="type-meta text-ink-muted">
                        {formatInAppZone(item.startsAt, "dd MMM yyyy")}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-xl font-extrabold tracking-tight">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-ink-muted">
                      {item.location} · recorded{" "}
                      {formatInAppZone(item.attendedAt, "dd MMM yyyy")}
                    </p>
                  </div>
                  <span className="rounded-lg border-2 border-black bg-[#b7c6c2] px-3 py-1.5 text-[0.75rem] font-extrabold uppercase tracking-[0.08em]">
                    Participating
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </Container>
  );
}
