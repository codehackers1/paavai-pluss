import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { StatusBadge } from "@/components/ui/status-badge";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import {
  InterestMeter,
  type InterestMeterState,
} from "@/components/events/interest-meter";
import {
  getInterestBreakdown,
  getPublishedEventBySlug,
  getVisitorInterestDirections,
} from "@/lib/services/event-service";
import {
  countEventParticipants,
  getStudentParticipationIds,
  isHackathon,
} from "@/lib/services/participation-service";
import { getCurrentStudent } from "@/lib/auth/session";
import { resolveVisitorHash } from "@/lib/anonymous/identity";
import { formatDateRange } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";
import { toggleParticipationAction } from "@/app/(portal)/events/[slug]/actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublishedEventBySlug(slug);
  return { title: event?.title ?? "Event" };
}

export default async function EventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ participation?: string; error?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const event = await getPublishedEventBySlug(slug);
  if (!event) notFound();

  const breakdown = await getInterestBreakdown([event.id]);
  const counts = breakdown.get(event.id);

  let direction: "INTERESTED" | "NOT_INTERESTED" | null = null;
  const [visitorHash, student, participantCount] = await Promise.all([
    resolveVisitorHash(),
    getCurrentStudent(),
    countEventParticipants(event.id),
  ]);
  if (visitorHash) {
    direction =
      (await getVisitorInterestDirections(visitorHash, [event.id])).get(event.id) ?? null;
  }

  const participating = student
    ? (await getStudentParticipationIds(student.id, [event.id])).has(event.id)
    : false;

  const meterState: InterestMeterState = {
    direction,
    interested: counts?.interested ?? 0,
    notInterested: counts?.notInterested ?? 0,
  };

  return (
    <Container size="default" className="py-10 sm:py-14">
      <Link
        href="/events"
        className="inline-flex items-center rounded-lg border-2 border-black bg-white px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.08em] neo-shadow-sm"
      >
        ← All events
      </Link>

      {query.participation === "joined" ? (
        <Alert tone="success" className="mt-5">
          Participation saved. This event now appears in your student analytics.
        </Alert>
      ) : query.participation === "left" ? (
        <Alert tone="info" className="mt-5">
          Participation removed from your record.
        </Alert>
      ) : query.error ? (
        <Alert tone="danger" className="mt-5">
          {query.error}
        </Alert>
      ) : null}

      <header className="mt-6 border-b-2 border-black pb-8">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge tone="info">
            {isHackathon(event.category) ? "Hackathon" : event.category}
          </StatusBadge>
          <span className="type-meta text-ink-muted">
            {formatDateRange(event.startsAt, event.endsAt)}
          </span>
        </div>
        <h1 className="type-display mt-4">{event.title}</h1>
        <p className="mt-3 max-w-2xl text-base text-ink-soft">{event.summary}</p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-muted">
          <span>📍 {event.location}</span>
          {event.capacity ? (
            <span className="tabular-nums">
              Capacity {formatNumber(event.capacity)}
            </span>
          ) : null}
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="prose-editorial space-y-4 text-ink-soft">
          <h2 className="type-title text-ink">About this event</h2>
          <p className="whitespace-pre-line leading-relaxed">{event.description}</p>
          <p className="text-xs text-ink-muted">
            Expressing interest is not a registration — it tells the organisers
            how many students would like to attend. No account is needed.
          </p>
        </div>

        <aside className="space-y-5">
          <section
            id="participation"
            className="rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm"
          >
            <p className="type-eyebrow">Student participation</p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">
              {formatNumber(participantCount)}
            </p>
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-black/60">
              {participantCount === 1 ? "student participating" : "students participating"}
            </p>

            {student ? (
              participating ? (
                <div className="mt-4">
                  <p className="text-sm font-medium text-ink-soft">
                    You&rsquo;re on the participation list for this event.
                  </p>
                  <form action={toggleParticipationAction} className="mt-3">
                    <input type="hidden" name="eventId" value={event.id} />
                    <input type="hidden" name="slug" value={event.slug} />
                    <button
                      type="submit"
                      className={buttonClasses({ variant: "secondary", size: "sm" })}
                    >
                      Remove my participation
                    </button>
                  </form>
                </div>
              ) : (
                <form action={toggleParticipationAction} className="mt-4">
                  <input type="hidden" name="eventId" value={event.id} />
                  <input type="hidden" name="slug" value={event.slug} />
                  <button
                    type="submit"
                    className={buttonClasses({ size: "sm" })}
                  >
                    I&rsquo;m participating
                  </button>
                </form>
              )
            ) : (
              <div className="mt-4">
                <p className="text-sm font-medium text-ink-soft">
                  Sign in as a student to add this event to your own
                  participation record.
                </p>
                <Link
                  href={`/student/login?callbackUrl=${encodeURIComponent(
                    `/events/${event.slug}`,
                  )}`}
                  className={buttonClasses({
                    variant: "secondary",
                    size: "sm",
                    className: "mt-3",
                  })}
                >
                  Student sign in
                </Link>
              </div>
            )}

            <p className="mt-4 text-xs leading-relaxed text-ink-muted">
              Only your own participation is visible to you. Administrators see
              participation records for campus reporting. Voting and reactions
              always stay anonymous.
            </p>
          </section>

          <InterestMeter eventId={event.id} initial={meterState} disabled={!event.allowInterest} />
        </aside>
      </div>
    </Container>
  );
}
