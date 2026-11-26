import { describe, expect, it } from "vitest";
import {
  APP_TIMEZONE,
  formatInAppZone,
  toDateTimeLocalValue,
  zonedLocalToUtc,
} from "@/lib/dates";

// APP_TIMEZONE is pinned to Asia/Kolkata (UTC+5:30) by vitest.config.ts.
describe("application timezone", () => {
  it("is pinned to the configured zone", () => {
    expect(APP_TIMEZONE).toBe("Asia/Kolkata");
  });

  it("interprets a zoned wall-clock string as a UTC instant", () => {
    // 14:30 IST == 09:00 UTC.
    expect(zonedLocalToUtc("2026-10-11T14:30").toISOString()).toBe("2026-10-11T09:00:00.000Z");
  });

  it("round-trips a UTC instant through the datetime-local format", () => {
    const utc = new Date("2026-10-11T09:00:00.000Z");
    const local = toDateTimeLocalValue(utc);
    expect(local).toBe("2026-10-11T14:30");
    expect(zonedLocalToUtc(local).toISOString()).toBe(utc.toISOString());
  });

  it("formats a UTC instant for display in the app zone", () => {
    expect(formatInAppZone(new Date("2026-10-11T09:00:00.000Z"), "yyyy-MM-dd HH:mm")).toBe("2026-10-11 14:30");
  });
});
