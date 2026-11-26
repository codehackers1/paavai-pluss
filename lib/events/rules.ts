import type { EventStatus } from "@prisma/client";

/**
 * Pure event lifecycle rules. Kept free of I/O so they are fully unit-testable
 * and reused by both the admin service and the student experience.
 */

export function validateEventWindow(
  startsAt: Date,
  endsAt: Date,
): { valid: boolean; error?: string } {
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return { valid: false, error: "Start and end times must be valid dates." };
  }
  if (endsAt.getTime() <= startsAt.getTime()) {
    return { valid: false, error: "The end time must be after the start time." };
  }
  return { valid: true };
}

const ALLOWED_TRANSITIONS: Record<EventStatus, EventStatus[]> = {
  DRAFT: ["SCHEDULED", "PUBLISHED", "ARCHIVED"],
  SCHEDULED: ["DRAFT", "PUBLISHED", "CANCELLED"],
  PUBLISHED: ["CANCELLED", "ARCHIVED"],
  CANCELLED: ["ARCHIVED"],
  ARCHIVED: [],
};

export function canTransitionEvent(from: EventStatus, to: EventStatus): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/** Events visible to anonymous visitors. */
export function isEventVisibleToVisitors(status: EventStatus): boolean {
  return status === "PUBLISHED";
}

export interface EventSchedule {
  status: EventStatus;
  scheduledFor: Date | null;
}

/**
 * The status actually presented to users. A SCHEDULED event whose scheduled
 * time has passed is effectively PUBLISHED.
 */
export function resolveEffectiveEventStatus(
  event: EventSchedule,
  now: Date,
): EventStatus {
  if (event.status === "SCHEDULED" && event.scheduledFor && event.scheduledFor <= now) {
    return "PUBLISHED";
  }
  return event.status;
}

export function isUpcoming(startsAt: Date, now: Date): boolean {
  return startsAt.getTime() > now.getTime();
}

export function isPast(endsAt: Date, now: Date): boolean {
  return endsAt.getTime() < now.getTime();
}
