import { redirect } from "next/navigation";
import { AdminShell } from "@/components/layout/admin-shell";
import { getCurrentUser } from "@/lib/auth/session";
import {
  ADMIN_AREA_PERMISSIONS,
  hasAnyPermission,
} from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

/**
 * Administrative section guard. The layout resolves the signed-in user and
 * requires at least one administrative permission. Individual pages and every
 * server action re-check the specific permission they need, so this is a
 * convenience guard rather than the security boundary.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fadmin");
  if (!hasAnyPermission(user.permissions, ADMIN_AREA_PERMISSIONS)) {
    redirect("/events");
  }
  return <AdminShell user={user}>{children}</AdminShell>;
}
