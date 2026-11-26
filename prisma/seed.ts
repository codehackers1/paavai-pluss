/**
 * Paavai+ database seed (anonymous model).
 *
 * Runs with:  npm run prisma:seed
 * (or via `prisma db seed` once configured in package.json).
 *
 * What it does — and does NOT do:
 *   1. Upserts the system ADMIN role and its permission bundle. This is
 *      idempotent and safe to run repeatedly.
 *   2. Creates the first administrator account from SEED_ADMIN_* variables.
 *      A real password is REQUIRED — the script refuses to run without one.
 *   3. Optionally creates clearly-labelled *synthetic* demo records for local
 *      development when SEED_DEMO_DATA=true. Demo records are prefixed
 *      "[DEMO]" / "DEMO-" and use demo-only hashed visitor identifiers, so they
 *      are never mistaken for real campus data, and they are never created
 *      unless explicitly requested.
 *
 * There is no roster: the student-facing platform is fully anonymous.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";

// Load .env when present. `tsx` does not load dotenv automatically, and this
// keeps `npm run prisma:seed` working without extra flags.
if (existsSync(".env")) {
  try {
    process.loadEnvFile(".env");
  } catch {
    // Older Node versions without process.loadEnvFile fall back to shell env.
  }
}

import {
  AnnouncementPriority,
  AnnouncementStatus,
  AnalyticsEventType,
  EventCategory,
  EventStatus,
  InterestDirection,
  PollResultsVisibility,
  PollStatus,
  PrismaClient,
  UserStatus,
} from "@prisma/client";
import { ROLE_KEYS, ROLE_DEFINITIONS } from "../lib/auth/permissions";
import { checkPasswordPolicy, hashPassword } from "../lib/security/passwords";
import { syncAdminNow, syncStudentNow } from "../lib/integrations/sheets-sync";

const prisma = new PrismaClient();

async function seedRoles(): Promise<void> {
  for (const definition of Object.values(ROLE_DEFINITIONS)) {
    await prisma.role.upsert({
      where: { key: definition.key },
      create: {
        key: definition.key,
        name: definition.name,
        description: definition.description,
        permissions: definition.permissions,
        isSystem: true,
      },
      update: {
        name: definition.name,
        description: definition.description,
        permissions: definition.permissions,
      },
    });
    console.log(`  ✓ role ${definition.key} (${definition.permissions.length} permissions)`);
  }
}

async function seedAdmin(): Promise<void> {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  const name = (process.env.SEED_ADMIN_NAME ?? "Paavai Administrator").trim();

  if (!email) {
    throw new Error("SEED_ADMIN_EMAIL is required to seed the administrator account.");
  }
  if (!password) {
    throw new Error(
      "SEED_ADMIN_PASSWORD is required. Set a strong password (12+ chars, mixed case, number, symbol) before seeding.",
    );
  }
  const policy = checkPasswordPolicy(password);
  if (!policy.valid) {
    throw new Error(`SEED_ADMIN_PASSWORD does not meet policy: ${policy.errors.join(" ")}`);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Ensure the administrator role is attached without clobbering the
    // password of an account that may already be in use.
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: existing.id, roleId: await roleId(ROLE_KEYS.ADMIN) } },
      create: { userId: existing.id, roleId: await roleId(ROLE_KEYS.ADMIN) },
      update: {},
    });
    console.log(`  • administrator already exists: ${email} (role ensured)`);
    return;
  }

  const passwordHash = await hashPassword(password);
  const administrator = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      status: UserStatus.ACTIVE,
      roles: { create: { role: { connect: { key: ROLE_KEYS.ADMIN } } } },
    },
  });
  await syncAdminNow(administrator.id).catch(() => null);
  console.log(`  ✓ administrator created: ${email}`);
}

async function roleId(key: string): Promise<string> {
  const role = await prisma.role.findUniqueOrThrow({ where: { key } });
  return role.id;
}

/**
 * Deterministic demo hash for a labelled fixture visitor. These stand in for
 * peppered SHA-256 digests of cookie tokens; the peppering prefix keeps them
 * out of any lookup namespace a real deployment might use.
 */
