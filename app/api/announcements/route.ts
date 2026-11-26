import { ok, fail } from "@/lib/api";
import { listVisibleAnnouncements } from "@/lib/services/announcement-service";

/** GET /api/announcements — currently visible announcements. Public. */
export async function GET() {
  try {
    const announcements = await listVisibleAnnouncements();
    return ok({
      items: announcements.map((announcement) => ({
        id: announcement.id,
        slug: announcement.slug,
        title: announcement.title,
        body: announcement.body,
        priority: announcement.priority,
        publishedAt: announcement.publishedAt?.toISOString() ?? null,
      })),
    });
  } catch (error) {
    return fail(error);
  }
}