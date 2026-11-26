import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { listVisibleAnnouncements } from "@/lib/services/announcement-service";
import { formatInAppZone } from "@/lib/dates";

export const metadata: Metadata = { title: "Announcements" };
export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const announcements = await listVisibleAnnouncements();

  return (
    <Container size="default" className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Campus notices"
        title="Announcements"
        description="Current and recent notices for the college community — priority-tagged so nothing important is missed."
        descriptionClassName="text-base font-semibold text-black"
      />

      <div className="mt-10">
        {announcements.length === 0 ? (
          <EmptyState
            title="No announcements yet"
            description="Campus notices will appear here once published."
          />
        ) : (
          <div className="grid gap-5">
            {announcements.map((announcement) => (
              <article
                key={announcement.id}
                className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow-sm sm:p-7"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge tone="warning">
                    {announcement.priority.toLowerCase()}
                  </StatusBadge>
                  <span className="type-meta text-ink-muted">
                    {announcement.publishedAt
                      ? formatInAppZone(announcement.publishedAt, "dd MMM yyyy, HH:mm")
                      : ""}
                  </span>
                </div>
                <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                  {announcement.title}
                </h2>
                <p className="mt-3 max-w-3xl whitespace-pre-line text-sm font-medium leading-relaxed text-ink-soft">
                  {announcement.body}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
