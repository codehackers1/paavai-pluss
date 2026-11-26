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
import { announcementFormSchema } from "@/lib/validation/announcement";
import { recordAudit } from "@/lib/services/audit-service";
import {
  createAnnouncement,
  transitionAnnouncement,
  updateAnnouncement,
  type AnnouncementTransition,
} from "@/lib/services/announcement-service";

function parseAnnouncementForm(formData: FormData) {
  return announcementFormSchema.safeParse({
    title: stringField(formData, "title"),
    body: stringField(formData, "body"),
    priority: stringField(formData, "priority"),
    publishedAt: stringField(formData, "publishedAt"),
    expiresAt: stringField(formData, "expiresAt"),
  });
}

export const createAnnouncementAction: FormAction = async (_previous, formData) => {
  const parsed = parseAnnouncementForm(formData);
  if (!parsed.success) return zodFailure(parsed.error);

  let createdId: string;
  try {
    const actor = await requirePermission(PERMISSIONS.ANNOUNCEMENTS_WRITE);
    const announcement = await createAnnouncement(parsed.data, actor);
    createdId = announcement.id;
    await recordAudit({
      actorUserId: actor.id,
      action: "announcements.created",
      entityType: "Announcement",
      entityId: announcement.id,
    });
  } catch (error) {
    return failureState(error);
  }

  revalidatePath("/admin/announcements");
  redirect(`/admin/announcements/${createdId}?created=1`);
};

export const updateAnnouncementAction: FormAction = async (_previous, formData) => {
  const id = stringField(formData, "id");
  if (!id) return { ok: false, message: "Missing announcement reference." };

  const parsed = parseAnnouncementForm(formData);
  if (!parsed.success) return zodFailure(parsed.error);

  try {
    const actor = await requirePermission(PERMISSIONS.ANNOUNCEMENTS_WRITE);
    await updateAnnouncement(id, parsed.data);
    await recordAudit({
      actorUserId: actor.id,
      action: "announcements.updated",
      entityType: "Announcement",
      entityId: id,
    });
  } catch (error) {
    return failureState(error);
  }

  revalidatePath("/admin/announcements");
  revalidatePath(`/admin/announcements/${id}`);
  return successState("Announcement saved.");
};

const TRANSITIONS: readonly AnnouncementTransition[] = [
  "publish",
  "unpublish",
  "archive",
];

export async function transitionAnnouncementAction(formData: FormData): Promise<void> {
  const id = stringField(formData, "id");
  const raw = stringField(formData, "transition");
  if (!id || !TRANSITIONS.includes(raw as AnnouncementTransition)) {
    redirect("/admin/announcements?error=Unsupported%20announcement%20action.");
  }
  const transition = raw as AnnouncementTransition;

  try {
    const actor = await requirePermission(PERMISSIONS.ANNOUNCEMENTS_WRITE);
    const announcement = await transitionAnnouncement(id, transition);
    await recordAudit({
      actorUserId: actor.id,
      action: `announcements.${transition}`,
      entityType: "Announcement",
      entityId: id,
      metadata: { status: announcement.status },
    });
  } catch (error) {
    const message = toAppError(error).message;
    redirect(`/admin/announcements/${id}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/admin/announcements");
  revalidatePath(`/admin/announcements/${id}`);
  redirect(`/admin/announcements/${id}`);
}
