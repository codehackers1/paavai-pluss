import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isGoogleSheetsConfigured,
  sendToGoogleSheets,
  upsertSheetRow,
  upsertSheetRows,
} from "@/lib/integrations/google-sheets";
import {
  SHEET_KEYS,
  adminSheetRow,
  announcementSheetRow,
  eventSheetRow,
  hackathonSheetRow,
  participationSheetRow,
  pollSheetRow,
  studentSheetRow,
} from "@/lib/integrations/sheets-payloads";

const WEBHOOK = "https://script.google.com/macros/s/AKfycb-test/exec";
const realFetch = globalThis.fetch;

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("Google Sheets transport", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    process.env.GOOGLE_SHEETS_WEBHOOK_URL = WEBHOOK;
    process.env.GOOGLE_SHEETS_SHARED_SECRET = "shared-secret";
    process.env.GOOGLE_SHEETS_SYNC_ENABLED = "true";
    fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    delete process.env.GOOGLE_SHEETS_WEBHOOK_URL;
    delete process.env.GOOGLE_SHEETS_SHARED_SECRET;
    delete process.env.GOOGLE_SHEETS_SYNC_ENABLED;
    vi.restoreAllMocks();
  });

  it("is considered configured when the URL and flag are present", () => {
    expect(isGoogleSheetsConfigured()).toBe(true);
  });

  it("posts an upsert with the shared secret and stable key", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true, updated: 1 }));

    const result = await upsertSheetRow("Students", "STUDENT:1", {
      Name: "Aarav Kumar",
      Phone: "+91 98765 43210",
      "Created At": new Date("2026-01-02T03:04:05.000Z"),
    });

    expect(result.ok).toBe(true);
    expect(result.updated).toBe(1);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(WEBHOOK);
    expect(init.method).toBe("POST");
    expect(init.headers["content-type"]).toBe("application/json");

    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({
      action: "upsert",
      sheet: "Students",
      key: "STUDENT:1",
      secret: "shared-secret",
    });
    expect(body.row._key).toBe("STUDENT:1");
    expect(body.row["Created At"]).toBe("2026-01-02T03:04:05.000Z");
  });

  it("accepts the { success: true } response shape from the deployed Web App", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true }));

    const result = await sendToGoogleSheets({ action: "ping" });

    expect(result.ok).toBe(true);
  });

  it("explains a restricted deployment that returns an HTML login page", async () => {
    fetchMock.mockResolvedValue(
      new Response("<!DOCTYPE html><html>Sign in</html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      }),
    );

    const result = await sendToGoogleSheets({ action: "ping" });

    expect(result.ok).toBe(false);
    expect(result.hint).toContain("Anyone");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a 5xx response and then succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ ok: false, error: "boom" }, 500))
      .mockResolvedValueOnce(jsonResponse({ ok: true, appended: 1 }));

    const result = await sendToGoogleSheets({
      action: "append",
      sheet: "Events",
      row: { Title: "Demo" },
    });

    expect(result.ok).toBe(true);
    expect(result.appended).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not call the network when sync is disabled", async () => {
    process.env.GOOGLE_SHEETS_SYNC_ENABLED = "false";

    const result = await sendToGoogleSheets({ action: "ping" });

    expect(result.ok).toBe(false);
    expect(result.skipped).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a non-Apps-Script URL without calling it", async () => {
    process.env.GOOGLE_SHEETS_WEBHOOK_URL = "https://example.com/collect";

    const result = await sendToGoogleSheets({ action: "ping" });

    expect(result.ok).toBe(false);
    expect(result.error).toContain("script.google.com");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("splits large batches into 200-row requests", async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse({ ok: true, updated: 200, appended: 0 }),
    );

    const rows = Array.from({ length: 201 }, (_, index) => ({
      _key: `ROW:${index}`,
      Value: index,
    }));
    const result = await upsertSheetRows("Events", rows);

    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstBody = JSON.parse(String(fetchMock.mock.calls[0]![1].body));
    expect(firstBody.rows).toHaveLength(200);
    const secondBody = JSON.parse(String(fetchMock.mock.calls[1]![1].body));
    expect(secondBody.rows).toHaveLength(1);
  });
});

