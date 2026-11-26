import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";

/**
 * SettingsService — typed access to the key/value `application_settings` table,
 * merged over safe defaults. Only administrators with settings:write may change
 * values through the UI/actions.
 */

export const SETTING_KEYS = {
  COLLEGE_NAME: "college.name",
  TIMEZONE: "college.timezone",
  POLL_DEFAULT_VISIBILITY: "poll.defaults.resultsVisibility",
  POLL_DEFAULT_DURATION_DAYS: "poll.defaults.durationDays",
  RETENTION_ANALYTICS_DAYS: "retention.analyticsDays",
  RETENTION_AUDIT_DAYS: "retention.auditDays",
  ANNOUNCEMENT_EMAIL_DELIVERY: "announcement.emailDelivery",
} as const;

export const SETTING_DEFAULTS = {
  [SETTING_KEYS.COLLEGE_NAME]: env.collegeName,
  [SETTING_KEYS.TIMEZONE]: env.timezone,
  [SETTING_KEYS.POLL_DEFAULT_VISIBILITY]: "HIDDEN_UNTIL_CLOSE",
  [SETTING_KEYS.POLL_DEFAULT_DURATION_DAYS]: 7,
  [SETTING_KEYS.RETENTION_ANALYTICS_DAYS]: 365,
  [SETTING_KEYS.RETENTION_AUDIT_DAYS]: 730,
  [SETTING_KEYS.ANNOUNCEMENT_EMAIL_DELIVERY]: false,
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];
export type SettingValue = boolean | number | string;

export interface SettingEntry {
  key: string;
  value: SettingValue;
  updatedAt: Date | null;
  isDefault: boolean;
}

async function loadStored(): Promise<Map<string, { value: SettingValue; updatedAt: Date }>> {
  const rows = await prisma.applicationSetting.findMany();
  const map = new Map<string, { value: SettingValue; updatedAt: Date }>();
  for (const row of rows) {
    map.set(row.key, { value: row.value as SettingValue, updatedAt: row.updatedAt });
  }
  return map;
}

export async function getSettings(): Promise<SettingEntry[]> {
  const stored = await loadStored();
  return Object.entries(SETTING_DEFAULTS).map(([key, defaultValue]) => {
    const found = stored.get(key);
    return {
      key,
      value: found ? found.value : (defaultValue as SettingValue),
      updatedAt: found?.updatedAt ?? null,
      isDefault: !found,
    };
  });
}

export async function getSetting<T extends SettingValue>(
  key: SettingKey,
): Promise<T> {
  const row = await prisma.applicationSetting.findUnique({ where: { key } });
  if (row) return row.value as T;
  return SETTING_DEFAULTS[key] as T;
}

export async function setSetting(
  key: SettingKey,
  value: SettingValue,
  actorUserId: string,
): Promise<void> {
  await prisma.applicationSetting.upsert({
    where: { key },
    create: { key, value: value as Prisma.InputJsonValue, updatedById: actorUserId },
    update: { value: value as Prisma.InputJsonValue, updatedById: actorUserId },
  });
  await prisma.auditLog.create({
    data: {
      actorUserId,
      action: "settings.updated",
      entityType: "ApplicationSetting",
      entityId: key,
      metadata: { key },
    },
  });
}

/** Integration status surfaced in the admin settings screen. */
export function getIntegrationStatus() {
  return {
    email: {
      configured: env.isEmailConfigured,
      provider: env.emailProvider ?? null,
      detail: env.isEmailConfigured
        ? "An email provider is configured for announcement delivery."
        : "Not configured. Announcement email delivery is disabled.",
    },
    mfa: {
      configured: Boolean(env.settingsEncryptionKey),
      detail: env.settingsEncryptionKey
        ? "Administrator MFA is available."
        : "Set SETTINGS_ENCRYPTION_KEY to enable administrator MFA enrollment.",
    },
    database: {
      configured: Boolean(env.databaseUrl),
      detail: "PostgreSQL via Prisma.",
    },
  };
}
