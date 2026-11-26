/**
 * Centralised, lazily-evaluated environment access.
 *
 * Nothing here throws at module import time — values are read on demand so the
 * production build (which type-checks and prerenders public routes without a
 * database) does not fail when optional variables are absent.
 */

function optional(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value : undefined;
}

function required(name: string): string {
  const value = optional(name);
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". See .env.example and README.md.`,
    );
  }
  return value;
}

function numberOrDefault(name: string, fallback: number): number {
  const raw = optional(name);
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  // Database -----------------------------------------------------------------
  get databaseUrl(): string {
    return required("DATABASE_URL");
  },

  // Auth ---------------------------------------------------------------------
  get authSecret(): string {
    return required("AUTH_SECRET");
  },
  get authUrl(): string | undefined {
    return optional("AUTH_URL");
  },

  // Institution --------------------------------------------------------------
  collegeName:
    optional("NEXT_PUBLIC_COLLEGE_NAME") ?? "Paavai Institute of Technology",
  collegeShortName: optional("NEXT_PUBLIC_COLLEGE_SHORT_NAME") ?? "Paavai",
  supportEmail: optional("NEXT_PUBLIC_SUPPORT_EMAIL") ?? "",

  // Application --------------------------------------------------------------
  get timezone(): string {
    return optional("APP_TIMEZONE") ?? "Asia/Kolkata";
  },

  // Security -----------------------------------------------------------------
  get settingsEncryptionKey(): string | undefined {
    return optional("SETTINGS_ENCRYPTION_KEY");
  },
  get auditHashPepper(): string {
    return optional("AUDIT_HASH_PEPPER") ?? "paavai-dev-pepper";
  },
  get visitorHashPepper(): string {
    return optional("VISITOR_HASH_PEPPER") ?? "paavai-anon-dev-pepper";
  },
  authMaxAttempts: numberOrDefault("AUTH_MAX_ATTEMPTS", 8),
  authWindowMinutes: numberOrDefault("AUTH_WINDOW_MINUTES", 15),

  // Optional integrations ----------------------------------------------------
  get emailProvider(): string | undefined {
    return optional("EMAIL_PROVIDER");
  },
  get emailFrom(): string | undefined {
    return optional("EMAIL_FROM");
  },
  get resendApiKey(): string | undefined {
    return optional("RESEND_API_KEY");
  },
  get isEmailConfigured(): boolean {
    return Boolean(optional("EMAIL_PROVIDER") && optional("EMAIL_FROM"));
  },
  get googleSheetsWebhookUrl(): string | undefined {
    return optional("GOOGLE_SHEETS_WEBHOOK_URL");
  },
  get googleSheetsSharedSecret(): string | undefined {
    return optional("GOOGLE_SHEETS_SHARED_SECRET");
  },
  get googleSheetsSyncEnabled(): boolean {
    const flag = optional("GOOGLE_SHEETS_SYNC_ENABLED");
    if (flag === undefined) return Boolean(optional("GOOGLE_SHEETS_WEBHOOK_URL"));
    return flag.toLowerCase() !== "false" && flag !== "0";
  },

  // Testing ------------------------------------------------------------------
  get testDatabaseUrl(): string | undefined {
    return optional("TEST_DATABASE_URL");
  },

  get isProduction(): boolean {
    return process.env.NODE_ENV === "production";
  },
} as const;

/** Public (client-safe) configuration. Only NEXT_PUBLIC_* values. */
export const publicEnv = {
  collegeName: env.collegeName,
  collegeShortName: env.collegeShortName,
  supportEmail: env.supportEmail,
} as const;
