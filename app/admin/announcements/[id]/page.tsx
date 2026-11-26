import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import { Alert } from "@/components/ui/alert";
import { StatusPill } from "@/components/ui/status-badge";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { TransitionBar, type Transition } from "@/components/admin/transition-bar";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { getAnnouncementById } from "@/lib/services/announcement-service";
import {
  updateAnnouncementAction,
  transitionAnnouncementAction,
} from "@/app/admin/announcements/actions";
import { formatInAppZone, toDateTimeLocalValue } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const announcement = await getAnnouncementById(id);
  return { title: announcement ? `${announcement.title} · Admin` : "Announcement · Admin" };
}

function transitionsFor(status: string): Transition[] {
  switch (status) {
    case "DRAFT":
      return [
        { value: "publish", label: "Publish", variant: "primary" },
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this draft?",
        },
      ];
    case "PUBLISHED":
      return [
        { value: "unpublish", label: "Unpublish", variant: "secondary" },
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this announcement? It will disappear from student view.",
        },
      ];
    default:
      return [];
  }
}

export default async function EditAnnouncementPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.ANNOUNCEMENTS_WRITE);
  const { id } = await params;
  const query = await searchParams;

  const announcement = await getAnnouncementById(id);
  if (!announcement) notFound();

  const errorMessage = typeof query.error === "string" ? query.error : undefined;
  const transitions = transitionsFor(announcement.status);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Announcements"
        title={announcement.title}
        description={`Slug: ${announcement.slug}`}
        action={
          <Link
            href="/admin/announcements"
            className="type-meta text-ink-muted hover:text-ink"
          >
            ← All announcements
          </Link>
        }
      />

      {query.created === "1" ? <Alert tone="success">Announcement created.</Alert> : null}
      {errorMessage ? <Alert tone="danger">{errorMessage}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel title="Edit announcement">
          <AnnouncementForm
            action={updateAnnouncementAction}
            submitLabel="Save changes"
            values={{
              id: announcement.id,
              title: announcement.title,
              body: announcement.body,
              priority: announcement.priority,
              publishedAt: announcement.publishedAt
                ? toDateTimeLocalValue(announcement.publishedAt)
                : "",
              expiresAt: announcement.expiresAt
                ? toDateTimeLocalValue(announcement.expiresAt)
                : "",
            }}
          />
        </Panel>

        <Panel eyebrow="Status" title="Lifecycle">
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill status={announcement.status} />
            <StatusPill status={announcement.priority} />
            {announcement.publishedAt ? (
              <span className="text-xs text-ink-muted">
                Published {formatInAppZone(announcement.publishedAt, "dd MMM yyyy, HH:mm")}
              </span>
            ) : null}
          </div>
          {transitions.length > 0 ? (
            <div className="mt-4">
              <TransitionBar
                action={transitionAnnouncementAction}
                id={announcement.id}
                fieldName="transition"
                transitions={transitions}
              />
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">
              Archived announcements have no further actions.
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
