/**
 * Full Google Sheets backfill / mirror.
 *
 *   npm run sheets:sync          # push every admin, student, event, hackathon,
 *                                # announcement, participation and poll
 *   npm run sheets:sync -- --dry-run
 *   npm run sheets:sync -- --only=students,events
 *   npm run sheets:sync -- --check   # connectivity check only
 *
 * Rows are upserted by their stable `_key`, so running this repeatedly is safe
 * and updates existing rows instead of duplicating them.
 */
import { existsSync } from "node:fs";

if (existsSync(".env")) {
  try {
    process.loadEnvFile(".env");
  } catch {
    // Older Node versions without process.loadEnvFile use the shell env.
  }
}

import { PrismaClient } from "@prisma/client";
import {
  describeGoogleSheetsConfig,
  isGoogleSheetsConfigured,
  pingGoogleSheets,
  upsertSheetRows,
  type SheetRow,
} from "../lib/integrations/google-sheets";
import {
  SHEET_NAMES,
  adminSheetRow,
  announcementSheetRow,
  eventSheetRow,
  hackathonSheetRow,
  isHackathonCategory,
  participationSheetRow,
  pollSheetRow,
  studentSheetRow,
} from "../lib/integrations/sheets-payloads";

const prisma = new PrismaClient();

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const checkOnly = args.includes("--check");
const onlyArg = args.find((arg) => arg.startsWith("--only="));
const only = onlyArg
  ? new Set(
      onlyArg
        .slice("--only=".length)
        .split(",")
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean),
    )
  : null;

function enabled(tab: string): boolean {
  return !only || only.has(tab.toLowerCase());
}

async function buildTabs(): Promise<Array<{ sheet: string; rows: SheetRow[] }>> {
  const [admins, students, events, announcements, polls, participations] =
    await Promise.all([
      prisma.user.findMany({
        include: { roles: { include: { role: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.student.findMany({
        include: {
          participations: {
            select: { attendedAt: true, event: { select: { category: true } } },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.event.findMany({
        include: { _count: { select: { interests: true, participations: true } } },
        orderBy: { startsAt: "desc" },
      }),
      prisma.announcement.findMany({
        include: { createdBy: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.poll.findMany({
        include: {
          options: { orderBy: { position: "asc" } },
          _count: { select: { ballots: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.studentParticipation.findMany({
        include: { student: true, event: true },
        orderBy: { attendedAt: "desc" },
      }),
    ]);

  const studentRows = students.map((student) => {
    const total = student.participations.length;
    const hackathons = student.participations.filter((row) =>
      isHackathonCategory(row.event.category),
    ).length;
    const lastAttendedAt = student.participations.reduce<Date | null>(
      (latest, row) => (!latest || row.attendedAt > latest ? row.attendedAt : latest),
      null,
    );
    return studentSheetRow(student, {
      total,
      events: total - hackathons,
      hackathons,
      lastAttendedAt,
    });
  });

  const eventRows = events.map((event) =>
    eventSheetRow(event, {
      interests: event._count.interests,
      participants: event._count.participations,
    }),
  );
  const hackathonRows = events
    .filter((event) => isHackathonCategory(event.category))
    .map((event) =>
      hackathonSheetRow(event, { participants: event._count.participations }),
    );

  return [
    {
      sheet: SHEET_NAMES.admins,
      rows: admins.map((admin) => adminSheetRow(admin)),
    },
    { sheet: SHEET_NAMES.students, rows: studentRows },
    { sheet: SHEET_NAMES.events, rows: eventRows },
    { sheet: SHEET_NAMES.hackathons, rows: hackathonRows },
    {
      sheet: SHEET_NAMES.announcements,
      rows: announcements.map((announcement) => announcementSheetRow(announcement)),
    },
    {
      sheet: SHEET_NAMES.participation,
      rows: participations.map((row) =>
        participationSheetRow({
          participationId: row.id,
          student: row.student,
          event: row.event,
          status: "ACTIVE",
          attendedAt: row.attendedAt,
        }),
      ),
    },
    { sheet: SHEET_NAMES.polls, rows: polls.map((poll) => pollSheetRow(poll)) },
  ];
}

async function main(): Promise<void> {
  console.log(`Google Sheets: ${describeGoogleSheetsConfig()}`);

  if (!isGoogleSheetsConfigured()) {
    console.error(
      "\nSet GOOGLE_SHEETS_WEBHOOK_URL in .env (and keep GOOGLE_SHEETS_SYNC_ENABLED=true).\n" +
        "See docs/GOOGLE-SHEETS.md.",
    );
    process.exitCode = 1;
    return;
  }

  if (dryRun) {
    console.log("Producing payloads (no network calls)…\n");
  } else {
    const ping = await pingGoogleSheets();
    if (!ping.ok) {
      console.error(`\n✗ Web App not reachable: ${ping.error ?? "unknown error"}`);
      if (ping.hint) console.error(`  ${ping.hint}`);
      process.exitCode = 1;
      return;
    }
    console.log("✓ Web App reachable\n");
    if (checkOnly) return;
  }

  const tabs = (await buildTabs()).filter((tab) => enabled(tab.sheet));

  if (tabs.every((tab) => tab.rows.length === 0)) {
    console.log("Nothing to sync — the database has no rows yet.");
    return;
  }

  let failures = 0;
  for (const tab of tabs) {
    if (tab.rows.length === 0) {
      console.log(`• ${tab.sheet.padEnd(15)} 0 rows (skipped)`);
      continue;
    }
    if (dryRun) {
      console.log(`• ${tab.sheet.padEnd(15)} ${tab.rows.length} rows ready`);
      console.log(`  headers: ${Object.keys(tab.rows[0]!).join(", ")}`);
      continue;
    }

    // Google Apps Script can be briefly unreachable. Retry the whole tab so a
    // transient connect timeout does not leave the mirror incomplete.
    let result = await upsertSheetRows(tab.sheet, tab.rows);
    for (let attempt = 2; attempt <= 3 && !result.ok; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
      result = await upsertSheetRows(tab.sheet, tab.rows);
    }

    if (!result.ok) {
      failures += 1;
      console.error(
        `✗ ${tab.sheet.padEnd(15)} ${result.error ?? "failed"}${
          result.hint ? `\n  ${result.hint}` : ""
        }`,
      );
      continue;
    }
    console.log(
      `✓ ${tab.sheet.padEnd(15)} ${tab.rows.length} rows (updated ${result.updated ?? 0}, appended ${result.appended ?? 0})`,
    );
    // Be gentle with the Web App between tabs.
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  if (dryRun) return;
  if (failures > 0) {
    process.exitCode = 1;
    console.error(`\n${failures} tab(s) failed. Nothing was lost — re-run is safe.`);
  } else {
    console.log("\nAll tabs synced.");
  }
}

main()
  .catch((error) => {
    console.error("Sheet sync failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
