import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { StudentLoginForm } from "@/app/(portal)/student/login/student-login-form";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Student sign in" };

export default async function StudentLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;

  return (
    <Container className="py-10 sm:py-14">
      <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="type-eyebrow">Student portal</p>
          <h1 className="mt-2 max-w-xl text-[clamp(2rem,3.8vw,3.2rem)] font-extrabold leading-[0.95] tracking-tighter">
            Your campus, your profile, all in one place.
          </h1>
          <p className="mt-4 max-w-lg text-sm font-medium leading-relaxed text-ink-soft">
            Sign in with your college account to see your student details and
            everything happening across {publicEnv.collegeName}.
          </p>

          <ul className="mt-6 grid max-w-md gap-2.5 text-sm font-medium text-ink-soft">
            {[
              "View your roll number, department and semester",
              "Track upcoming events and live polls",
              "Read official campus announcements",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border-2 border-black bg-[#b7c6c2] text-[0.75rem] font-extrabold">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-6 max-w-md rounded-2xl border-2 border-black bg-[#171e19] p-4 neo-shadow-sm">
            <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.16em] text-[#b7c6c2]">
              Demo student account
            </p>
            <p className="mt-2 font-mono text-xs text-[#ffe17c]">
              student@paavai.edu.in
            </p>
            <p className="font-mono text-xs text-[#ffe17c]">Student@Dev2026!</p>
          </div>

          <p className="mt-4 text-xs font-medium text-ink-muted">
            Prefer to browse without signing in?{" "}
            <Link
              href="/"
              className="font-extrabold text-black underline underline-offset-4 hover:text-[#171e19]"
            >
              Continue anonymously
            </Link>
          </p>
        </div>

        <div className="rounded-3xl border-2 border-black bg-white p-6 neo-shadow-lg sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="type-eyebrow">Welcome back</p>
              <h2 className="type-title mt-1">Student sign in</h2>
              <p className="mt-1.5 text-sm font-medium text-ink-muted">
                Use your college email address and password.
              </p>
            </div>
            <span className="shrink-0 rounded-full border-2 border-black bg-[#ffe17c] px-2.5 py-1 text-[0.625rem] font-extrabold uppercase tracking-[0.12em]">
              Students
            </span>
          </div>
          <div className="mt-6">
            <StudentLoginForm callbackUrl={params.callbackUrl} />
          </div>
        </div>
      </div>
    </Container>
  );
}
