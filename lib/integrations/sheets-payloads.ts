import type { SheetRow } from "@/lib/integrations/google-sheets";

/**
 * Row shapes written to Google Sheets. Keys become the header row, so keep
 * them stable — the Apps Script upsert matches on `_key` and updates values
 * without reordering columns.
 *
 * No password hash, token, secret or anonymous visitor hash is ever included.
 */

export const SHEET_NAMES = {
  admins: "Admins",
  students: "Students",
  events: "Events",
  hackathons: "Hackathons",
  announcements: "Announcements",
  participation: "Participation",
  polls: "Polls",
} as const;

export const SHEET_KEYS = {
  admin: (id: string) => `ADMIN:${id}`,
  student: (id: string) => `STUDENT:${id}`,
  event: (id: string) => `EVENT:${id}`,
  hackathon: (id: string) => `HACKATHON:${id}`,
  announcement: (id: string) => `ANNOUNCEMENT:${id}`,
  participation: (participationId: string) => `PARTICIPATION:${participationId}`,
  poll: (id: string) => `POLL:${id}`,
} as const;

function iso(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function text(value: string | null | undefined): string {
  return value ?? "";
}

export interface EventSheetSource {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string;
  status: string;
  location: string;
  startsAt: Date;
  endsAt: Date;
  scheduledFor: Date | null;
  publishedAt: Date | null;
  capacity: number | null;
  allowInterest: boolean;
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function isHackathonCategory(category: string): boolean {
  return category === "WORKSHOP";
}

export function eventSheetRow(
  event: EventSheetSource,
  counts: { interests?: number; participants?: number } = {},
): SheetRow {
  return {
    _key: SHEET_KEYS.event(event.id),
    "Event ID": event.id,
    Title: event.title,
    Slug: event.slug,
    Category: event.category,
    "Is Hackathon": isHackathonCategory(event.category) ? "YES" : "NO",
    Status: event.status,
    Location: event.location,
    "Starts At": iso(event.startsAt),
    "Ends At": iso(event.endsAt),
    "Scheduled For": iso(event.scheduledFor),
    "Published At": iso(event.publishedAt),
    Capacity: event.capacity ?? "",
    "Allow Interest": event.allowInterest ? "YES" : "NO",
    "Interested Devices": counts.interests ?? "",
    "Participating Students": counts.participants ?? "",
    Summary: event.summary,
    Description: event.description,
    "Image URL": text(event.imageUrl),
    "Created At": iso(event.createdAt),
    "Updated At": iso(event.updatedAt),
  };
}

export function hackathonSheetRow(
  event: EventSheetSource,
  counts: { participants?: number } = {},
): SheetRow {
  return {
    _key: SHEET_KEYS.hackathon(event.id),
    "Hackathon ID": event.id,
    Title: event.title,
    Slug: event.slug,
    Status: event.status,
    Location: event.location,
    "Starts At": iso(event.startsAt),
    "Ends At": iso(event.endsAt),
    Capacity: event.capacity ?? "",
    "Participating Students": counts.participants ?? "",
    Summary: event.summary,
    Description: event.description,
    "Created At": iso(event.createdAt),
  };
}

export interface AnnouncementSheetSource {
  id: string;
  title: string;
  slug: string;
  body: string;
  priority: string;
  status: string;
  publishedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy?: { name: string; email: string } | null;
}

export function announcementSheetRow(
  announcement: AnnouncementSheetSource,
): SheetRow {
  return {
    _key: SHEET_KEYS.announcement(announcement.id),
    "Announcement ID": announcement.id,
    Title: announcement.title,
    Slug: announcement.slug,
    Priority: announcement.priority,
    Status: announcement.status,
    "Published At": iso(announcement.publishedAt),
    "Expires At": iso(announcement.expiresAt),
    Author: announcement.createdBy?.name ?? "",
    "Author Email": announcement.createdBy?.email ?? "",
    Body: announcement.body,
    "Created At": iso(announcement.createdAt),
    "Updated At": iso(announcement.updatedAt),
  };
}

export interface StudentSheetSource {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  rollNumber: string;
  department: string;
  year: number;
  semester: number;
  section: string | null;
  status: string;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export function studentSheetRow(
  student: StudentSheetSource,
  counts: {
    total?: number;
    events?: number;
    hackathons?: number;
    lastAttendedAt?: Date | null;
  } = {},
): SheetRow {
  return {
    _key: SHEET_KEYS.student(student.id),
    "Student ID": student.id,
    Name: student.name,
    "Roll Number": student.rollNumber,
    Email: student.email,
    Phone: text(student.phone),
    Department: student.department,
    Year: student.year,
    Semester: student.semester,
    Section: text(student.section),
    Status: student.status,
    "Events Participated": counts.events ?? "",
    "Hackathons Participated": counts.hackathons ?? "",
    "Total Participations": counts.total ?? "",
    "Last Participated At": iso(counts.lastAttendedAt ?? null),
    "Last Login": iso(student.lastLoginAt),
    "Created At": iso(student.createdAt),
  };
}

export interface AdminSheetSource {
  id: string;
  name: string;
  email: string;
  status: string;
  mfaEnabled: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  roles: Array<{ role: { key: string; name: string } }>;
}

export function adminSheetRow(admin: AdminSheetSource): SheetRow {
  return {
    _key: SHEET_KEYS.admin(admin.id),
    "Admin ID": admin.id,
    Name: admin.name,
    Email: admin.email,
    Status: admin.status,
    Roles: admin.roles.map((membership) => membership.role.key).join(", "),
    "MFA Enabled": admin.mfaEnabled ? "YES" : "NO",
    "Last Login": iso(admin.lastLoginAt),
    "Created At": iso(admin.createdAt),
  };
}

export interface ParticipationSheetSource {
  participationId: string;
  student: StudentSheetSource;
  event: EventSheetSource;
  status: "ACTIVE" | "REMOVED";
  attendedAt: Date | null;
  /** Stable row key; a REMOVED entry gets its own `:removed` row. */
  sheetKey?: string;
}

export function participationSheetRow({
  participationId,
  student,
  event,
  status,
  attendedAt,
  sheetKey,
}: ParticipationSheetSource): SheetRow {
  return {
    _key: sheetKey ?? SHEET_KEYS.participation(participationId),
    "Participation ID": participationId,
    Status: status,
    "Student ID": student.id,
    "Student Name": student.name,
    "Roll Number": student.rollNumber,
    Email: student.email,
    Phone: text(student.phone),
    Department: student.department,
    Year: student.year,
    Semester: student.semester,
    Section: text(student.section),
    "Event ID": event.id,
    Event: event.title,
    "Event Slug": event.slug,
    Category: event.category,
    "Is Hackathon": isHackathonCategory(event.category) ? "YES" : "NO",
    "Event Starts At": iso(event.startsAt),
    "Event Ends At": iso(event.endsAt),
    Location: event.location,
    "Registered At": iso(attendedAt),
  };
}

export interface PollSheetSource {
  id: string;
  title: string;
  slug: string;
  status: string;
  opensAt: Date;
  closesAt: Date;
  allowMultiple: boolean;
  maxSelections: number;
  resultsVisibility: string;
  createdAt: Date;
  options: Array<{ label: string; position: number }>;
  _count?: { ballots: number };
}

export function pollSheetRow(poll: PollSheetSource): SheetRow {
  return {
    _key: SHEET_KEYS.poll(poll.id),
    "Poll ID": poll.id,
    Title: poll.title,
    Slug: poll.slug,
    Status: poll.status,
    "Opens At": iso(poll.opensAt),
    "Closes At": iso(poll.closesAt),
    "Allow Multiple": poll.allowMultiple ? "YES" : "NO",
    "Max Selections": poll.maxSelections,
    "Results Visibility": poll.resultsVisibility,
    Ballots: poll._count?.ballots ?? "",
    Options: [...poll.options]
      .sort((a, b) => a.position - b.position)
      .map((option) => option.label)
      .join(" | "),
    "Created At": iso(poll.createdAt),
  };
}
