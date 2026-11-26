import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between border-r-2 border-black bg-[#171e19] p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(#ffe17c 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <Link href="/" className="relative flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-lg border-2 border-[#b7c6c2] bg-black">
            <svg
              viewBox="0 0 24 24"
              className="size-6 text-[#ffe17c]"
              fill="currentColor"
              aria-hidden
            >
              <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-2xl font-extrabold tracking-tight">
              {publicEnv.collegeShortName}
              <span className="text-[#ffe17c]">+</span>
            </span>
            <span className="mt-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.2em] text-[#b7c6c2]">
              by NISHIV
            </span>
          </span>
        </Link>
        <div className="relative">
          <p className="type-eyebrow text-[#b7c6c2]">Administration</p>
          <p className="mt-4 max-w-md text-4xl font-extrabold leading-[0.98] tracking-tighter">
            Run campus events, polls and notices from{" "}
            <span className="text-transparent [-webkit-text-stroke:2px_#ffe17c]">
              one console
            </span>
            .
          </p>
        </div>
        <p className="relative max-w-sm text-xs leading-relaxed text-[#b7c6c2]">
          Authorized {publicEnv.collegeName} administrators create and publish
          events, polls and announcements. Students use the separate student
          portal.
        </p>
      </aside>

      <main
        id="main"
        className="flex items-center justify-center bg-[#ffe17c] px-5 py-16"
      >
        <Container size="narrow" className="max-w-md px-0">
          <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow-lg sm:p-8">
            {children}
          </div>
        </Container>
      </main>
    </div>
  );
}
