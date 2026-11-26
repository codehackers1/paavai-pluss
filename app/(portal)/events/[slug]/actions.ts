"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth/session";
import { toAppError } from "@/lib/errors";
import { toggleStudentParticipation } from "@/lib/services/participation-service";

/**
 * Opt-in participation toggle for signed-in students. This is the only
 * identified action on the platform: it records that a student took part in a
 * specific event, and nothing else. Anonymous visitors are sent to sign in.
 */
export async function toggleParticipationAction(
  formData: FormData,
): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const returnTo = slug ? `/events/${slug}` : "/events";
  if (!eventId) redirect("/events");

  const student = await getCurrentStudent();
  if (!student) {
    redirect(
      `/student/login?callbackUrl=${encodeURIComponent(returnTo)}`,
    );
  }

  let query = "participation=joined";
  try {
    const result = await toggleStudentParticipation(student.id, eventId);
    query = `participation=${result}`;
  } catch (error) {
    query = `error=${encodeURIComponent(toAppError(error).message)}`;
  }

  revalidatePath("/student");
  revalidatePath("/student/hackathons");
  revalidatePath("/student/analytics");
  revalidatePath("/admin/participation");
  revalidatePath("/admin/analytics");
  revalidatePath("/admin/hackathons");
  revalidatePath(`/admin/events/${eventId}`);
  revalidatePath(returnTo);

  redirect(`${returnTo}?${query}#participation`);
}
