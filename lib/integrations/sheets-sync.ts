import { prisma } from "@/lib/db/client";
import {
  isGoogleSheetsConfigured,
  upsertSheetRow,
  type SheetResult,
} from "@/lib/integrations/google-sheets";
import {
  SHEET_KEYS,
  SHEET_NAMES,
  adminSheetRow,
  announcementSheetRow,
  eventSheetRow,
  hackathonSheetRow,
  isHackathonCategory,
  participationSheetRow,
  pollSheetRow,
  studentSheetRow,
} from "@/lib/integrations/sheets-payloads";

/**
 * Entity-level mirroring into Google Sheets.
 *
 * Every exported `sync*` function is safe to call from a server action after
 * the database write: it resolves its own data, never throws, and stays out of
 * the response path. When the integration is not configured it is a no-op.
 */

async function runSafely(
  label: string,
  operation: () => Promise<unknown>,
): Promise<void> {
  try {
    await operation();
  } catch (error) {
    console.warn(
      `[google-sheets] ${label} sync failed (database read): ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

function queue(label: string, operation: () => Promise<unknown>): void {
  if (!isGoogleSheetsConfigured()) return;
  // Fire-and-forget: a Sheets outage must never delay or fail the request.
  void runSafely(label, operation);
}

/** Awaitable variant used by the backfill CLI and tests. */
export async function syncAdminNow(userId: string): Promise<SheetResult | null> {
  if (!isGoogleSheetsConfigured()) return null;
  const admin = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: { include: { role: true } } },
  });
  if (!admin) return null;
  return upsertSheetRow(
    SHEET_NAMES.admins,
    SHEET_KEYS.admin(admin.id),
    adminSheetRow(admin),
  );
}

export function syncAdminById(userId: string): void {
  queue("admin", () => syncAdminNow(userId));
}

export async function syncStudentNow(studentId: string): Promise<SheetResult | null> {
  if (!isGoogleSheetsConfigured()) return null;
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      participations: {
        select: { attendedAt: true, event: { select: { category: true } } },
      },
    },
  });
  if (!student) return null;

  const total = student.participations.length;
  const hackathons = student.participations.filter((row) =>
    isHackathonCategory(row.event.category),
  ).length;
  const lastAttendedAt = student.participations.reduce<Date | null>(
    (latest, row) => (!latest || row.attendedAt > latest ? row.attendedAt : latest),
    null,
  );

  return upsertSheetRow(
    SHEET_NAMES.students,
    SHEET_KEYS.student(student.id),
    studentSheetRow(student, {
      total,
      events: total - hackathons,
      hackathons,
      lastAttendedAt,
    }),
  );
}

export function syncStudentById(studentId: string): void {
  queue("student", () => syncStudentNow(studentId));
}

export async function syncEventNow(eventId: string): Promise<SheetResult | null> {
  if (!isGoogleSheetsConfigured()) return null;
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      _count: { select: { interests: true, participations: true } },
    },
  });
  if (!event) return null;

  const counts = {
    interests: event._count.interests,
    participants: event._count.participations,
  };

  const primary = await upsertSheetRow(
    SHEET_NAMES.events,
    SHEET_KEYS.event(event.id),
    eventSheetRow(event, counts),
  );

  if (isHackathonCategory(event.category)) {
    const hackathon = await upsertSheetRow(
      SHEET_NAMES.hackathons,
      SHEET_KEYS.hackathon(event.id),
      hackathonSheetRow(event, { participants: counts.participants }),
    );
    if (!hackathon.ok) return hackathon;
  }

  return primary;
}

export function syncEventById(eventId: string): void {
  queue("event", () => syncEventNow(eventId));
}

export async function syncAnnouncementNow(
  announcementId: string,
): Promise<SheetResult | null> {
  if (!isGoogleSheetsConfigured()) return null;
  const announcement = await prisma.announcement.findUnique({
    where: { id: announcementId },
    include: { createdBy: { select: { name: true, email: true } } },
  });
  if (!announcement) return null;
  return upsertSheetRow(
    SHEET_NAMES.announcements,
    SHEET_KEYS.announcement(announcement.id),
    announcementSheetRow(announcement),
  );
}

export function syncAnnouncementById(announcementId: string): void {
  queue("announcement", () => syncAnnouncementNow(announcementId));
}

export async function syncPollNow(pollId: string): Promise<SheetResult | null> {
  if (!isGoogleSheetsConfigured()) return null;
  const poll = await prisma.poll.findUnique({
    where: { id: pollId },
    include: {
      options: { orderBy: { position: "asc" } },
      _count: { select: { ballots: true } },
    },
  });
  if (!poll) return null;
  return upsertSheetRow(
    SHEET_NAMES.polls,
    SHEET_KEYS.poll(poll.id),
    pollSheetRow(poll),
  );
}

export function syncPollById(pollId: string): void {
  queue("poll", () => syncPollNow(pollId));
}

export interface ParticipationSyncInput {
  participationId: string;
  studentId: string;
  eventId: string;
  status: "ACTIVE" | "REMOVED";
  attendedAt: Date | null;
}

export async function syncParticipationNow({
  participationId,
  studentId,
  eventId,
  status,
  attendedAt,
}: ParticipationSyncInput): Promise<SheetResult | null> {
  if (!isGoogleSheetsConfigured()) return null;
  const [student, event] = await Promise.all([
    prisma.student.findUnique({ where: { id: studentId } }),
    prisma.event.findUnique({ where: { id: eventId } }),
  ]);
  if (!student || !event) return null;

  const sheetKey = `${SHEET_KEYS.participation(participationId)}${
    status === "REMOVED" ? ":removed" : ""
  }`;
  const result = await upsertSheetRow(
    SHEET_NAMES.participation,
    sheetKey,
    participationSheetRow({
      participationId,
      student,
      event,
      status,
      attendedAt,
      sheetKey,
    }),
  );

  // Participation changes the student's own totals.
  await syncStudentNow(student.id).catch(() => null);
  return result;
}

export function syncParticipation(input: ParticipationSyncInput): void {
  queue("participation", () => syncParticipationNow(input));
}
