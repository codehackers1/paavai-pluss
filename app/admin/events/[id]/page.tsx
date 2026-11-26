import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import { Alert } from "@/components/ui/alert";
import { StatusPill } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { TableWrap, THead, TH, TBody, TR, TD } from "@/components/ui/table";
import { EventForm } from "@/components/admin/event-form";
import { TransitionBar, type Transition } from "@/components/admin/transition-bar";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { getEventById } from "@/lib/services/event-service";
import { getEventParticipants, isHackathon } from "@/lib/services/participation-service";
import { updateEventAction, transitionEventAction } from "@/app/admin/events/actions";
import { formatInAppZone, toDateTimeLocalValue } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const event = await getEventById(id);
  return { title: event ? `${event.title} · Admin` : "Event · Admin" };
}

function transitionsFor(status: string): Transition[] {
  switch (status) {
    case "DRAFT":
      return [
        { value: "publish", label: "Publish", variant: "primary" },
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this draft? Archived events cannot be edited.",
        },
      ];
    case "SCHEDULED":
      return [
        { value: "publish", label: "Publish now", variant: "primary" },
        {
          value: "cancel",
          label: "Cancel",
          variant: "danger",
          confirm: "Cancel this scheduled event?",
        },
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this event?",
        },
      ];
    case "PUBLISHED":
      return [
        {
          value: "cancel",
          label: "Cancel event",
          variant: "danger",
          confirm: "Cancel this published event?",
        },
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this event? It will disappear from student listings.",
        },
      ];
    case "CANCELLED":
      return [
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this cancelled event?",
        },
      ];
    default:
      return [];
  }
}

export default async function EditEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.EVENTS_WRITE);
  const { id } = await params;
  const query = await searchParams;

  const event = await getEventById(id);
  if (!event) notFound();

  const participants = await getEventParticipants(event.id);
  const errorMessage = typeof query.error === "string" ? query.error : undefined;
  const transitions = transitionsFor(event.status);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Events"
        title={event.title}
        description={`Slug: ${event.slug}`}
        action={
          <Link href="/admin/events" className="type-meta text-ink-muted hover:text-ink">
            ← All events
          </Link>
        }
      />

      {query.created === "1" ? <Alert tone="success">Event created.</Alert> : null}
      {errorMessage ? <Alert tone="danger">{errorMessage}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel title="Edit event">
          <EventForm
            action={updateEventAction}
            submitLabel="Save changes"
            values={{
              id: event.id,
              title: event.title,
              summary: event.summary,
              description: event.description,
              category: event.category,
              location: event.location,
              startsAt: toDateTimeLocalValue(event.startsAt),
              endsAt: toDateTimeLocalValue(event.endsAt),
              allowInterest: event.allowInterest,
              capacity: event.capacity === null ? "" : String(event.capacity),
              imageUrl: event.imageUrl ?? "",
              scheduledFor: event.scheduledFor
                ? toDateTimeLocalValue(event.scheduledFor)
                : "",
            }}
          />
        </Panel>

        <div className="space-y-6">
          <Panel eyebrow="Status" title="Lifecycle">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={event.status} />
              {event.publishedAt ? (
                <span className="text-xs text-ink-muted">
                  Published {formatInAppZone(event.publishedAt, "dd MMM yyyy, HH:mm")}
                </span>
              ) : null}
            </div>
            {transitions.length > 0 ? (
              <div className="mt-4">
                <TransitionBar
                  action={transitionEventAction}
                  id={event.id}
                  fieldName="transition"
                  transitions={transitions}
                />
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-muted">
                Archived events have no further actions.
              </p>
            )}
          </Panel>

          <Panel eyebrow="Engagement" title="Interest">
            <p className="font-display text-3xl font-semibold tabular-nums">
              {formatNumber(event._count.interests)}
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Anonymous reactions from distinct devices. Only aggregate counts
              are shown — individual identities are never stored or joined to
              poll or vote data.
            </p>
            {event.allowInterest ? null : (
              <p className="mt-3 text-xs text-ink-muted">
                This event is not currently accepting expressions of interest.
              </p>
            )}
          </Panel>

          {event.status === "PUBLISHED" ? (
            <Link
              href={`/events/${event.slug}`}
              className="type-meta text-ink-muted hover:text-ink"
            >
              View on public site →
            </Link>
          ) : null}
        </div>
      </div>

      <Panel
        eyebrow={isHackathon(event.category) ? "Hackathon" : "Participation"}
        title="Students taking part"
        description="Signed-in students who marked this event on their own record. Only named, opt-in participation appears here — anonymous reactions and poll votes are never linked to a student."
        action={
          <Link href="/admin/participation" className="type-meta text-ink-muted hover:text-ink">
            All participation →
          </Link>
        }
      >
        {participants.length === 0 ? (
          <EmptyState
            title="No participation yet"
            description="Students add themselves from the public event page after signing in."
          />
        ) : (
          <>
            <p className="mb-4 text-sm font-medium text-ink-muted">
              <span className="font-extrabold text-black tabular-nums">
                {formatNumber(participants.length)}
              </span>{" "}
              {participants.length === 1 ? "student has" : "students have"} marked
              this event as participated.
            </p>
            <TableWrap label="Event participants">
              <THead>
                <TH>Student</TH>
                <TH>Roll no.</TH>
                <TH>Department</TH>
                <TH>Year</TH>
                <TH>Section</TH>
                <TH>Recorded</TH>
              </THead>
              <TBody>
                {participants.map((participant) => (
                  <TR key={participant.studentId}>
                    <TD>
                      <span className="font-extrabold">{participant.name}</span>
                      <span className="mt-0.5 block text-xs text-ink-muted">
                        {participant.email}
                      </span>
                    </TD>
                    <TD className="whitespace-nowrap text-xs font-bold uppercase tracking-[0.06em]">
                      {participant.rollNumber}
                    </TD>
                    <TD>{participant.department}</TD>
                    <TD className="tabular-nums">Year {participant.year}</TD>
                    <TD>{participant.section ?? "—"}</TD>
                    <TD className="whitespace-nowrap">
                      {formatInAppZone(participant.attendedAt, "dd MMM yyyy, HH:mm")}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </TableWrap>
          </>
        )}
      </Panel>
    </div>
  );
}
