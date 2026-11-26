import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/client";
import { ForbiddenError, UnauthenticatedError } from "@/lib/errors";
import {
  isAdministrator,
  hasPermission,
  hasAnyPermission,
  type Permission,
} from "@/lib/auth/permissions";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: string[];
  sessionVersion: number;
  mfaEnabled: boolean;
}

export interface CurrentStudent {
  id: string;
  email: string;
  name: string;
  rollNumber: string;
  department: string;
  year: number;
  semester: number;
  section: string | null;
  phone: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

/**
 * Resolve the signed-in user and re-validate it against the database.
 *
 * The JWT session carries a `sessionVersion`; if the stored version has been
 * incremented (password change, forced logout, suspension) the session is
 * treated as invalid. This restores DB-backed revocation on top of stateless
 * JWT sessions. The whole lookup is memoised per request via React `cache`.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const sessionUser = session?.user;
  if (!sessionUser?.id) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      email: true,
      name: true,
      status: true,
      sessionVersion: true,
      mfaEnabled: true,
      roles: { select: { role: { select: { key: true, permissions: true } } } },
    },
  });

  if (!dbUser || dbUser.status !== "ACTIVE") return null;
  if (dbUser.sessionVersion !== sessionUser.sessionVersion) return null;

  const roles = dbUser.roles.map((membership) => membership.role.key);
  const permissions = [
    ...new Set(dbUser.roles.flatMap((membership) => membership.role.permissions)),
  ];

  return {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    roles,
    permissions,
    sessionVersion: dbUser.sessionVersion,
    mfaEnabled: dbUser.mfaEnabled,
  };
});

/**
 * Resolve the signed-in student (if the session belongs to a student account).
 * Student sessions are kept fully separate from administrator sessions.
 */
export const getCurrentStudent = cache(
  async (): Promise<CurrentStudent | null> => {
    const session = await auth();
    const sessionUser = session?.user;
    if (!sessionUser?.id || sessionUser.userType !== "STUDENT") return null;

    const student = await prisma.student.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        email: true,
        name: true,
        rollNumber: true,
        department: true,
        year: true,
        semester: true,
        section: true,
        phone: true,
        status: true,
        sessionVersion: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (!student || student.status !== "ACTIVE") return null;
    if (student.sessionVersion !== sessionUser.sessionVersion) return null;

    return {
      id: student.id,
      email: student.email,
      name: student.name,
      rollNumber: student.rollNumber,
      department: student.department,
      year: student.year,
      semester: student.semester,
      section: student.section,
      phone: student.phone,
      lastLoginAt: student.lastLoginAt,
      createdAt: student.createdAt,
    };
  },
);

/** Throwing variant for services and API routes. */
export async function requireUser(): Promise<CurrentUser> {  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  return user;
}

export async function requirePermission(
  permission: Permission,
): Promise<CurrentUser> {
  const user = await requireUser();
  if (!hasPermission(user.permissions, permission)) {
    throw new ForbiddenError();
  }
  return user;
}

export async function requireAnyPermission(
  permissions: readonly Permission[],
): Promise<CurrentUser> {
  const user = await requireUser();
  if (!hasAnyPermission(user.permissions, permissions)) {
    throw new ForbiddenError();
  }
  return user;
}

export async function requireAdministrator(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!isAdministrator(user.permissions)) {
    throw new ForbiddenError("Administrator access is required.");
  }
  return user;
}

/** Redirecting guard for server components (pages). */
export async function requireUserPage(
  callbackPath?: string,
): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const target = callbackPath
      ? `/login?callbackUrl=${encodeURIComponent(callbackPath)}`
      : "/login";
    redirect(target);
  }
  return user;
}

export async function requireAdministratorPage(): Promise<CurrentUser> {
  const user = await requireUserPage();
  if (!isAdministrator(user.permissions)) redirect("/events");
  return user;
}

/** Redirecting guard for student-only pages. */
export async function requireStudentPage(
  callbackPath = "/student",
): Promise<CurrentStudent> {
  const student = await getCurrentStudent();
  if (!student) {
    redirect(
      `/student/login?callbackUrl=${encodeURIComponent(callbackPath)}`,
    );
  }
  return student;
}
