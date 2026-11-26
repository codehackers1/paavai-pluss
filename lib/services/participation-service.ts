import { EventCategory } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { syncParticipation } from "@/lib/integrations/sheets-sync";
import { visitorVisibleEventWhere } from "@/lib/services/event-service";

/**
 * Hackathons live in the WORKSHOP category. Keeping one predicate here means
 * student, admin and public views all agree on what counts as a hackathon.
 */
export const HACKATHON_CATEGORY = EventCategory.WORKSHOP;

export function isHackathon(category: EventCategory | string): boolean {
  return category === HACKATHON_CATEGORY;
}

export interface ParticipantEvent {
  id: string;
  slug: string;
  title: string;
  category: EventCategory;
  location: string;
  startsAt: Date;
  endsAt: Date;
  attendedAt: Date;
}

export interface StudentParticipation {
  total: number;
  events: number;
  hackathons: number;
  lastAttendedAt: Date | null;
  items: ParticipantEvent[];
}

/** One student's own participation record — never another student's data. */
export async function getStudentParticipation(
  studentId: string,
): Promise<StudentParticipation> {
  const rows = await prisma.studentParticipation.findMany({
    where: { studentId },
    orderBy: { event: { startsAt: "desc" } },
    select: {
      attendedAt: true,
      event: {
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          location: true,
          startsAt: true,
          endsAt: true,
        },
      },
    },
  });

  const items: ParticipantEvent[] = rows.map((row) => ({
    ...row.event,
    attendedAt: row.attendedAt,
  }));
  const hackathons = items.filter((item) => isHackathon(item.category)).length;

  return {
    total: items.length,
    events: items.length - hackathons,
    hackathons,
    lastAttendedAt: rows[0]?.attendedAt ?? null,
    items,
  };
}

/** Which of the supplied events this student has already marked. */
export async function getStudentParticipationIds(
  studentId: string,
  eventIds: string[],
): Promise<Set<string>> {
  if (eventIds.length === 0) return new Set();
  const rows = await prisma.studentParticipation.findMany({
    where: { studentId, eventId: { in: eventIds } },
    select: { eventId: true },
  });
  return new Set(rows.map((row) => row.eventId));
}

export type ToggleParticipationResult = "joined" | "left";

/**
 * Toggle a signed-in student's participation for a published event.
 * Anonymous visitors cannot use this — it is the one opt-in, identified action
 * on the platform, and it stores only (student, event, timestamp).
 */
export async function toggleStudentParticipation(
  studentId: string,
  eventId: string,
): Promise<ToggleParticipationResult> {
  const now = new Date();
  const event = await prisma.event.findFirst({
    where: { id: eventId, AND: [visitorVisibleEventWhere(now)] },
    select: { id: true, status: true },
  });
  if (!event) throw new NotFoundError("Event not found.");
  if (event.status === "CANCELLED") {
    throw new ConflictError("This event was cancelled.");
  }

  const existing = await prisma.studentParticipation.findUnique({
    where: { studentId_eventId: { studentId, eventId } },
  });

  if (existing) {
    await prisma.studentParticipation.delete({ where: { id: existing.id } });
    syncParticipation({
      participationId: existing.id,
      studentId,
      eventId,
      status: "REMOVED",
      attendedAt: existing.attendedAt,
    });
    return "left";
  }

  const created = await prisma.studentParticipation.create({
    data: { studentId, eventId },
  });
  syncParticipation({
    participationId: created.id,
    studentId,
    eventId,
    status: "ACTIVE",
    attendedAt: created.attendedAt,
  });
  return "joined";
}

export interface StudentParticipationRow {
  studentId: string;
  name: string;
  email: string;
  rollNumber: string;
  department: string;
  year: number;
  section: string | null;
  total: number;
  events: number;
  hackathons: number;
  lastAttendedAt: Date | null;
}

export interface ParticipationOverview {
  rows: StudentParticipationRow[];
  participatingStudents: number;
  totalStudents: number;
  totalParticipations: number;
  totalHackathons: number;
  /** Participations ÷ students with at least one, or null when undefined. */
  averagePerParticipant: number | null;
}

