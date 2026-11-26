import { AnnouncementStatus, Prisma } from "@prisma/client";
import type { Announcement } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { zonedLocalToUtc } from "@/lib/dates";
import { uniqueSlug } from "@/lib/utils";
import {
  isAnnouncementVisible,
  resolveEffectiveAnnouncementStatus,
} from "@/lib/announcements/rules";
import { paginate, resolvePage, type Paginated } from "@/lib/pagination";
import { syncAnnouncementById } from "@/lib/integrations/sheets-sync";
import type { CurrentUser } from "@/lib/auth/session";
import type {
  AnnouncementFilterInput,
  AnnouncementFormInput,
} from "@/lib/validation/announcement";

function buildAnnouncementData(input: AnnouncementFormInput) {
  const publishedAt = input.publishedAt
    ? zonedLocalToUtc(input.publishedAt)
    : null;
  const expiresAt = input.expiresAt ? zonedLocalToUtc(input.expiresAt) : null;
  if (publishedAt && expiresAt && expiresAt.getTime() <= publishedAt.getTime()) {
    throw new ValidationError("The expiry time must be after the publication time.", {
      expiresAt: ["Choose an expiry after the publication time."],
    });
  }
  return {
    title: input.title,
    body: input.body,
    priority: input.priority,
    publishedAt,
    expiresAt,
  };
}

export async function createAnnouncement(
  input: AnnouncementFormInput,
  actor: CurrentUser,
): Promise<Announcement> {
  const data = buildAnnouncementData(input);
  const announcement = await prisma.announcement.create({
    data: {
      ...data,
      slug: uniqueSlug(input.title),
      status: AnnouncementStatus.DRAFT,
      createdBy: { connect: { id: actor.id } },
    },
  });
  syncAnnouncementById(announcement.id);
  return announcement;
}

export async function updateAnnouncement(
  id: string,
  input: AnnouncementFormInput,
): Promise<Announcement> {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Announcement not found.");
  if (existing.status === AnnouncementStatus.ARCHIVED) {
    throw new ConflictError("Archived announcements cannot be edited.");
  }
  const data = buildAnnouncementData(input);
  const announcement = await prisma.announcement.update({ where: { id }, data });
  syncAnnouncementById(announcement.id);
  return announcement;
}

export type AnnouncementTransition = "publish" | "unpublish" | "archive";

export async function transitionAnnouncement(
  id: string,
  transition: AnnouncementTransition,
): Promise<Announcement> {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Announcement not found.");

  if (transition === "publish") {
    if (existing.status === AnnouncementStatus.ARCHIVED) {
      throw new ConflictError("Archived announcements cannot be published.");
    }
    const announcement = await prisma.announcement.update({
      where: { id },
      data: {
        status: AnnouncementStatus.PUBLISHED,
        publishedAt: existing.publishedAt ?? new Date(),
      },
    });
    syncAnnouncementById(announcement.id);
    return announcement;
  }
  if (transition === "unpublish") {
    const announcement = await prisma.announcement.update({
      where: { id },
      data: { status: AnnouncementStatus.DRAFT },
    });
    syncAnnouncementById(announcement.id);
    return announcement;
  }
  const archived = await prisma.announcement.update({
    where: { id },
    data: { status: AnnouncementStatus.ARCHIVED, archivedAt: new Date() },
  });
  syncAnnouncementById(archived.id);
  return archived;
}

export async function listAnnouncementsForAdmin(
  filter: AnnouncementFilterInput,
): Promise<Paginated<Announcement>> {
  const params = resolvePage(filter.page, 20);
  const where: Prisma.AnnouncementWhereInput = {};
  if (filter.status) where.status = filter.status;
  if (filter.q) {
    where.OR = [
      { title: { contains: filter.q, mode: "insensitive" } },
      { body: { contains: filter.q, mode: "insensitive" } },
    ];
  }
  const [items, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: params.skip,
      take: params.take,
    }),
    prisma.announcement.count({ where }),
  ]);
  return paginate(items, total, params);
}

/** Currently visible announcements for students (published, not expired). */
export async function listVisibleAnnouncements(
  now: Date = new Date(),
  limit = 20,
): Promise<Announcement[]> {
  const rows = await prisma.announcement.findMany({
    where: { status: AnnouncementStatus.PUBLISHED },
    orderBy: [{ priority: "desc" }, { publishedAt: "desc" }],
    take: limit,
  });
  return rows.filter((row) => isAnnouncementVisible(row, now));
}

export async function getAnnouncementById(id: string) {
  return prisma.announcement.findUnique({ where: { id } });
}

export async function getVisibleAnnouncementBySlug(
  slug: string,
  now = new Date(),
) {
  const row = await prisma.announcement.findUnique({ where: { slug } });
  if (!row) return null;
  if (!isAnnouncementVisible(row, now)) return null;
  return row;
}

export { resolveEffectiveAnnouncementStatus };
