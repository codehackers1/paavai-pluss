import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import { EventForm } from "@/components/admin/event-form";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { createEventAction } from "@/app/admin/events/actions";
import { toDateTimeLocalValue, addDays } from "@/lib/dates";
import { eventCategoryValues } from "@/lib/validation/event";

export const metadata: Metadata = { title: "New event · Admin" };
export const dynamic = "force-dynamic";

export default async function NewEventPage() {
  await requirePermission(PERMISSIONS.EVENTS_WRITE);

  const start = addDays(new Date(), 7);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start);
  end.setHours(16, 0, 0, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Events"
        title="New event"
        description="Events are created as drafts. Publish now, or set a scheduled publication time."
        action={
          <Link href="/admin/events" className="type-meta text-ink-muted hover:text-ink">
            ← All events
          </Link>
        }
      />
      <Panel title="Event details">
        <EventForm
          action={createEventAction}
          submitLabel="Create event"
          values={{
            title: "",
            summary: "",
            description: "",
            category: eventCategoryValues[0],
            location: "",
            startsAt: toDateTimeLocalValue(start),
            endsAt: toDateTimeLocalValue(end),
            allowInterest: true,
            capacity: "",
            imageUrl: "",
            scheduledFor: "",
          }}
        />
      </Panel>
    </div>
  );
}