/**
 * Every student's participation, for the administration console only. This is
 * the "all details" view; the student portal deliberately shows only one row.
 */
export async function getParticipationOverview(): Promise<ParticipationOverview> {
  const [students, rows] = await Promise.all([
    prisma.student.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        rollNumber: true,
        department: true,
        year: true,
        section: true,
      },
    }),
    prisma.studentParticipation.findMany({
      orderBy: { attendedAt: "desc" },
      select: {
        studentId: true,
        attendedAt: true,
        event: { select: { category: true } },
      },
    }),
  ]);

  const byStudent = new Map<
    string,
    { total: number; hackathons: number; lastAttendedAt: Date | null }
  >();
  for (const row of rows) {
    const current = byStudent.get(row.studentId) ?? {
      total: 0,
      hackathons: 0,
      lastAttendedAt: null,
    };
    current.total += 1;
    if (isHackathon(row.event.category)) current.hackathons += 1;
    if (!current.lastAttendedAt || row.attendedAt > current.lastAttendedAt) {
      current.lastAttendedAt = row.attendedAt;
    }
    byStudent.set(row.studentId, current);
  }

  const table: StudentParticipationRow[] = students
    .map((student) => {
      const stats = byStudent.get(student.id);
      const total = stats?.total ?? 0;
      const hackathons = stats?.hackathons ?? 0;
      return {
        studentId: student.id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        department: student.department,
        year: student.year,
        section: student.section,
        total,
        events: total - hackathons,
        hackathons,
        lastAttendedAt: stats?.lastAttendedAt ?? null,
      };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const participatingStudents = table.filter((row) => row.total > 0).length;
  const totalParticipations = table.reduce((sum, row) => sum + row.total, 0);
  const totalHackathons = table.reduce((sum, row) => sum + row.hackathons, 0);

  return {
    rows: table,
    participatingStudents,
    totalStudents: students.length,
    totalParticipations,
    totalHackathons,
    averagePerParticipant:
      participatingStudents > 0
        ? totalParticipations / participatingStudents
        : null,
  };
}

export interface EventParticipant {
  studentId: string;
  name: string;
  email: string;
  rollNumber: string;
  department: string;
  year: number;
  section: string | null;
  attendedAt: Date;
}

/** Participant count for a single event (safe aggregate, any audience). */
export async function countEventParticipants(eventId: string): Promise<number> {
  return prisma.studentParticipation.count({ where: { eventId } });
}

/** Participant counts for a batch of events, keyed by event id. */
export async function getEventParticipationCounts(
  eventIds: string[],
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (eventIds.length === 0) return counts;
  const rows = await prisma.studentParticipation.groupBy({
    by: ["eventId"],
    where: { eventId: { in: eventIds } },
    _count: { _all: true },
  });
  for (const eventId of eventIds) counts.set(eventId, 0);
  for (const row of rows) counts.set(row.eventId, row._count._all);
  return counts;
}

/** Named participants for one event — administration console only. */
export async function getEventParticipants(
  eventId: string,
): Promise<EventParticipant[]> {
  const rows = await prisma.studentParticipation.findMany({
    where: { eventId },
    orderBy: { attendedAt: "asc" },
    select: {
      attendedAt: true,
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          rollNumber: true,
          department: true,
          year: true,
          section: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    studentId: row.student.id,
    name: row.student.name,
    email: row.student.email,
    rollNumber: row.student.rollNumber,
    department: row.student.department,
    year: row.student.year,
    section: row.student.section,
    attendedAt: row.attendedAt,
  }));
}

/** Participation totals scoped to the events a student can actually see. */
export async function getParticipationCounts(): Promise<{
  total: number;
  hackathons: number;
  students: number;
}> {
  const [total, hackathons, grouped] = await Promise.all([
    prisma.studentParticipation.count(),
    prisma.studentParticipation.count({
      where: { event: { category: HACKATHON_CATEGORY } },
    }),
    prisma.studentParticipation.groupBy({ by: ["studentId"] }),
  ]);
  return { total, hackathons, students: grouped.length };
}
