import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = { title: "About" };

const VALUES = [
  {
    title: "Anonymous by design",
    body: "Browsing, reacting and voting need no account. The platform stores aggregate counts, not a roster of students.",
    bg: "bg-[#b7c6c2]",
  },
  {
    title: "One campus calendar",
    body: "Events, hackathons, polls and notices live together, so nothing important gets buried in a group chat.",
    bg: "bg-[#ffe17c] neo-shadow-md",
  },
  {
    title: "Built to be trusted",
    body: "Administrators publish through an audited console. Vote choices are never stored with a device or identity.",
    bg: "bg-white",
  },
];

export default function AboutPage() {
  return (
    <Container size="narrow" className="py-14 sm:py-20">
      <p className="type-eyebrow about-rise">About the platform</p>
      <h1
        className="type-display about-rise mt-4 max-w-3xl"
        style={{ animationDelay: "60ms" }}
      >
        A college platform for participation — without giving up your identity.
      </h1>

      <div
        className="about-rise mt-8 rounded-2xl border-2 border-black bg-white p-6 text-base font-medium leading-relaxed text-ink-soft neo-shadow-sm sm:p-8"
        style={{ animationDelay: "120ms" }}
      >
        <p>
          {publicEnv.collegeShortName}+ is a student engagement platform for{" "}
          {publicEnv.collegeName}. It connects the campus community with events,
          collects anonymous opinions through live polls, publishes
          announcements, and turns that participation into aggregate insight for
          the administration.
        </p>
        <p className="mt-4">
          Browsing, reacting and voting stay anonymous from any browser. Students
          can optionally sign in to keep a private record of the events and
          hackathons they take part in, while the administration signs in to
          manage content and read campus-wide participation and analytics.
        </p>
      </div>

      {/* Builder profile */}
      <section
        className="about-rise mt-10 overflow-hidden rounded-3xl border-2 border-black bg-[#ffe17c] neo-shadow-md"
        style={{ animationDelay: "180ms" }}
      >
        <div className="grid gap-0 lg:grid-cols-[minmax(0,19rem)_1fr]">
          <div className="neo-dots relative border-b-2 border-black bg-[#b7c6c2] p-5 lg:border-b-0 lg:border-r-2">
            <div className="about-float relative aspect-[4/5] overflow-hidden rounded-2xl border-2 border-black bg-[#ffe17c] neo-shadow-sm">
              <Image
                src="/nishanth-murugesan.jpg"
                alt="Portrait of NISHANTH MURUGESAN, founder and builder of Paavai+"
                fill
                sizes="(min-width: 1024px) 19rem, 100vw"
                className="object-cover object-top"
                priority
              />
            </div>
            <div className="relative mt-4 flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#ffe17c] px-3 py-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.16em]">
                <span className="size-2 rounded-full bg-black" />
                Founder &amp; builder
              </p>
              <p className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#171e19] px-3 py-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.16em] text-[#ffe17c]">
                NISHIV
              </p>
            </div>
            <p className="relative mt-3 text-[0.75rem] font-extrabold uppercase tracking-[0.12em] text-black/70">
              {publicEnv.collegeName}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.2em] text-black/60">
              Built by NISHIV
            </p>
            <h2 className="mt-2 text-3xl font-extrabold leading-[1.02] tracking-tighter text-black sm:text-4xl">
              NISHANTH MURUGESAN
            </h2>
            <p className="mt-2 text-sm font-bold uppercase tracking-[0.12em] text-black/70">
              Founder · Designer · Full-stack engineer
            </p>

            <p className="mt-5 max-w-xl text-sm font-medium leading-relaxed text-black/80">
              I designed and built Paavai+ end to end — the brand, the
              Neo-Brutalist design system, the student portal, the admin console
              and the privacy-first data model behind them. The goal is simple:
              make campus life easier to join without making students give up
              their identity to do it.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Role", value: "Founder & builder" },
                { label: "Focus", value: "Privacy-first campus tech" },
                { label: "Stack", value: "Next.js · TypeScript · PostgreSQL" },
              ].map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-xl border-2 border-black bg-white px-3 py-2"
                >
                  <p className="text-[0.6875rem] font-extrabold uppercase tracking-[0.14em] text-black/55">
                    {fact.label}
                  </p>
                  <p className="mt-1 text-xs font-bold leading-snug text-black">
                    {fact.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.2em] text-black/60">
                What I built
              </p>
              <ul className="mt-3 grid gap-2.5">
                {[
                  "The full Paavai+ product: public site, student portal and admin console.",
                  "Anonymous events, polls and announcements with no student identity attached.",
                  "Opt-in participation records that keep each student's activity private.",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex gap-2 text-sm font-medium leading-relaxed text-black/80"
                  >
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border-2 border-black bg-[#ffe17c] text-[0.75rem] font-extrabold">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {[
                "Product design",
                "Next.js",
                "TypeScript",
                "PostgreSQL",
                "Prisma",
                "Privacy engineering",
              ].map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border-2 border-black bg-white px-3 py-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.14em]"
                >
                  {skill}
                </span>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/events"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-black px-5 py-3 text-xs font-extrabold uppercase tracking-[0.08em] text-white neo-shadow-sm neo-press"
              >
                Explore the campus
              </Link>
              {publicEnv.supportEmail ? (
                <a
                  href={`mailto:${publicEnv.supportEmail}`}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-white px-5 py-3 text-xs font-extrabold uppercase tracking-[0.08em] text-black neo-shadow-sm neo-press"
                >
                  Contact NISHIV
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Presentation */}
      <section
        className="about-rise mt-8 rounded-2xl border-2 border-black bg-[#171e19] p-6 text-white sm:p-8"
        style={{ animationDelay: "240ms" }}
      >
        <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.2em] text-[#b7c6c2]">
          Presented in association with
        </p>
        <p className="mt-3 text-3xl font-extrabold tracking-tighter sm:text-4xl">
          NISHIV{" "}
          <span className="text-transparent [-webkit-text-stroke:2px_#ffe17c]">
            &amp; NISHIV Charitable Trust
          </span>
        </p>
        <p className="mt-4 max-w-xl text-sm font-medium leading-relaxed text-[#b7c6c2]">
          Institutional branding, contact details and policy text must be
          supplied and approved by the college before public launch; the values
          shipped here are configurable placeholders.
        </p>
      </section>

      {/* Values */}
      <section
        className="about-rise mt-10"
        style={{ animationDelay: "300ms" }}
      >
        <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.2em] text-black/60">
          What we stand for
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {VALUES.map((value, index) => (
            <article
              key={value.title}
              className={`about-rise rounded-2xl border-2 border-black p-5 ${value.bg}`}
              style={{ animationDelay: `${360 + index * 80}ms` }}
            >
              <h3 className="text-xl font-extrabold leading-tight tracking-tight">
                {value.title}
              </h3>
              <p className="mt-2 text-sm font-medium leading-relaxed text-black/70">
                {value.body}
              </p>
            </article>
          ))}
        </div>
      </section>
    </Container>
  );
}
