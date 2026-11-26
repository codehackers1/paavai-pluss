import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getCurrentStudent, getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Home",
  description:
    "The student hub for Paavai Institute of Technology — events, anonymous polls, announcements and hackathons, no login required.",
};

/**
 * Neo-brutalist landing shell for the public homepage. It deliberately lives
 * outside the (portal) route group, though it shares the same header and
 * footer so the whole site stays visually consistent.
 */
export default async function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, student] = await Promise.all([
    getCurrentUser(),
    getCurrentStudent(),
  ]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#ffe17c] text-black">
      <SiteHeader user={user} student={student} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
