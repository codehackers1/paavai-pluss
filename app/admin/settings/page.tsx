import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/status-badge";
import { SettingsForm, type SettingsField } from "@/components/admin/settings-form";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  getIntegrationStatus,
  getSettings,
  SETTING_KEYS,
} from "@/lib/services/settings-service";
import { pollResultsVisibilityValues } from "@/lib/validation/poll";
import { saveSettingsAction } from "@/app/admin/settings/actions";
import { formatInAppZone } from "@/lib/dates";

export const metadata: Metadata = { title: "Settings · Admin" };
export const dynamic = "force-dynamic";

function humanise(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

const META: Record<string, { label: string; hint?: string }> = {
  [SETTING_KEYS.COLLEGE_NAME]: {
    label: "College name",
    hint: "Shown throughout the platform and in exported documents.",
  },
  [SETTING_KEYS.TIMEZONE]: {
    label: "Timezone",
    hint: "IANA timezone used to interpret poll and event times, e.g. Asia/Kolkata.",
  },
  [SETTING_KEYS.POLL_DEFAULT_VISIBILITY]: {
    label: "Default poll results visibility",
    hint: "Pre-fills the results rule when creating a poll.",
  },
  [SETTING_KEYS.POLL_DEFAULT_DURATION_DAYS]: {
    label: "Default poll duration (days)",
    hint: "Default closing window for a new poll.",
  },
  [SETTING_KEYS.RETENTION_ANALYTICS_DAYS]: {
    label: "Analytics retention (days)",
    hint: "Retention target for aggregated analytics events.",
  },
  [SETTING_KEYS.RETENTION_AUDIT_DAYS]: {
    label: "Audit retention (days)",
    hint: "Retention target for the audit log.",
  },
  [SETTING_KEYS.ANNOUNCEMENT_EMAIL_DELIVERY]: {
    label: "Email announcements",
    hint: "Requires an email provider to be configured (see integrations below).",
  },
};

export default async function AdminSettingsPage() {
  await requirePermission(PERMISSIONS.SETTINGS_READ);

  const [entries, integrations] = await Promise.all([
    getSettings(),
    Promise.resolve(getIntegrationStatus()),
  ]);

  const fields: SettingsField[] = entries.map((entry) => {
    const meta = META[entry.key] ?? { label: entry.key };
    const base = {
      key: entry.key,
      label: meta.label,
      hint: meta.hint,
      value: String(entry.value),
      checked: entry.value === true,
    } as SettingsField;

    if (typeof entry.value === "boolean") return { ...base, kind: "boolean" };

    if (entry.key === SETTING_KEYS.POLL_DEFAULT_VISIBILITY) {
      return {
        ...base,
        kind: "select",
        options: pollResultsVisibilityValues.map((value) => ({
          value,
          label: humanise(value),
        })),
      };
    }
    return { ...base, kind: typeof entry.value === "number" ? "number" : "text" };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Platform configuration stored in the database and applied at runtime where noted."
      />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel title="Platform settings">
          <SettingsForm action={saveSettingsAction} fields={fields} />
        </Panel>

        <div className="space-y-6">
          <Panel eyebrow="Integrations" title="Status">
            <ul className="space-y-4 text-sm">
              <li>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">Database</span>
                  <StatusBadge tone={integrations.database.configured ? "success" : "danger"}>
                    {integrations.database.configured ? "configured" : "missing"}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs text-ink-muted">{integrations.database.detail}</p>
              </li>
              <li>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">Administrator MFA</span>
                  <StatusBadge tone={integrations.mfa.configured ? "success" : "warning"}>
                    {integrations.mfa.configured ? "available" : "not configured"}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs text-ink-muted">{integrations.mfa.detail}</p>
              </li>
              <li>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">Email delivery</span>
                  <StatusBadge tone={integrations.email.configured ? "success" : "neutral"}>
                    {integrations.email.configured ? "configured" : "disabled"}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs text-ink-muted">{integrations.email.detail}</p>
              </li>
            </ul>
          </Panel>

          <Panel eyebrow="Transparency" title="How settings are applied">
            <p className="text-xs leading-relaxed text-ink-muted">
              <strong>Applied at runtime:</strong> poll defaults pre-fill new
              polls, the college name and timezone are used in UI copy and date
              handling, and the analytics export honours the selected range.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              <strong>Reserved:</strong> retention windows and email delivery are
              stored for the operator and for future scheduled jobs; email sending
              additionally requires a configured provider. Institution identity
              (name, support email) is controlled by environment variables at
              deploy time — see docs/INSTITUTION-CONFIG.md.
            </p>
            {entries.some((entry) => entry.updatedAt) ? (
              <p className="mt-3 text-xs text-ink-muted">
                Last change{" "}
                {formatInAppZone(
                  entries
                    .filter((entry) => entry.updatedAt)
                    .map((entry) => entry.updatedAt as Date)
                    .sort((a, b) => b.getTime() - a.getTime())[0],
                  "dd MMM yyyy, HH:mm",
                )}
                .
              </p>
            ) : null}
          </Panel>

          <Alert tone="warning" title="Change with care">
            Settings affect the whole platform. Each change is recorded in the
            audit log with the administrator who made it.
          </Alert>
        </div>
      </div>
    </div>
  );
}
