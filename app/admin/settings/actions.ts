"use server";

import { revalidatePath } from "next/cache";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import {
  checkboxField,
  failureState,
  stringField,
  successState,
  type FormAction,
} from "@/lib/admin/form";
import {
  getSettings,
  setSetting,
  SETTING_DEFAULTS,
  SETTING_KEYS,
  type SettingKey,
  type SettingValue,
} from "@/lib/services/settings-service";

/**
 * Persist administrator settings. Only values that actually changed are written,
 * and every write is audited by the settings service.
 */
export const saveSettingsAction: FormAction = async (_previous, formData) => {
  let changed = 0;
  try {
    const actor = await requirePermission(PERMISSIONS.SETTINGS_WRITE);
    const current = new Map(
      (await getSettings()).map((entry) => [entry.key, entry.value]),
    );

    const updates: Array<{ key: SettingKey; value: SettingValue }> = [];
    for (const key of Object.values(SETTING_KEYS)) {
      const fallback = SETTING_DEFAULTS[key];

      if (typeof fallback === "boolean") {
        updates.push({ key, value: checkboxField(formData, key) });
        continue;
      }

      const raw = stringField(formData, key).trim();
      if (typeof fallback === "number") {
        const parsed = Number(raw);
        if (!Number.isFinite(parsed) || parsed < 0) {
          return {
            ok: false,
            message: "Numeric settings must be zero or greater.",
            fieldErrors: { [key]: ["Enter a non-negative number."] },
          };
        }
        updates.push({ key, value: parsed });
        continue;
      }

      if (!raw) {
        return {
          ok: false,
          message: "Text settings cannot be empty.",
          fieldErrors: { [key]: ["This setting is required."] },
        };
      }
      updates.push({ key, value: raw });
    }

    for (const update of updates) {
      if (current.get(update.key) !== update.value) {
        await setSetting(update.key, update.value, actor.id);
        changed += 1;
      }
    }
  } catch (error) {
    return failureState(error);
  }

  revalidatePath("/admin/settings");
  return successState(
    changed === 0 ? "No changes to save." : `Saved ${changed} setting${changed === 1 ? "" : "s"}.`,
  );
};