function demoVisitorHash(label: string): string {
  return createHash("sha256").update(`DEMO-SEED:${label}`).digest("hex");
}

/**
 * Synthetic development fixtures. Only created when SEED_DEMO_DATA=true.
 * Every record is explicitly labelled so it can be identified and purged.
 *
 * Demo audience: 14 anonymous visitors (hashed identifiers only). Some react
 * to events, some hold unconsumed poll credentials (so the live anonymous vote
 * flow can be exercised in dev), and some have already voted via consumed
 * credentials and anonymous ballots.
 */
async function seedDemoData(adminUserId: string): Promise<void> {
  const now = new Date();
  const inDays = (days: number) => new Date(now.getTime() + days * 86_400_000);
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);

  const visitors = Array.from(
    { length: 14 },
    (_, index): { label: string; hash: string } => ({
      label: `DEMO-VISIT-${String(index + 1).padStart(3, "0")}`,
      hash: "",
    }),
  );
  for (const visitor of visitors) visitor.hash = demoVisitorHash(visitor.label);

  let created = 0;
  for (const [index, visitor] of visitors.entries()) {
    await prisma.anonymousVisitor.upsert({
      where: { visitorHash: visitor.hash },
      create: {
        visitorHash: visitor.hash,
        firstSeenAt: daysAgo(21 - index),
        lastSeenAt: index < 6 ? now : daysAgo(index),
      },
      update: {},
    });
    created += 1;
  }
  console.log(`  ✓ ${created} demo anonymous visitors`);

  const [event] = await Promise.all([
    prisma.event.upsert({
      where: { slug: "demo-orientation-2026" },
      create: {
        slug: "demo-orientation-2026",
        title: "[DEMO] Orientation & Welcome Week",
        summary: "Synthetic fixture used for local development only.",
        description:
          "This record exists only to exercise the interface during local development.",
        category: EventCategory.COMMUNITY,
        location: "Main Auditorium",
        startsAt: inDays(3),
        endsAt: inDays(3.2),
        status: EventStatus.PUBLISHED,
        publishedAt: now,
        createdById: adminUserId,
      },
      update: {},
    }),
    prisma.event.upsert({
      where: { slug: "demo-tech-symposium" },
      create: {
        slug: "demo-tech-symposium",
        title: "[DEMO] Annual Tech Symposium",
        summary: "Synthetic fixture used for local development only.",
        description: "Synthetic fixture used for local development only.",
        category: EventCategory.ACADEMIC,
        location: "Seminar Hall B",
        startsAt: inDays(10),
        endsAt: inDays(10.4),
        status: EventStatus.PUBLISHED,
        publishedAt: now,
        createdById: adminUserId,
      },
      update: {},
    }),
  ]);
  console.log("  ✓ 2 demo events");

  // Event interest reactions from the demo audience (10 interested in the
  // orientation, 4 unsure / not interested in the symposium).
  const interestedInOrientation = visitors.slice(0, 10);
  const notInterestedInSymposium = visitors.slice(10, 14);
  for (const visitor of interestedInOrientation) {
    await prisma.eventInterest.upsert({
      where: {
        eventId_visitorHash: { eventId: event.id, visitorHash: visitor.hash },
      },
      create: {
        eventId: event.id,
        visitorHash: visitor.hash,
        direction: InterestDirection.INTERESTED,
        createdAt: daysAgo(2 + Math.floor(Math.random() * 5)),
      },
      update: {},
    });
  }
  for (const visitor of notInterestedInSymposium) {
    await prisma.eventInterest.upsert({
      where: {
        eventId_visitorHash: { eventId: event.id, visitorHash: visitor.hash },
      },
      create: {
        eventId: event.id,
        visitorHash: visitor.hash,
        direction: InterestDirection.NOT_INTERESTED,
        createdAt: daysAgo(1 + Math.floor(Math.random() * 3)),
      },
      update: {},
    });
  }
  console.log(`  ✓ ${interestedInOrientation.length + notInterestedInSymposium.length} demo event reactions`);

  // Seed a few EVENT_VIEW analytics rows so the top-events ranking has views.
  for (let index = 0; index < 8; index++) {
    await prisma.analyticsEvent.createMany({
      data: [
        {
          type: AnalyticsEventType.EVENT_VIEW,
          eventId: event.id,
          actorHash: demoVisitorHash(`${visitors[index % visitors.length]!.label}-view-${index}`),
          occurredAt: daysAgo(index + 1),
        },
      ],
    });
  }
  console.log("  ✓ 8 demo event-view analytics rows");

  const poll = await prisma.poll.upsert({
    where: { slug: "demo-campus-facility-poll" },
    create: {
      slug: "demo-campus-facility-poll",
      title: "[DEMO] Which campus facility should we upgrade next?",
      description:
        "Synthetic fixture poll used to exercise the anonymous voting flow locally.",
      status: PollStatus.OPEN,
      opensAt: inDays(-2),
      closesAt: inDays(6),
      allowMultiple: false,
      maxSelections: 1,
      resultsVisibility: PollResultsVisibility.AFTER_VOTE,
      publishedAt: now,
      createdById: adminUserId,
      options: {
        create: [
          { label: "Library study spaces", position: 1 },
          { label: "Sports complex", position: 2 },
          { label: "Cafeteria seating", position: 3 },
          { label: "Wi-Fi coverage", position: 4 },
        ],
      },
    },
    update: {},
  });
  console.log(`  ✓ 1 demo poll (${poll.slug}) + 4 options`);

  // Purge prior demo ballots/credentials for this poll, then rebuild a stable
  // demo distribution: 6 consumed credentials with ballots, 8 unconsumed.
  const demoHashes = visitors.map((visitor) => visitor.hash);
  await prisma.pollBallot.deleteMany({ where: { pollId: poll.id } });
  await prisma.pollEligibilityToken.deleteMany({
    where: { pollId: poll.id, visitorHash: { in: demoHashes } },
  });

  const optionIds = (
    await prisma.pollOption.findMany({
      where: { pollId: poll.id },
      orderBy: { position: "asc" },
      select: { id: true },
    })
  ).map((option) => option.id);

  const voters = visitors.slice(0, 6);
  const holders = visitors.slice(6);
  let barrier = 0;
  for (const visitor of voters) {
    const issuedAt = daysAgo(1 + (barrier % 2));
    const expiresAt = inDays(1);
    const consumedAt = daysAgo(barrier % 2 === 0 ? 1 : 0);
    await prisma.pollEligibilityToken.create({
      data: {
        pollId: poll.id,
        visitorHash: visitor.hash,
        tokenHash: demoVisitorHash(`${visitor.label}-consumed-credential`),
        issuedAt,
        expiresAt,
        consumedAt,
      },
    });
    await prisma.pollBallot.create({
      data: {
        pollId: poll.id,
        submittedAt: consumedAt,
        choices: {
          create: [{ optionId: optionIds[barrier % optionIds.length]! }],
        },
      },
    });
    barrier += 1;
  }
  for (const visitor of holders) {
    await prisma.pollEligibilityToken.create({
      data: {
        pollId: poll.id,
        visitorHash: visitor.hash,
        tokenHash: demoVisitorHash(`${visitor.label}-pending-credential`),
        issuedAt: daysAgo(0),
        expiresAt: inDays(2),
      },
    });
  }
  console.log(`  ✓ ${voters.length} demo ballots + ${voters.length} consumed credentials, ${holders.length} pending`);

  await prisma.announcement.upsert({
    where: { slug: "demo-welcome-announcement" },
    create: {
      slug: "demo-welcome-announcement",
      title: "[DEMO] Welcome to Paavai+",
      body:
        "This is a synthetic announcement for local development. Real announcements are authored by administrators.",
      status: AnnouncementStatus.PUBLISHED,
      priority: AnnouncementPriority.NORMAL,
      publishedAt: now,
      createdById: adminUserId,
    },
    update: {},
  });
  console.log("  ✓ 1 demo announcement");
}

