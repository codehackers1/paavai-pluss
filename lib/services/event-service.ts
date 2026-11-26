import { EventStatus, InterestDirection, Prisma } from "@prisma/client";
import type { Event } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { zonedLocalToUtc } from "@/lib/dates";
import { uniqueSlug } from "@/lib/utils";
import { canTransitionEvent, validateEventWindow } from "@/lib/events/rules";
import { resolvePage, paginate, type Paginated } from "@/lib/pagination";
import { syncEventById } from "@/lib/integrations/sheets-sync";
import type { CurrentUser } from "@/lib/auth/session";
import type { EventFormInput, EventFilterInput } from "@/lib/validation/event";

/** Events visible to anonymous visitors: published, or scheduled and now due. */
export function visitorVisibleEventWhere(now: Date): Prisma.EventWhereInput {
  return {
    OR: [
      { status: EventStatus.PUBLISHED },
      { status: EventStatus.SCHEDULED, scheduledFor: { lte: now } },
    ],
  };
}

function buildEventData(
  input: EventFormInput,
): Omit<Prisma.EventCreateInput, "createdBy" | "slug"> {
  const startsAt = zonedLocalToUtc(input.startsAt);
  const endsAt = zonedLocalToUtc(input.endsAt);
  const window = validateEventWindow(startsAt, endsAt);
  if (!window.valid) {
    throw new ValidationError(window.error, { endsAt: [window.error as string] });
  }
  return {
    title: input.title,
    summary: input.summary,
    description: input.description,
    category: input.category,
    location: input.location,
    startsAt,
    endsAt,
    allowInterest: input.allowInterest,
    capacity: input.capacity ?? null,
    imageUrl: input.imageUrl ?? null,
    scheduledFor: input.scheduledFor ? zonedLocalToUtc(input.scheduledFor) : null,
  };
}

export async function createEvent(
  input: EventFormInput,
  actor: CurrentUser,
): Promise<Event> {
  const data = buildEventData(input);
  const event = await prisma.event.create({
    data: {
      ...data,
      slug: uniqueSlug(input.title),
      status: input.scheduledFor ? EventStatus.SCHEDULED : EventStatus.DRAFT,
      createdBy: { connect: { id: actor.id } },
    },
  });
  syncEventById(event.id);
  return event;
}

export async function updateEvent(
  id: string,
  input: EventFormInput,
): Promise<Event> {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Event not found.");
  if (existing.status === EventStatus.ARCHIVED) {
    throw new ConflictError("Archived events cannot be edited.");
  }
  const data = buildEventData(input);
  const event = await prisma.event.update({
    where: { id },
    data: {
      ...data,
      status: existing.status === EventStatus.SCHEDULED && !input.scheduledFor
        ? EventStatus.DRAFT
        : existing.status,
    },
  });
  syncEventById(event.id);
  return event;
}

export type EventTransition =
  | "publish"
  | "unpublish"
  | "schedule"
  | "cancel"
  | "archive";

export async function transitionEvent(
  id: string,
  transition: EventTransition,
  options: { scheduledFor?: string } = {},
): Promise<Event> {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Event not found.");

  let target: EventStatus;
  switch (transition) {
    case "publish":
      target = EventStatus.PUBLISHED;
      break;
    case "unpublish":
      target = EventStatus.DRAFT;
      break;
    case "schedule":
      target = EventStatus.SCHEDULED;
      break;
    case "cancel":
      target = EventStatus.CANCELLED;
      break;
    case "archive":
      target = EventStatus.ARCHIVED;
      break;
  }

  if (!canTransitionEvent(existing.status, target)) {
    throw new ConflictError(
      `An event cannot move from ${existing.status} to ${target}.`,
    );
  }

  if (transition === "schedule") {
    if (!options.scheduledFor) {
      throw new ValidationError("A scheduled time is required.", {
        scheduledFor: ["Choose when this event should be published."],
      });
    }
    const scheduledFor = zonedLocalToUtc(options.scheduledFor);
    const window = validateEventWindow(existing.startsAt, existing.endsAt);
    if (!window.valid) throw new ValidationError(window.error);
    const scheduled = await prisma.event.update({
      where: { id },
      data: { status: EventStatus.SCHEDULED, scheduledFor },
    });
    syncEventById(scheduled.id);
    return scheduled;
  }

  const event = await prisma.event.update({
    where: { id },
    data: {
      status: target,
      publishedAt:
        target === EventStatus.PUBLISHED ? new Date() : existing.publishedAt,
      archivedAt: target === EventStatus.ARCHIVED ? new Date() : existing.archivedAt,
    },
  });
  syncEventById(event.id);
  return event;
}

export interface AdminEventListItem extends Event {
  _count: { interests: number };
}

export async function listEventsForAdmin(
  filter: EventFilterInput,
): Promise<Paginated<AdminEventListItem>> {
  const params = resolvePage(filter.page);
  const where: Prisma.EventWhereInput = {};
  if (filter.status) where.status = filter.status;
  if (filter.category) where.category = filter.category;
  if (filter.q) {
    where.OR = [
      { title: { contains: filter.q, mode: "insensitive" } },
      { location: { contains: filter.q, mode: "insensitive" } },
    ];
  }
  if (filter.from || filter.to) {
    where.startsAt = {
      ...(filter.from ? { gte: zonedLocalToUtc(`${filter.from}T00:00`) } : {}),
      ...(filter.to ? { lte: zonedLocalToUtc(`${filter.to}T23:59`) } : {}),
    };
  }

  const [items, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { startsAt: "desc" },
      skip: params.skip,
      take: params.take,
      include: { _count: { select: { interests: true } } },
    }),
    prisma.event.count({ where }),
  ]);

  return paginate(items, total, params);
}