describe("Google Sheets row payloads", () => {
  const event = {
    id: "event-1",
    title: "Build Sprint",
    slug: "build-sprint",
    summary: "Summary",
    description: "Description",
    category: "WORKSHOP",
    status: "PUBLISHED",
    location: "Lab",
    startsAt: new Date("2026-02-01T10:00:00.000Z"),
    endsAt: new Date("2026-02-01T18:00:00.000Z"),
    scheduledFor: null,
    publishedAt: new Date("2026-01-01T00:00:00.000Z"),
    capacity: 50,
    allowInterest: true,
    imageUrl: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  };

  it("marks WORKSHOP events as hackathons and keys the event row", () => {
    const row = eventSheetRow(event, { interests: 3, participants: 7 });
    expect(row._key).toBe(SHEET_KEYS.event("event-1"));
    expect(row["Is Hackathon"]).toBe("YES");
    expect(row["Participating Students"]).toBe(7);
    expect(row["Starts At"]).toBe("2026-02-01T10:00:00.000Z");

    const hackathon = hackathonSheetRow(event, { participants: 7 });
    expect(hackathon._key).toBe(SHEET_KEYS.hackathon("event-1"));
    expect(hackathon["Hackathon ID"]).toBe("event-1");
  });

  it("stores student registration fields without any credential", () => {
    const row = studentSheetRow(
      {
        id: "student-1",
        name: "Aarav Kumar",
        email: "student@paavai.edu.in",
        phone: "+91 98765 43210",
        rollNumber: "PAV2023CS042",
        department: "CSE",
        year: 3,
        semester: 5,
        section: "A",
        status: "ACTIVE",
        lastLoginAt: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      { total: 4, events: 2, hackathons: 2 },
    );

    expect(row._key).toBe(SHEET_KEYS.student("student-1"));
    expect(row.Email).toBe("student@paavai.edu.in");
    expect(row.Phone).toBe("+91 98765 43210");
    expect(row["Hackathons Participated"]).toBe(2);
    expect(JSON.stringify(row)).not.toMatch(/password|hash|token/i);
  });

  it("links participation to both student and event", () => {
    const row = participationSheetRow({
      participationId: "participation-1",
      student: {
        id: "student-1",
        name: "Aarav Kumar",
        email: "student@paavai.edu.in",
        phone: null,
        rollNumber: "PAV2023CS042",
        department: "CSE",
        year: 3,
        semester: 5,
        section: null,
        status: "ACTIVE",
        lastLoginAt: null,
        createdAt: new Date(),
      },
      event,
      status: "ACTIVE",
      attendedAt: new Date("2026-01-05T00:00:00.000Z"),
    });

    expect(row._key).toBe(SHEET_KEYS.participation("participation-1"));
    expect(row["Participation ID"]).toBe("participation-1");
    expect(row["Is Hackathon"]).toBe("YES");
    expect(row.Status).toBe("ACTIVE");
    expect(row["Registered At"]).toBe("2026-01-05T00:00:00.000Z");
  });

  it("joins admin roles and announcement author details", () => {
    const admin = adminSheetRow({
      id: "admin-1",
      name: "Admin",
      email: "admin@paavai.edu.in",
      status: "ACTIVE",
      mfaEnabled: false,
      lastLoginAt: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      roles: [{ role: { key: "ADMIN", name: "Administrator" } }],
    });
    expect(admin.Roles).toBe("ADMIN");
    expect(admin._key).toBe(SHEET_KEYS.admin("admin-1"));

    const announcement = announcementSheetRow({
      id: "ann-1",
      title: "Hello",
      slug: "hello",
      body: "Body",
      priority: "HIGH",
      status: "PUBLISHED",
      publishedAt: new Date("2026-01-01T00:00:00.000Z"),
      expiresAt: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      createdBy: { name: "Admin", email: "admin@paavai.edu.in" },
    });
    expect(announcement.Author).toBe("Admin");
    expect(announcement._key).toBe(SHEET_KEYS.announcement("ann-1"));
  });

  it("orders poll options by position", () => {
    const poll = pollSheetRow({
      id: "poll-1",
      title: "Poll",
      slug: "poll",
      status: "OPEN",
      opensAt: new Date("2026-01-01T00:00:00.000Z"),
      closesAt: new Date("2026-01-02T00:00:00.000Z"),
      allowMultiple: false,
      maxSelections: 1,
      resultsVisibility: "AFTER_VOTE",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      options: [
        { label: "Second", position: 1 },
        { label: "First", position: 0 },
      ],
      _count: { ballots: 9 },
    });
    expect(poll.Options).toBe("First | Second");
    expect(poll.Ballots).toBe(9);
  });
});
