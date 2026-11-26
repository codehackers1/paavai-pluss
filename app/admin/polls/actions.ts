"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { toAppError } from "@/lib/errors";
import {
  failureState,
  jsonField,
  stringField,
  successState,
  zodFailure,
  type FormAction,
} from "@/lib/admin/form";
import { pollFormSchema } from "@/lib/validation/poll";
import { recordAudit } from "@/lib/services/audit-service";
import {
  createPoll,
  transitionPoll,
  updatePoll,
  type PollTransition,
} from "@/lib/services/poll-service";

interface RawOption {
  label?: string;
  description?: string;
}

function parsePollForm(formData: FormData) {
  const options = jsonField<RawOption[]>(formData, "options", []);
  return pollFormSchema.safeParse({
    title: stringField(formData, "title"),
    description: stringField(formData, "description"),
    opensAt: stringField(formData, "opensAt"),
    closesAt: stringField(formData, "closesAt"),
    allowMultiple: formData.get("allowMultiple"),
    maxSelections: stringField(formData, "maxSelections"),
    resultsVisibility: stringField(formData, "resultsVisibility"),
    options: options.map((option) => ({
      label: (option.label ?? "").trim(),
      description: (option.description ?? "").trim(),
    })),
  });
}

export const createPollAction: FormAction = async (_previous, formData) => {
  const parsed = parsePollForm(formData);
  if (!parsed.success) return zodFailure(parsed.error);

  let createdId: string;
  try {
    const actor = await requirePermission(PERMISSIONS.POLLS_WRITE);
    const poll = await createPoll(parsed.data, actor);
    createdId = poll.id;
    await recordAudit({
      actorUserId: actor.id,
      action: "polls.created",
      entityType: "Poll",
      entityId: poll.id,
    });
  } catch (error) {
    return failureState(error);
  }

  revalidatePath("/admin/polls");
  redirect(`/admin/polls/${createdId}?created=1`);
};

export const updatePollAction: FormAction = async (_previous, formData) => {
  const id = stringField(formData, "id");
  if (!id) return { ok: false, message: "Missing poll reference." };

  const parsed = parsePollForm(formData);
  if (!parsed.success) return zodFailure(parsed.error);

  try {
    const actor = await requirePermission(PERMISSIONS.POLLS_WRITE);
    await updatePoll(id, parsed.data);
    await recordAudit({
      actorUserId: actor.id,
      action: "polls.updated",
      entityType: "Poll",
      entityId: id,
    });
  } catch (error) {
    return failureState(error);
  }

  revalidatePath("/admin/polls");
  revalidatePath(`/admin/polls/${id}`);
  return successState("Poll saved.");
};

const TRANSITIONS: readonly PollTransition[] = ["publish", "close", "archive"];

export async function transitionPollAction(formData: FormData): Promise<void> {
  const id = stringField(formData, "id");
  const raw = stringField(formData, "transition");
  if (!id || !TRANSITIONS.includes(raw as PollTransition)) {
    redirect("/admin/polls?error=Unsupported%20poll%20action.");
  }
  const transition = raw as PollTransition;

  try {
    const actor = await requirePermission(PERMISSIONS.POLLS_WRITE);
    const poll = await transitionPoll(id, transition);
    await recordAudit({
      actorUserId: actor.id,
      action: `polls.${transition}`,
      entityType: "Poll",
      entityId: id,
      metadata: { status: poll.status },
    });
  } catch (error) {
    const message = toAppError(error).message;
    redirect(`/admin/polls/${id}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/admin/polls");
  revalidatePath(`/admin/polls/${id}`);
  redirect(`/admin/polls/${id}`);
}