export async function listPublishedEvents(
  filter: Pick<EventFilterInput, "q" | "category" | "page">,
  now: Date = new Date(),
): Promise<Paginated<AdminEventListItem>> {
  const params = resolvePage(filter.page);
  const where: Prisma.EventWhereInput = {
    AND: [
      visitorVisibleEventWhere(now),
      filter.category ? { category: filter.category } : {},
      filter.q
        ? {
            OR: [
              { title: { contains: filter.q, mode: "insensitive" } },
              { summary: { contains: filter.q, mode: "insensitive" } },
              { location: { contains: filter.q, mode: "insensitive" } },
            ],
          }
        : {},
    ],
  };

  const [items, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { startsAt: "asc" },
      skip: params.skip,
      take: params.take,
      include: { _count: { select: { interests: true } } },
    }),
    prisma.event.count({ where }),
  ]);

  return paginate(items, total, params);
}

export interface EventWithCounts extends Event {
  _count: { interests: number };
}

export async function getEventById(id: string) {
  return prisma.event.findUnique({
    where: { id },
    include: { _count: { select: { interests: true } } },
  });
}

export async function getPublishedEventBySlug(slug: string, now = new Date()) {
  return prisma.event.findFirst({
    where: { slug, AND: [visitorVisibleEventWhere(now)] },
    include: { _count: { select: { interests: true } } },
  });
}

export async function getUpcomingEvents(limit = 3, now = new Date()) {
  return prisma.event.findMany({
    where: {
      AND: [visitorVisibleEventWhere(now), { startsAt: { gte: now } }],
    },
    orderBy: { startsAt: "asc" },
    take: limit,
    include: { _count: { select: { interests: true } } },
  });
}

export interface InterestBreakdown {
  interested: number;
  notInterested: number;
  total: number;
}

/**
 * Per-direction interest counts for a set of events. `total` is the number of
 * unique devices that reacted at all (INTERESTED + NOT_INTERESTED).
 */
export async function getInterestBreakdown(
  eventIds: string[],
): Promise<Map<string, InterestBreakdown>> {
  const breakdown = new Map<string, InterestBreakdown>();
  if (eventIds.length === 0) return breakdown;
  const rows = await prisma.eventInterest.groupBy({
    by: ["eventId", "direction"],
    where: { eventId: { in: eventIds } },
    _count: { _all: true },
  });
  for (const eventId of eventIds) {
    breakdown.set(eventId, { interested: 0, notInterested: 0, total: 0 });
  }
  for (const row of rows) {
    const current = breakdown.get(row.eventId);
    if (!current) continue;
    const count = row._count._all;
    if (row.direction === InterestDirection.INTERESTED) {
      current.interested += count;
    } else {
      current.notInterested += count;
    }
    current.total += count;
  }
  return breakdown;
}

export interface InterestResult {
  /** The visitor's current direction, or null when the reaction is cleared. */
  direction: InterestDirection | null;
  interested: number;
  notInterested: number;
  total: number;
}

/**
 * Set (or clear) an anonymous visitor's reaction to an event.
 *
 * Toggle semantics: submitting the same direction again clears the reaction;
 * submitting the other direction switches it. The unique (eventId, visitorHash)
 * constraint guarantees at most one reaction per device per event.
 */
export async function setEventInterest(
  eventId: string,
  visitorHash: string,
  direction: InterestDirection,
): Promise<InterestResult> {
  const now = new Date();
  const event = await prisma.event.findFirst({
    where: { id: eventId, AND: [visitorVisibleEventWhere(now)] },
  });
  if (!event) throw new NotFoundError("Event not found.");
  if (!event.allowInterest) {
    throw new ConflictError("This event is not accepting expressions of interest.");
  }

  const existing = await prisma.eventInterest.findUnique({
    where: { eventId_visitorHash: { eventId, visitorHash } },
  });

  if (existing && existing.direction === direction) {
    await prisma.eventInterest.delete({ where: { id: existing.id } });
  } else if (existing) {
    await prisma.eventInterest.update({
      where: { id: existing.id },
      data: { direction },
    });
  } else {
    await prisma.eventInterest.create({ data: { eventId, visitorHash, direction } });
  }

  const [interested, notInterested] = await Promise.all([
    prisma.eventInterest.count({
      where: { eventId, direction: InterestDirection.INTERESTED },
    }),
    prisma.eventInterest.count({
      where: { eventId, direction: InterestDirection.NOT_INTERESTED },
    }),
  ]);
  const finalDirection =
    existing && existing.direction === direction ? null : direction;
  return {
    direction: finalDirection,
    interested,
    notInterested,
    total: interested + notInterested,
  };
}

/** The visitor's reaction per event (for pre-rendering button state). */
export async function getVisitorInterestDirections(
  visitorHash: string,
  eventIds: string[],
): Promise<Map<string, InterestDirection>> {
  const result = new Map<string, InterestDirection>();
  if (eventIds.length === 0) return result;
  const rows = await prisma.eventInterest.findMany({
    where: { visitorHash, eventId: { in: eventIds } },
    select: { eventId: true, direction: true },
  });
  for (const row of rows) result.set(row.eventId, row.direction);
  return result;
}