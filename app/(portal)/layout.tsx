import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getCurrentStudent, getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Public portal shell. Browsing, reacting and voting require no account.
 * Students may optionally sign in to view their own profile; administrators
 * get the management console.
 */
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, student] = await Promise.all([
    getCurrentUser(),
    getCurrentStudent(),
  ]);
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader user={user} student={student} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}