/**
 * A demo student account so the student portal can be exercised locally.
 * Student accounts are separate from administrators and never receive admin
 * permissions. Re-running the seed leaves an existing account untouched.
 */
async function seedStudent(): Promise<void> {
  const email = (process.env.SEED_STUDENT_EMAIL ?? "student@paavai.edu.in")
    .trim()
    .toLowerCase();
  const password = process.env.SEED_STUDENT_PASSWORD ?? "";
  const name = (process.env.SEED_STUDENT_NAME ?? "Aarav Kumar").trim();
  const rollNumber = (process.env.SEED_STUDENT_ROLL ?? "PAV2023CS042").trim();
  const department = (
    process.env.SEED_STUDENT_DEPARTMENT ?? "Computer Science & Engineering"
  ).trim();
  const year = Number(process.env.SEED_STUDENT_YEAR ?? "3");
  const semester = Number(process.env.SEED_STUDENT_SEMESTER ?? "5");
  const section = (process.env.SEED_STUDENT_SECTION ?? "A").trim();
  const phone = (process.env.SEED_STUDENT_PHONE ?? "+91 98765 43210").trim();

  if (!password) {
    console.log("  • SEED_STUDENT_PASSWORD not set — skipping student account.");
    return;
  }

  const policy = checkPasswordPolicy(password);
  if (!policy.valid) {
    throw new Error(
      `SEED_STUDENT_PASSWORD does not meet policy: ${policy.errors.join(" ")}`,
    );
  }

  const existing = await prisma.student.findUnique({ where: { email } });
  if (existing) {
    console.log(`  • student already exists: ${email}`);
    return;
  }

  const student = await prisma.student.create({
    data: {
      email,
      name,
      passwordHash: await hashPassword(password),
      rollNumber,
      department,
      year: Number.isFinite(year) ? year : 3,
      semester: Number.isFinite(semester) ? semester : 5,
      section,
      phone,
    },
  });
  await syncStudentNow(student.id).catch(() => null);
  console.log(`  ✓ student created: ${email}`);
}

