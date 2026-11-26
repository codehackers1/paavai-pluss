import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import { Alert } from "@/components/ui/alert";
import { PollForm } from "@/components/admin/poll-form";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { createPollAction } from "@/app/admin/polls/actions";
import { getSetting, SETTING_KEYS } from "@/lib/services/settings-service";
import { addDays, toDateTimeLocalValue } from "@/lib/dates";

export const metadata: Metadata = { title: "New poll · Admin" };
export const dynamic = "force-dynamic";

export default async function NewPollPage() {
  await requirePermission(PERMISSIONS.POLLS_WRITE);

  const [visibility, durationDays] = await Promise.all([
    getSetting<string>(SETTING_KEYS.POLL_DEFAULT_VISIBILITY),
    getSetting<number>(SETTING_KEYS.POLL_DEFAULT_DURATION_DAYS),
  ]);

  const opens = new Date();
  const closes = addDays(opens, Math.max(1, durationDays));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Polls"
        title="New poll"
        description="Polls open automatically within their time window. Every anonymous visitor can vote — one ballot per device."
        action={
          <Link href="/admin/polls" className="type-meta text-ink-muted hover:text-ink">
            ← All polls
          </Link>
        }
      />
      <Alert tone="info" title="Privacy by design">
        A ballot stores the selected options only. It is never linked to a device
        or person, so results cannot reveal how any individual voted.
      </Alert>
      <Panel title="Poll details">
        <PollForm
          action={createPollAction}
          submitLabel="Create poll"
          values={{
            title: "",
            description: "",
            opensAt: toDateTimeLocalValue(opens),
            closesAt: toDateTimeLocalValue(closes),
            allowMultiple: false,
            maxSelections: "2",
            resultsVisibility: visibility,
            options: [
              { label: "", description: "" },
              { label: "", description: "" },
            ],
            hasBallots: false,
          }}
        />
      </Panel>
    </div>
  );
}
