import Link from "next/link";
import { Container } from "@/components/layout/container";
import { AdminNav } from "@/components/layout/admin-nav";
import { buttonClasses } from "@/components/ui/button";
import { signOutAction } from "@/app/actions/session";
import type { CurrentUser } from "@/lib/auth/session";

export function AdminShell({
  user,
  children,
}: {
  user: CurrentUser;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#ffe17c] text-black">
      <header className="sticky top-0 z-40 h-20 border-b-2 border-black bg-[#171e19] text-white">
        <Container size="wide" className="flex h-full items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#b7c6c2] bg-black">
                <svg
                  viewBox="0 0 24 24"
                  className="size-5 text-[#ffe17c]"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" />
                </svg>
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-xl font-extrabold tracking-tight sm:text-2xl">
                  Paavai<span className="text-[#ffe17c]">+</span>
                </span>
                <span className="mt-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.2em] text-[#b7c6c2]">
                  Admin · by NISHIV
                </span>
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/events"
              className="hidden text-[0.75rem] font-extrabold uppercase tracking-[0.14em] text-[#b7c6c2] underline-offset-4 hover:text-[#ffe17c] hover:underline sm:inline"
            >
              View site
            </Link>
            <span className="hidden text-xs text-[#b7c6c2] md:inline">{user.email}</span>
            <form action={signOutAction}>
              <button
                type="submit"
                className={buttonClasses({
                  variant: "secondary",
                  size: "sm",
                  className: "bg-[#ffe17c] text-black",
                })}
              >
                Sign out
              </button>
            </form>
          </div>
        </Container>
      </header>

      <Container size="wide" className="grid gap-8 py-8 lg:grid-cols-[15rem_1fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <AdminNav />
        </aside>
        <main id="main" className="min-w-0">
          {children}
        </main>
      </Container>
    </div>
  );
}
