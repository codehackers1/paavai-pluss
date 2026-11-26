"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { toAppError } from "@/lib/errors";
import {
  failureState,
  stringField,
  successState,
  zodFailure,
  type FormAction,
} from "@/lib/admin/form";
import { eventFormSchema } from "@/lib/validation/event";
import { recordAudit } from "@/lib/services/audit-service";
import {
  createEvent,
  transitionEvent,
  updateEvent,
  type EventTransition,
} from "@/lib/services/event-service";

function parseEventForm(formData: FormData) {
  return eventFormSchema.safeParse({
    title: stringField(formData, "title"),
    summary: stringField(formData, "summary"),
    description: stringField(formData, "description"),
    category: stringField(formData, "category"),
    location: stringField(formData, "location"),
    startsAt: stringField(formData, "startsAt"),
    endsAt: stringField(formData, "endsAt"),
    allowInterest: formData.get("allowInterest"),
    capacity: stringField(formData, "capacity"),
    imageUrl: stringField(formData, "imageUrl"),
    scheduledFor: stringField(formData, "scheduledFor"),
  });
}

export const createEventAction: FormAction = async (_previous, formData) => {
  const parsed = parseEventForm(formData);
  if (!parsed.success) return zodFailure(parsed.error);

  let createdId: string;
  try {
    const actor = await requirePermission(PERMISSIONS.EVENTS_WRITE);
    const event = await createEvent(parsed.data, actor);
    createdId = event.id;
    await recordAudit({
      actorUserId: actor.id,
      action: "events.created",
      entityType: "Event",
      entityId: event.id,
      metadata: { status: event.status },
    });
  } catch (error) {
    return failureState(error);
  }

  revalidatePath("/admin/events");
  redirect(`/admin/events/${createdId}?created=1`);
};

export const updateEventAction: FormAction = async (_previous, formData) => {
  const id = stringField(formData, "id");
  if (!id) return { ok: false, message: "Missing event reference." };

  const parsed = parseEventForm(formData);
  if (!parsed.success) return zodFailure(parsed.error);

  try {
    const actor = await requirePermission(PERMISSIONS.EVENTS_WRITE);
    await updateEvent(id, parsed.data);
    await recordAudit({
      actorUserId: actor.id,
      action: "events.updated",
      entityType: "Event",
      entityId: id,
    });
  } catch (error) {
    return failureState(error);
  }

  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${id}`);
  return successState("Event saved.");
};

const TRANSITIONS: readonly EventTransition[] = [
  "publish",
  "cancel",
  "archive",
];

export async function transitionEventAction(formData: FormData): Promise<void> {
  const id = stringField(formData, "id");
  const raw = stringField(formData, "transition");
  if (!id || !TRANSITIONS.includes(raw as EventTransition)) {
    redirect("/admin/events?error=Unsupported%20event%20action.");
  }
  const transition = raw as EventTransition;

  try {
    const actor = await requirePermission(PERMISSIONS.EVENTS_WRITE);
    const event = await transitionEvent(id, transition);
    await recordAudit({
      actorUserId: actor.id,
      action: `events.${transition}`,
      entityType: "Event",
      entityId: id,
      metadata: { status: event.status },
    });
  } catch (error) {
    const message = toAppError(error).message;
    redirect(`/admin/events/${id}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${id}`);
  redirect(`/admin/events/${id}`);
}
