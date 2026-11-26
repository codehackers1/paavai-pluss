import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { createAnnouncementAction } from "@/app/admin/announcements/actions";

export const metadata: Metadata = { title: "New announcement · Admin" };
export const dynamic = "force-dynamic";

export default async function NewAnnouncementPage() {
  await requirePermission(PERMISSIONS.ANNOUNCEMENTS_WRITE);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Announcements"
        title="New announcement"
        description="Saved as a draft. Publish when ready, or set a publication and expiry window."
        action={
          <Link
            href="/admin/announcements"
            className="type-meta text-ink-muted hover:text-ink"
          >
            ← All announcements
          </Link>
        }
      />
      <Panel title="Announcement">
        <AnnouncementForm
          action={createAnnouncementAction}
          submitLabel="Create announcement"
          values={{ title: "", body: "", priority: "NORMAL", publishedAt: "", expiresAt: "" }}
        />
      </Panel>
    </div>
  );
}
