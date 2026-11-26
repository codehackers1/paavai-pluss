import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";
import { env } from "@/lib/env";

/** The college's configured IANA timezone. Every poll/event boundary uses it. */
export const APP_TIMEZONE = env.timezone;

/**
 * Interpret a wall-clock local date/time string (e.g. from a datetime-local
 * input, "2026-10-11T14:30") as being in the application timezone and return
 * the corresponding absolute UTC instant.
 */
export function zonedLocalToUtc(local: string): Date {
  return fromZonedTime(local, APP_TIMEZONE);
}

/** Convert a UTC instant into the application timezone. */
export function toAppZone(date: Date): Date {
  return toZonedTime(date, APP_TIMEZONE);
}

/** Format a UTC instant for display in the application timezone. */
export function formatInAppZone(
  date: Date,
  pattern = "dd MMM yyyy, HH:mm",
): string {
  return formatInTimeZone(date, APP_TIMEZONE, pattern);
}

/** Format a date range compactly, collapsing the shared parts where possible. */
export function formatDateRange(start: Date, end: Date): string {
  const sameDay =
    formatInAppZone(start, "yyyy-MM-dd") === formatInAppZone(end, "yyyy-MM-dd");
  if (sameDay) {
    return `${formatInAppZone(start, "EEE dd MMM yyyy, HH:mm")} – ${formatInAppZone(end, "HH:mm")}`;
  }
  return `${formatInAppZone(start, "dd MMM yyyy, HH:mm")} – ${formatInAppZone(end, "dd MMM yyyy, HH:mm")}`;
}

/** Value suitable for an <input type="datetime-local"> in the app timezone. */
export function toDateTimeLocalValue(date: Date): string {
  return formatInTimeZone(date, APP_TIMEZONE, "yyyy-MM-dd'T'HH:mm");
}

export function startOfDayInAppZone(date: Date): Date {
  return fromZonedTime(formatInTimeZone(date, APP_TIMEZONE, "yyyy-MM-ddT00:00:00"), APP_TIMEZONE);
}

export function endOfDayInAppZone(date: Date): Date {
  return fromZonedTime(formatInTimeZone(date, APP_TIMEZONE, "yyyy-MM-ddT23:59:59.999"), APP_TIMEZONE);
}

export { addDays, addMinutes, subDays, differenceInCalendarDays, isBefore, isAfter } from "date-fns";