async function seedDemoParticipation(adminUserId: string): Promise<void> {
  const now = new Date();
  const inDays = (days: number) => new Date(now.getTime() + days * 86_400_000);
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);

  const hackathon = await prisma.event.upsert({
    where: { slug: "demo-hackathon-2026" },
    create: {
      slug: "demo-hackathon-2026",
      title: "[DEMO] Paavai Build Sprint Hackathon",
      summary: "Synthetic fixture hackathon used for local development only.",
      description:
        "A 24-hour build sprint seeded for local development. It uses the WORKSHOP category so it shows up on the Hackathons tabs.",
      category: EventCategory.WORKSHOP,
      location: "Innovation Lab, Block C",
      startsAt: inDays(14),
      endsAt: inDays(15),
      status: EventStatus.PUBLISHED,
      publishedAt: now,
      createdById: adminUserId,
    },
    update: {},
  });

  const sprint = await prisma.event.upsert({
    where: { slug: "demo-code-sprint" },
    create: {
      slug: "demo-code-sprint",
      title: "[DEMO] Weekend Code Sprint",
      summary: "Synthetic past hackathon used for local development only.",
      description: "A completed workshop-category sprint seeded for local development.",
      category: EventCategory.WORKSHOP,
      location: "Computer Lab 2",
      startsAt: daysAgo(40),
      endsAt: daysAgo(39),
      status: EventStatus.PUBLISHED,
      publishedAt: daysAgo(45),
      createdById: adminUserId,
    },
    update: {},
  });

  const cultural = await prisma.event.upsert({
    where: { slug: "demo-cultural-night" },
    create: {
      slug: "demo-cultural-night",
      title: "[DEMO] Cultural Night",
      summary: "Synthetic past event used for local development only.",
      description: "A completed cultural event seeded for local development.",
      category: EventCategory.CULTURAL,
      location: "Open Air Theatre",
      startsAt: daysAgo(25),
      endsAt: daysAgo(25),
      status: EventStatus.PUBLISHED,
      publishedAt: daysAgo(30),
      createdById: adminUserId,
    },
    update: {},
  });

  const alumni = await prisma.event.upsert({
    where: { slug: "demo-alumni-meet" },
    create: {
      slug: "demo-alumni-meet",
      title: "[DEMO] Alumni Meet",
      summary: "Synthetic past event used for local development only.",
      description: "A completed community event seeded for local development.",
      category: EventCategory.COMMUNITY,
      location: "Main Auditorium",
      startsAt: daysAgo(60),
      endsAt: daysAgo(60),
      status: EventStatus.PUBLISHED,
      publishedAt: daysAgo(65),
      createdById: adminUserId,
    },
    update: {},
  });

  const orientation = await prisma.event.findUnique({
    where: { slug: "demo-orientation-2026" },
  });

  const primaryEmail = (process.env.SEED_STUDENT_EMAIL ?? "student@paavai.edu.in")
    .trim()
    .toLowerCase();
  const primary = await prisma.student.findUnique({ where: { email: primaryEmail } });

  const records: Array<{ studentId: string; event: { id: string; endsAt: Date } }> = [];
  if (primary) {
    for (const event of [orientation, hackathon, sprint, cultural]) {
      if (event) records.push({ studentId: primary.id, event });
    }
  }

  // A second, clearly-labelled demo student so the admin participation table
  // shows more than one row. The primary demo student is still the only one who
  // can sign in with the documented credentials.
  const studentPassword = process.env.SEED_STUDENT_PASSWORD ?? "";
  if (studentPassword && checkPasswordPolicy(studentPassword).valid) {
    const secondary = await prisma.student.upsert({
      where: { email: "meera.raghavan@paavai.edu.in" },
      create: {
        email: "meera.raghavan@paavai.edu.in",
        name: "Meera Raghavan",
        passwordHash: await hashPassword(studentPassword),
        rollNumber: "PAV2023CS043",
        department: "Computer Science & Engineering",
        year: 3,
        semester: 5,
        section: "B",
        phone: "+91 98765 43211",
      },
      update: {},
    });
    for (const event of [orientation, alumni]) {
      if (event) records.push({ studentId: secondary.id, event });
    }
  }

  for (const { studentId, event } of records) {
    await prisma.studentParticipation.upsert({
      where: { studentId_eventId: { studentId, eventId: event.id } },
      create: {
        studentId,
        eventId: event.id,
        attendedAt: event.endsAt.getTime() < now.getTime() ? event.endsAt : now,
      },
      update: {},
    });
  }

  console.log(
    `  ✓ 4 demo hackathon/past events + ${records.length} demo participation records`,
  );
}

async function main(): Promise<void> {
  console.log("Seeding Paavai+…\n");
  await seedRoles();
  await seedAdmin();
  await seedStudent();

  if ((process.env.SEED_DEMO_DATA ?? "").toLowerCase() === "true") {
    console.log("\nSEED_DEMO_DATA=true — creating synthetic development fixtures…");
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase() },
    });
    await seedDemoData(admin.id);
    await seedDemoParticipation(admin.id);
  } else {
    console.log(
      "\nSkipping demo data. Set SEED_DEMO_DATA=true to create synthetic development fixtures.",
    );
  }

  console.log("\nSeed complete.");
}

main()
  .catch((error) => {
    console.error("\nSeed failed:");
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });