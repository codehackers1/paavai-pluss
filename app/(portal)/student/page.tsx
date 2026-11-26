import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { StudentTabs } from "@/components/student/student-tabs";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { requireStudentPage } from "@/lib/auth/session";
import { getUpcomingEvents } from "@/lib/services/event-service";
import {
  getStudentParticipation,
  isHackathon,
} from "@/lib/services/participation-service";
import { listVisibleAnnouncements } from "@/lib/services/announcement-service";
import { listPollsForVisitor } from "@/lib/services/poll-service";
import { resolveVisitorHash } from "@/lib/anonymous/identity";
import { formatInAppZone } from "@/lib/dates";

export const metadata: Metadata = { title: "Student profile" };
export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const student = await requireStudentPage();
  const visitorHash = await resolveVisitorHash();

  const [upcomingEvents, announcements, polls, participation] = await Promise.all([
    getUpcomingEvents(3),
    listVisibleAnnouncements(),
    listPollsForVisitor(visitorHash),
    getStudentParticipation(student.id),
  ]);

  const openPolls = polls.filter((poll) => poll.effectiveStatus === "OPEN").length;
  const initials = student.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const details = [
    { label: "Roll number", value: student.rollNumber },
    { label: "Department", value: student.department },
    { label: "Year", value: `Year ${student.year}` },
    { label: "Semester", value: `Semester ${student.semester}` },
    { label: "Section", value: student.section ?? "—" },
    { label: "Email", value: student.email },
    { label: "Phone", value: student.phone ?? "—" },
    {
      label: "Member since",
      value: formatInAppZone(student.createdAt, "dd MMM yyyy"),
    },
    {
      label: "Last sign-in",
      value: student.lastLoginAt
        ? formatInAppZone(student.lastLoginAt, "dd MMM yyyy, HH:mm")
        : "First sign-in",
    },
  ];

  const stats = [
    {
      label: "Events participated",
      value: participation.events,
      href: "/student/analytics",
      bg: "bg-[#ffe17c]",
    },
    {
      label: "Hackathons",
      value: participation.hackathons,
      href: "/student/hackathons",
      bg: "bg-[#b7c6c2]",
    },
    {
      label: "Live polls",
      value: openPolls,
      href: "/polls",
      bg: "bg-white",
    },
    {
      label: "Notices",
      value: announcements.length,
      href: "/announcements",
      bg: "bg-white",
    },
  ];

  return (
    <Container className="py-8 sm:py-10">
      <StudentTabs />

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b-2 border-black pb-6">
        <div>
          <p className="type-eyebrow">Student portal</p>
          <h1 className="type-title mt-1">
            Welcome back, {student.name.split(" ")[0]}.
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-muted">
            Your own participation record — only you and the administration can
            see it.
          </p>
        </div>
        <StatusBadge tone="success">Verified student</StatusBadge>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Profile card */}
        <section className="rounded-3xl border-2 border-black bg-white p-6 neo-shadow-md">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-2xl border-2 border-black bg-[#171e19] text-2xl font-extrabold tracking-tight text-[#ffe17c]">
              {initials}
            </div>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                {student.name}
              </h2>
              <p className="mt-0.5 text-sm font-medium text-ink-muted">
                {student.rollNumber} · {student.department}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid gap-x-6 gap-y-4 border-t-2 border-black/10 pt-5 sm:grid-cols-2">
            {details.map((detail) => (
              <div key={detail.label}>
                <dt className="type-meta text-ink-muted">{detail.label}</dt>
                <dd className="mt-1 text-sm font-medium text-ink-soft">{detail.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Participation snapshot + quick actions */}
        <div className="space-y-5">
          <section className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold tracking-tight">
                My participation
              </h2>
              <Link
                href="/student/analytics"
                className="text-[0.75rem] font-extrabold uppercase tracking-[0.08em] underline-offset-4 hover:underline"
              >
                Analytics →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {stats.map((stat) => (
                <Link
                  key={stat.label}
                  href={stat.href}
                  className={`rounded-xl border-2 border-black ${stat.bg} px-3 py-3 transition-transform hover:-translate-y-0.5`}
                >
                  <p className="text-2xl font-extrabold tabular-nums">{stat.value}</p>
                  <p className="mt-1 text-[0.75rem] font-extrabold uppercase tracking-[0.1em] text-black/65">
                    {stat.label}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm">
            <h2 className="text-xl font-extrabold tracking-tight">Quick actions</h2>
            <div className="mt-4 grid gap-2.5">
              <Link href="/events" className={buttonClasses({ size: "sm" })}>
                Browse events
              </Link>
              <Link
                href="/student/hackathons"
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Find a hackathon
              </Link>
              <Link
                href="/polls"
                className={buttonClasses({ variant: "ghost", size: "sm" })}
              >
                Vote in live polls
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* Participation history */}
      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow">Your record</p>
            <h2 className="type-title mt-1">Events you took part in</h2>
          </div>
          <Link
            href="/student/analytics"
            className="text-xs font-extrabold uppercase tracking-[0.08em] underline-offset-4 hover:underline"
          >
            Full analytics →
          </Link>
        </div>

        <div className="mt-4">
          {participation.items.length === 0 ? (
            <EmptyState
              eyebrow="Nothing yet"
              title="No participation recorded"
              description="Open any event and choose “I’m participating” to start building your personal activity record."
              action={
                <Link href="/events" className={buttonClasses({ size: "sm" })}>
                  Browse events
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4">
              {participation.items.slice(0, 6).map((item) => (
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
                      {item.location}
                    </p>
                  </div>
                  <span className="rounded-lg border-2 border-black bg-[#ffe17c] px-3 py-1.5 text-[0.75rem] font-extrabold uppercase tracking-[0.08em]">
                    Participating
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Next up */}
      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow">Next up</p>
            <h2 className="type-title mt-1">Upcoming events</h2>
          </div>
          <Link
            href="/events"
            className="text-xs font-extrabold uppercase tracking-[0.08em] underline-offset-4 hover:underline"
          >
            View all events →
          </Link>
        </div>

        <div className="mt-4 grid gap-4">
          {upcomingEvents.map((event) => (
            <Link
              key={event.id}
              href={`/events/${event.slug}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-black bg-white p-4 transition-transform hover:-translate-y-0.5 neo-shadow-sm"
            >
              <div>
                <p className="type-meta text-ink-muted">
                  {event.category.toLowerCase()}
                </p>
                <h3 className="mt-1 text-xl font-extrabold tracking-tight">{event.title}</h3>
                <p className="mt-1 text-sm font-medium text-ink-muted">
                  {event.location} ·{" "}
                  {formatInAppZone(event.startsAt, "dd MMM yyyy, HH:mm")}
                </p>
              </div>
              <span className="rounded-lg border-2 border-black bg-[#ffe17c] px-3 py-1.5 text-[0.75rem] font-extrabold uppercase tracking-[0.08em]">
                View →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </Container>
  );
}
