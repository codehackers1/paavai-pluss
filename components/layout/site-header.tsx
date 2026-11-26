import Link from "next/link";
import { Container } from "@/components/layout/container";
import { SiteNav, type NavItem } from "@/components/layout/site-nav";
import { buttonClasses } from "@/components/ui/button";
import { isAdministrator } from "@/lib/auth/permissions";
import type { CurrentStudent, CurrentUser } from "@/lib/auth/session";
import { publicEnv } from "@/lib/env";
import { signOutAction } from "@/app/actions/session";

const PORTAL_NAV: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "Polls", href: "/polls" },
  { label: "Announcements", href: "/announcements" },
  { label: "About", href: "/about" },
];

/**
 * Site-wide Neo-Brutalist header. Anonymous visitors can browse everything.
 * Students may sign in to see their own profile; administrators get the
 * management console.
 */
export function SiteHeader({
  user,
  student,
}: {
  user: CurrentUser | null;
  student?: CurrentStudent | null;
}) {
  const admin = user ? isAdministrator(user.permissions) : false;

  return (
    <header className="sticky top-0 z-50 h-20 border-b-2 border-black bg-[#ffe17c]">
      <Container className="flex h-full items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-6">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-black bg-black"
              aria-label={`${publicEnv.collegeShortName}+ home`}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-5 text-[#ffe17c]"
                fill="currentColor"
                aria-hidden
              >
                <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" />
              </svg>
            </Link>
            <div className="flex flex-col leading-none">
              <Link
                href="/"
                className="text-xl font-extrabold tracking-tight text-black sm:text-2xl"
              >
                {publicEnv.collegeShortName}
                <span className="text-black">+</span>
              </Link>
              <Link
                href="/about"
                aria-label="About the platform by NISHIV"
                className="mt-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.2em] text-black/60 hover:text-black"
              >
                by NISHIV
              </Link>
            </div>
          </div>
          <SiteNav items={PORTAL_NAV} />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {student ? (
            <>
              <Link href="/student" className={buttonClasses({ size: "sm" })}>
                My profile
              </Link>
              <form action={signOutAction} className="hidden sm:block">
                <button
                  type="submit"
                  className="text-[0.8125rem] font-extrabold uppercase tracking-[0.1em] text-black/70 underline-offset-4 hover:text-black hover:underline"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : admin ? (
            <>
              <Link href="/admin" className={buttonClasses({ size: "sm" })}>
                Admin console
              </Link>
              <form action={signOutAction} className="hidden sm:block">
                <button
                  type="submit"
                  className="text-[0.8125rem] font-extrabold uppercase tracking-[0.1em] text-black/70 underline-offset-4 hover:text-black hover:underline"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/student/login"
                className={buttonClasses({ size: "sm" })}
              >
                Student login
              </Link>
              <Link
                href="/login"
                className="hidden text-[0.8125rem] font-extrabold uppercase tracking-[0.1em] text-black/70 underline-offset-4 hover:text-black hover:underline sm:block"
              >
                Admin
              </Link>
            </>
          )}
        </div>
      </Container>
    </header>
  );
}
