import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { StudentTabs } from "@/components/student/student-tabs";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { buttonClasses } from "@/components/ui/button";
import { requireStudentPage } from "@/lib/auth/session";
import { listPublishedEvents } from "@/lib/services/event-service";
import { getStudentParticipationIds } from "@/lib/services/participation-service";
import { formatDateRange } from "@/lib/dates";

export const metadata: Metadata = { title: "Hackathons · Student" };
export const dynamic = "force-dynamic";

export default async function StudentHackathonsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const student = await requireStudentPage("/student/hackathons");
  const params = await searchParams;
  const page = Number.parseInt(params.page ?? "1", 10);

  const result = await listPublishedEvents({ q: undefined, category: "WORKSHOP", page });
  const participating = await getStudentParticipationIds(
    student.id,
    result.items.map((event) => event.id),
  );

  const now = new Date();
  const items = [...result.items].sort((a, b) => {
    const aPast = a.endsAt.getTime() < now.getTime();
    const bPast = b.endsAt.getTime() < now.getTime();
    if (aPast !== bPast) return aPast ? 1 : -1;
    return aPast
      ? b.startsAt.getTime() - a.startsAt.getTime()
      : a.startsAt.getTime() - b.startsAt.getTime();
  });

  const buildHref = (target: number) => `/student/hackathons?page=${target}`;

  return (
    <Container className="py-8 sm:py-10">
      <StudentTabs />

      <header className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b-2 border-black pb-6">
        <div>
          <p className="type-eyebrow">Build something</p>
          <h1 className="type-title mt-1">Hackathons &amp; workshops</h1>
          <p className="mt-1 max-w-2xl text-sm font-medium text-ink-muted">
            Every hackathon and hands-on workshop on campus. Mark the ones you
            take part in to build your own record.
          </p>
        </div>
        <StatusBadge tone="warning">
          {items.length} listed
        </StatusBadge>
      </header>

      <div className="mt-6">
        {items.length === 0 ? (
          <EmptyState
            eyebrow="Hackathons"
            title="No hackathons published yet"
            description="When an administrator publishes a workshop or hackathon, it appears here with a participation button inside."
            action={
              <Link href="/events" className={buttonClasses({ size: "sm" })}>
                Browse all events
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {items.map((event) => {
              const joined = participating.has(event.id);
              return (
                <article key={event.id} className="h-full">
                  <Link
                    href={`/events/${event.slug}`}
                    className="group flex h-full flex-col rounded-2xl border-2 border-black bg-white p-5 transition-transform duration-200 hover:-translate-y-1 neo-shadow-sm sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <StatusBadge tone="warning">Hackathon</StatusBadge>
                      <span className="type-meta text-ink-muted">
                        {formatDateRange(event.startsAt, event.endsAt)}
                      </span>
                    </div>
                    <h2 className="mt-4 text-2xl font-extrabold leading-[1.05] tracking-tight group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-3xl">
                      {event.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm font-medium leading-relaxed text-ink-muted">
                      {event.summary}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                      <span className="text-xs font-medium text-ink-muted">
                        {event.location}
                      </span>
                      <span
                        className={`ml-auto inline-flex items-center gap-1 rounded-lg border-2 border-black px-3 py-1.5 text-[0.75rem] font-extrabold uppercase tracking-[0.08em] transition-transform group-hover:translate-x-0.5 ${
                          joined ? "bg-[#b7c6c2]" : "bg-[#ffe17c]"
                        }`}
                      >
                        {joined ? "Participating" : "View & join"}
                      </span>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        buildHref={buildHref}
      />
    </Container>
  );
}
