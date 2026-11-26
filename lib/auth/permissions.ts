/**
 * Centralised permission model.
 *
 * Authorization is expressed in terms of explicit permissions, never bare role
 * names. Roles are simply named bundles of permissions stored in the database
 * (see prisma/seed.ts). Code checks permissions so that adding a role is a data
 * change, not a code change.
 *
 * The student-facing platform is anonymous, so there is no student role: the
 * only accounts are administrators.
 */

export const PERMISSIONS = {
  EVENTS_READ: "events:read",
  EVENTS_WRITE: "events:write",
  EVENTS_PUBLISH: "events:publish",
  POLLS_READ: "polls:read",
  POLLS_WRITE: "polls:write",
  POLLS_PUBLISH: "polls:publish",
  POLLS_RESULTS_VIEW: "polls:results:view",
  ANNOUNCEMENTS_READ: "announcements:read",
  ANNOUNCEMENTS_WRITE: "announcements:write",
  ANNOUNCEMENTS_PUBLISH: "announcements:publish",
  ANALYTICS_READ: "analytics:read",
  AUDIT_READ: "audit:read",
  SETTINGS_READ: "settings:read",
  SETTINGS_WRITE: "settings:write",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: Permission[] = Object.values(PERMISSIONS);

export const ROLE_KEYS = {
  ADMIN: "ADMIN",
} as const;

export type RoleKey = (typeof ROLE_KEYS)[keyof typeof ROLE_KEYS];

export const ADMIN_PERMISSIONS: Permission[] = [...ALL_PERMISSIONS];

export interface RoleDefinition {
  key: RoleKey;
  name: string;
  description: string;
  permissions: Permission[];
}

export const ROLE_DEFINITIONS: Record<RoleKey, RoleDefinition> = {
  ADMIN: {
    key: ROLE_KEYS.ADMIN,
    name: "Administrator",
    description:
      "Full campus operator: manages events, polls, announcements, analytics and settings.",
    permissions: ADMIN_PERMISSIONS,
  },
};

export function hasPermission(
  granted: readonly string[],
  required: Permission,
): boolean {
  return granted.includes(required);
}

export function hasAnyPermission(
  granted: readonly string[],
  required: readonly Permission[],
): boolean {
  return required.some((permission) => granted.includes(permission));
}

export function hasAllPermissions(
  granted: readonly string[],
  required: readonly Permission[],
): boolean {
  return required.every((permission) => granted.includes(permission));
}

/** Whether the granted permission set includes administrative capability. */
export function isAdministrator(granted: readonly string[]): boolean {
  return hasPermission(granted, PERMISSIONS.SETTINGS_WRITE);
}

/** Permissions required to view any administrative area at all. */
export const ADMIN_AREA_PERMISSIONS: Permission[] = [
  PERMISSIONS.EVENTS_WRITE,
  PERMISSIONS.POLLS_WRITE,
  PERMISSIONS.ANNOUNCEMENTS_WRITE,
  PERMISSIONS.ANALYTICS_READ,
  PERMISSIONS.SETTINGS_READ,
  PERMISSIONS.AUDIT_READ,
];

/** Resolve the union of permissions from a set of role definitions. */
export function permissionsForRoles(roleKeys: readonly string[]): Permission[] {
  const set = new Set<Permission>();
  for (const key of roleKeys) {
    const definition = ROLE_DEFINITIONS[key as RoleKey];
    if (definition) definition.permissions.forEach((p) => set.add(p));
  }
  return [...set];
}