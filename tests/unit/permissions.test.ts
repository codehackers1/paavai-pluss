import { describe, expect, it } from "vitest";
import {
  ADMIN_PERMISSIONS,
  ALL_PERMISSIONS,
  PERMISSIONS,
  ROLE_DEFINITIONS,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  isAdministrator,
  permissionsForRoles,
} from "@/lib/auth/permissions";

describe("hasPermission", () => {
  it("checks exact permission strings, not role names", () => {
    expect(hasPermission(["events:write"], PERMISSIONS.EVENTS_WRITE)).toBe(true);
    expect(hasPermission(["ADMIN"], PERMISSIONS.EVENTS_WRITE)).toBe(false);
  });
});

describe("hasAnyPermission / hasAllPermissions", () => {
  it("hasAnyPermission is a superset check", () => {
    expect(hasAnyPermission(["events:read"], [PERMISSIONS.EVENTS_WRITE, PERMISSIONS.EVENTS_READ])).toBe(true);
    expect(hasAnyPermission(["events:read"], [PERMISSIONS.EVENTS_WRITE])).toBe(false);
  });

  it("hasAllPermissions requires every permission", () => {
    expect(hasAllPermissions(["events:read", "polls:read"], [PERMISSIONS.EVENTS_READ, PERMISSIONS.POLLS_READ])).toBe(true);
    expect(hasAllPermissions(["events:read"], [PERMISSIONS.EVENTS_READ, PERMISSIONS.POLLS_READ])).toBe(false);
  });
});

describe("isAdministrator", () => {
  it("is true only with settings:write", () => {
    expect(isAdministrator(ADMIN_PERMISSIONS)).toBe(true);
    expect(isAdministrator(["events:read"])).toBe(false);
  });
});

describe("role definitions", () => {
  it("grants administrators every permission", () => {
    expect(new Set(ROLE_DEFINITIONS.ADMIN.permissions)).toEqual(new Set(ALL_PERMISSIONS));
  });

  it("defines ADMIN as the only role — the student-facing side is anonymous", () => {
    expect(Object.keys(ROLE_DEFINITIONS)).toEqual(["ADMIN"]);
    expect(ROLE_DEFINITIONS.ADMIN.name).toBe("Administrator");
  });
});

describe("permissionsForRoles", () => {
  it("unions the permissions of the supplied roles", () => {
    const granted = permissionsForRoles(["ADMIN"]);
    expect(new Set(granted)).toEqual(new Set(ALL_PERMISSIONS));
  });

  it("ignores unknown roles", () => {
    expect(permissionsForRoles(["GHOST"])).toEqual([]);
  });
});