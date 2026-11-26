import type { AnnouncementStatus } from "@prisma/client";

export interface AnnouncementSchedule {
  status: AnnouncementStatus;
  publishedAt: Date | null;
  expiresAt: Date | null;
}

/** Effective status: a PUBLISHED announcement becomes ARCHIVED after expiry. */
export function resolveEffectiveAnnouncementStatus(
  announcement: AnnouncementSchedule,
  now: Date,
): AnnouncementStatus {
  if (announcement.status !== "PUBLISHED") return announcement.status;
  if (announcement.expiresAt && announcement.expiresAt.getTime() <= now.getTime()) {
    return "ARCHIVED";
  }
  return "PUBLISHED";
}

/** Whether a student should currently see the announcement. */
export function isAnnouncementVisible(
  announcement: AnnouncementSchedule,
  now: Date,
): boolean {
  if (resolveEffectiveAnnouncementStatus(announcement, now) !== "PUBLISHED") {
    return false;
  }
  if (announcement.publishedAt && announcement.publishedAt.getTime() > now.getTime()) {
    return false; // scheduled for the future
  }
  return true;
}

export function priorityWeight(priority: string): number {
  switch (priority) {
    case "URGENT":
      return 4;
    case "HIGH":
      return 3;
    case "NORMAL":
      return 2;
    case "LOW":
      return 1;
    default:
      return 0;
  }
}
