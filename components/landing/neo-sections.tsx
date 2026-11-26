import Link from "next/link";
import {
  IconArrowRight,
  IconCalendar,
  IconMegaphone,
  IconPoll,
  IconTrophy,
} from "@/components/ui/icons";
import { formatInAppZone } from "@/lib/dates";

export type CampusEvent = {
  slug: string;
  title: string;
  location: string;
  startsAt: Date;
  category: string;
};

export type CampusPoll = {
  slug: string;
  title: string;
  effectiveStatus: string;
  hasVoted: boolean;
  closesAt: Date;
};

export type CampusNotice = {
  title: string;
  body: string;
  priority: string;
  publishedAt: Date | null;
};

/* -------------------------------------------------------------------------- */
/* Marquee                                                                    */
/* -------------------------------------------------------------------------- */

const MARQUEE_ITEMS = [
  "Paavai Institute of Technology",
  "NISHIV",
  "NISHIV Charitable Trust",
  "Coding Club",
  "Cultural Committee",
  "Sports Council",
  "Student Affairs",
  "Alumni Network",
];

export function NeoMarquee() {
  return (
    <section
      aria-label="Paavai partners and campus bodies"
      className="overflow-hidden border-b-2 border-black bg-[#171e19] py-4"
    >
      <div className="flex w-max animate-neo-marquee items-center motion-reduce:animate-none">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex items-center" aria-hidden={copy === 1}>
            {MARQUEE_ITEMS.map((item) => (
              <span
                key={`${copy}-${item}`}
                className="flex items-center gap-6 px-6 text-xs font-extrabold uppercase tracking-[0.18em] text-[#b7c6c2] opacity-50 sm:text-sm"
              >
                {item}
                <span className="size-1.5 shrink-0 bg-[#ffe17c]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Problem vs solution                                                        */
/* -------------------------------------------------------------------------- */

const PROBLEMS = [
  "Deadlines hide across five different WhatsApp groups.",
  "Notices get buried under memes by lunchtime.",
  "No easy way to know what the campus actually thinks.",
  "Every club starts from zero when it needs an audience.",
];

const SOLUTIONS = [
  "One calendar for events, workshops, hackathons and fests.",
  "Anonymous polls with real, aggregate-only results.",
  "A priority-tagged notice board that stays current.",
  "A student profile with your details and what's next.",
];

export function NeoProblemSolution() {
  return (
    <section className="border-b-2 border-black bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-black/50">
            The campus problem
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-[1.02] tracking-tighter text-black sm:text-4xl">
            Campus info shouldn&rsquo;t feel like homework.
          </h2>
          <p className="mt-3 max-w-xl text-sm font-medium leading-relaxed text-black/65">
            Students miss things because everything lives in a different place.
            Paavai+ puts the useful bits together — and keeps participation
            anonymous.
          </p>
        </div>

        <div className="mt-10 grid gap-7 md:grid-cols-2">
          <article className="rounded-3xl border-2 border-dashed border-[#a1a1aa] bg-[#f4f4f5] p-7 opacity-70 sm:p-8">
            <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.18em] text-black/50">
              Without Paavai+
            </p>
            <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-black">
              Scattered, noisy, forgettable.
            </h3>
            <ul className="mt-6 space-y-3.5">
              {PROBLEMS.map((problem) => (
                <li key={problem} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border-2 border-[#a1a1aa] bg-white text-[0.8125rem] font-extrabold text-black/60">
                    ✕
                  </span>
                  <span className="text-sm font-medium leading-relaxed text-black/70">
                    {problem}
                  </span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-3xl border-2 border-black bg-[#ffe17c] p-7 neo-shadow-md sm:p-8">
            <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.18em] text-black/60">
              With Paavai+
            </p>
            <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-black">
              One hub. Zero noise.
            </h3>
            <ul className="mt-6 space-y-3.5">
              {SOLUTIONS.map((solution) => (
                <li key={solution} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border-2 border-black bg-black text-[0.8125rem] font-extrabold text-[#ffe17c]">
                    ✓
                  </span>
                  <span className="text-sm font-bold leading-relaxed text-black">
                    {solution}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Feature grid                                                               */
/* -------------------------------------------------------------------------- */

const FEATURES = [
  {
    title: "Events & hackathons",
    description:
      "Fests, workshops, build sprints and demo days on one shared calendar. Filter by category and never miss a date.",
    href: "/events",
    cta: "Open calendar",
    icon: <IconCalendar className="size-7" />,
  },
  {
    title: "Anonymous polls",
    description:
      "Ask the campus a question. One vote per device, stored without your identity, and results stay aggregate.",
    href: "/polls",
    cta: "See live polls",
    icon: <IconPoll className="size-7" />,
  },
  {
    title: "The notice board",
    description:
      "Priority-tagged announcements from the administration, pinned to the top when they matter most.",
    href: "/announcements",
    cta: "Read notices",
    icon: <IconMegaphone className="size-7" />,
  },
];

export function NeoFeatures() {
  return (
    <section className="neo-dots relative border-b-2 border-black bg-[#ffe17c] py-16 sm:py-20">
      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-black/50">
              Built for campus
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl font-extrabold leading-[1.02] tracking-tighter text-black sm:text-4xl">
              Everything you need. Nothing you don&rsquo;t.
            </h2>
          </div>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-black neo-shadow-sm neo-press"
          >
            Browse campus <IconArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="group flex flex-col rounded-2xl border-2 border-black bg-white p-6 neo-shadow-sm"
            >
              <span className="flex size-16 items-center justify-center rounded-xl border-2 border-black bg-[#b7c6c2] text-black transition-colors group-hover:bg-[#ffe17c]">
                {feature.icon}
              </span>
              <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-black">
                {feature.title}
              </h3>
              <p className="mt-2 flex-1 text-sm font-medium leading-relaxed text-black/65">
                {feature.description}
              </p>
              <Link
                href={feature.href}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-black underline-offset-4 hover:underline"
              >
                {feature.cta} <IconArrowRight className="size-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* On campus now — real data                                                  */
/* -------------------------------------------------------------------------- */

export function NeoOnCampus({
  events,
  polls,
  notices,
}: {
  events: CampusEvent[];
  polls: CampusPoll[];
  notices: CampusNotice[];
}) {
  return (
    <section className="border-b-2 border-black bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-black/50">
              Live right now
            </p>
            <h2 className="mt-3 text-3xl font-extrabold leading-[1.02] tracking-tighter text-black sm:text-4xl">
              On campus now.
            </h2>
          </div>
          <p className="max-w-xs text-xs font-medium leading-relaxed text-black/60">
            Real events, real polls, real notices — pulled straight from the
            campus database.
          </p>
        </div>

        <div className="mt-9 grid gap-6 md:grid-cols-3">
          {/* Events */}
          <div className="flex h-full flex-col rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
                <IconCalendar className="size-5" /> Upcoming
              </h3>
              <Link
                href="/events"
                className="text-[0.75rem] font-extrabold uppercase tracking-wide underline underline-offset-4"
              >
                All events
              </Link>
            </div>
            <div className="mt-4 flex-1 space-y-3">
              {events.length === 0 ? (
                <p className="text-sm font-medium text-black/55">
                  No events on the calendar yet.
                </p>
              ) : (
                events.slice(0, 3).map((event) => (
                  <Link
                    key={event.slug}
                    href={`/events/${event.slug}`}
                    className="flex items-start gap-3 rounded-lg border-2 border-black bg-[#ffe17c] p-2.5 transition-transform hover:-translate-y-0.5"
                  >
                    <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-md border-2 border-black bg-black leading-none text-[#ffe17c]">
                      <span className="text-[0.625rem] font-bold uppercase">
                        {formatInAppZone(event.startsAt, "MMM")}
                      </span>
                      <span className="text-sm font-extrabold tabular-nums">
                        {formatInAppZone(event.startsAt, "dd")}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-extrabold leading-snug">
                        {event.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[0.8125rem] font-medium text-black/60">
                        {event.location} ·{" "}
                        {formatInAppZone(event.startsAt, "HH:mm")}
                      </span>
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Polls */}
          <div className="flex h-full flex-col rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
                <IconPoll className="size-5" /> Live polls
              </h3>
              <Link
                href="/polls"
                className="text-[0.75rem] font-extrabold uppercase tracking-wide underline underline-offset-4"
              >
                All polls
              </Link>
            </div>
            <div className="mt-4 flex-1 space-y-3">
              {polls.length === 0 ? (
                <p className="text-sm font-medium text-black/55">
                  No polls are open right now.
                </p>
              ) : (
                polls.slice(0, 3).map((poll) => (
                  <Link
                    key={poll.slug}
                    href={`/polls/${poll.slug}`}
                    className="block rounded-lg border-2 border-black bg-[#b7c6c2] p-3 transition-transform hover:-translate-y-0.5"
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="rounded-full border-2 border-black bg-white px-2 py-0.5 text-[0.625rem] font-extrabold uppercase tracking-wider">
                        {poll.effectiveStatus === "OPEN" ? "Live" : "Soon"}
                      </span>
                      {poll.hasVoted ? (
                        <span className="rounded-full border-2 border-black bg-[#ffe17c] px-2 py-0.5 text-[0.625rem] font-extrabold uppercase tracking-wider">
                          Voted
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-2 block text-sm font-extrabold leading-snug">
                      {poll.title}
                    </span>
                    <span className="mt-1 block text-[0.8125rem] font-medium text-black/60">
                      Closes {formatInAppZone(poll.closesAt, "dd MMM, HH:mm")}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Notices */}
          <div className="flex h-full flex-col rounded-2xl border-2 border-black bg-white p-5 neo-shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
                <IconMegaphone className="size-5" /> Notices
              </h3>
              <Link
                href="/announcements"
                className="text-[0.75rem] font-extrabold uppercase tracking-wide underline underline-offset-4"
              >
                Notice board
              </Link>
            </div>
            <div className="mt-4 flex-1 space-y-3">
              {notices.length === 0 ? (
                <p className="text-sm font-medium text-black/55">
                  No announcements yet.
                </p>
              ) : (
                notices.slice(0, 3).map((notice) => (
                  <Link
                    key={notice.title}
                    href="/announcements"
                    className="block rounded-lg border-2 border-black p-3 transition-transform hover:-translate-y-0.5"
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="rounded-full border-2 border-black bg-[#ffe17c] px-2 py-0.5 text-[0.625rem] font-extrabold uppercase tracking-wider">
                        {notice.priority.toLowerCase()}
                      </span>
                      {notice.publishedAt ? (
                        <span className="text-[0.75rem] font-medium text-black/50">
                          {formatInAppZone(notice.publishedAt, "dd MMM")}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1.5 block text-sm font-extrabold leading-snug">
                      {notice.title}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-[0.8125rem] font-medium leading-relaxed text-black/55">
                      {notice.body}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* How it works                                                               */
/* -------------------------------------------------------------------------- */

const STEPS = [
  {
    number: "01",
    title: "Browse anonymously",
    body: "Open events, polls and notices without an account. No profile, no tracking, no sign-in wall.",
    border: "border-[#b7c6c2]",
  },
  {
    number: "02",
    title: "React and vote",
    body: "Tap interested or cast a poll vote. Your device gets one vote and only aggregate results are stored.",
    border: "border-[#ffe17c]",
  },
  {
    number: "03",
    title: "Sign in if you want",
    body: "Students can optionally sign in to see their roll number, department, semester and campus snapshot.",
    border: "border-white",
  },
];

export function NeoHowItWorks() {
  return (
    <section className="border-b-2 border-black bg-[#171e19] py-16 text-white sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#b7c6c2]">
            How it works
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-[1.02] tracking-tighter sm:text-4xl">
            Three taps and you&rsquo;re in.
          </h2>
        </div>

        <div className="relative mt-12 grid gap-10 md:grid-cols-3">
          <div
            aria-hidden
            className="absolute left-[16%] right-[16%] top-12 hidden h-0.5 bg-[#272727] md:block"
          />
          {STEPS.map((step) => (
            <div key={step.number} className="relative">
              <span
                className={`flex size-24 items-center justify-center rounded-full border-4 ${step.border} bg-[#171e19] text-3xl font-extrabold tracking-tighter`}
              >
                {step.number}
              </span>
              <h3 className="mt-6 text-xl font-extrabold tracking-tight text-white">
                {step.title}
              </h3>
              <p className="mt-2 max-w-xs text-sm font-medium leading-relaxed text-[#b7c6c2]">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Personas                                                                   */
/* -------------------------------------------------------------------------- */

export function NeoPersonas() {
  return (
    <section className="border-b-2 border-black bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-black/50">
            Who it&rsquo;s for
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-[1.02] tracking-tighter text-black sm:text-4xl">
            One hub, every campus role.
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <article className="flex flex-col rounded-3xl border-2 border-black bg-[#b7c6c2] p-7">
            <span className="w-fit rounded-full border-2 border-black bg-white px-3 py-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.16em]">
              First-year student
            </span>
            <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-black">
              Find your people.
            </h3>
            <p className="mt-2 flex-1 text-sm font-medium leading-relaxed text-black/70">
              Know what&rsquo;s on before the group chat does — fests, clubs,
              workshops and everything in between.
            </p>
            <Link
              href="/events"
              className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-xl border-2 border-black bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-black neo-shadow-sm neo-press"
            >
              Browse events <IconArrowRight className="size-3.5" />
            </Link>
          </article>

          <article className="flex flex-col rounded-3xl border-2 border-black bg-[#ffe17c] p-7 neo-shadow-md">
            <span className="w-fit rounded-full border-2 border-black bg-white px-3 py-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.16em]">
              Club leader
            </span>
            <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-black">
              Fill the room.
            </h3>
            <p className="mt-2 flex-1 text-sm font-medium leading-relaxed text-black/70">
              Put your event on the campus calendar and read the room with a
              live, anonymous poll before the big day.
            </p>
            <Link
              href="/events"
              className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-xl border-2 border-black bg-black px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-white neo-shadow-sm neo-press"
            >
              See the calendar <IconArrowRight className="size-3.5" />
            </Link>
          </article>

          <article className="flex flex-col rounded-3xl border-2 border-black bg-[#272727] p-7 text-white">
            <span className="w-fit rounded-full border-2 border-black bg-white px-3 py-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.16em] text-black">
              Administrator
            </span>
            <h3 className="mt-5 text-2xl font-extrabold tracking-tight">
              Run the calendar.
            </h3>
            <p className="mt-2 flex-1 text-sm font-medium leading-relaxed text-[#b7c6c2]">
              Create and publish events, polls and notices from one console —
              with a full audit trail.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-xl border-2 border-black bg-[#ffe17c] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-black neo-shadow-sm neo-press"
            >
              Admin login <IconArrowRight className="size-3.5" />
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Testimonials                                                               */
/* -------------------------------------------------------------------------- */

const QUOTES = [
  {
    quote:
      "I found out about the hackathon from the notice board, not a random group chat. That alone sold me.",
    name: "Aarav K.",
    meta: "CSE · Year 3",
  },
  {
    quote:
      "Voted on the canteen poll in about ten seconds and never had to make an account.",
    name: "Meera S.",
    meta: "ECE · Year 1",
  },
  {
    quote:
      "The profile page shows exactly what I need — roll number, semester, and what's coming up next.",
    name: "Rahul V.",
    meta: "IT · Year 2",
  },
];

export function NeoTestimonials() {
  return (
    <section className="border-b-2 border-black bg-[#b7c6c2] py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-black/50">
            Student voices
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-[1.02] tracking-tighter text-black sm:text-4xl">
            Less scrolling. More showing up.
          </h2>
          <p className="mt-2 text-xs font-medium text-black/50">
            Illustrative quotes from the demo cohort.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {QUOTES.map((quote) => (
            <figure
              key={quote.name}
              className="rounded-tr-3xl rounded-bl-3xl rounded-tl-[2px] rounded-br-[2px] border-2 border-black bg-white p-6 neo-shadow-sm"
            >
              <div className="text-lg tracking-[0.2em] text-[#ffbc2e]" aria-label="5 out of 5 stars">
                ★★★★★
              </div>
              <blockquote className="mt-4 text-sm font-semibold leading-relaxed text-black/80">
                &ldquo;{quote.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-5 border-t-2 border-black/10 pt-4">
                <span className="block text-sm font-extrabold text-black">
                  {quote.name}
                </span>
                <span className="text-xs font-medium text-black/55">
                  {quote.meta}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Final CTA                                                                  */
/* -------------------------------------------------------------------------- */

export function NeoFinalCta() {
  return (
    <section className="neo-dots relative overflow-hidden bg-[#ffe17c] py-16 sm:py-24">
      <div className="relative mx-auto w-full max-w-3xl px-4 text-center sm:px-6">
        <p className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-white px-3.5 py-1.5 text-[0.75rem] font-extrabold uppercase tracking-[0.16em] neo-shadow-sm">
          <IconTrophy className="size-3.5" /> No login needed to join in
        </p>
        <h2 className="mt-6 text-4xl font-extrabold leading-[0.98] tracking-tighter text-black sm:text-5xl">
          Your campus is already{" "}
          <span className="text-transparent [-webkit-text-stroke:2px_#000]">
            buzzing
          </span>
          .
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm font-medium leading-relaxed text-black/70 sm:text-base">
          Browse what&rsquo;s on, vote on what matters, and keep up with every
          notice — all in one place. Sign in only if you want your student
          profile.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-black px-6 py-3.5 text-sm font-extrabold uppercase tracking-wide text-white neo-shadow-md neo-press"
          >
            Explore events <IconArrowRight className="size-4" />
          </Link>
          <Link
            href="/student/login"
            className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-white px-6 py-3.5 text-sm font-extrabold uppercase tracking-wide text-black neo-shadow-sm neo-press"
          >
            Student login
          </Link>
        </div>
        <Link
          href="/login"
          className="mt-4 inline-block text-xs font-bold text-black/60 underline-offset-4 hover:text-black hover:underline"
        >
          Administrator sign in →
        </Link>
      </div>
    </section>
  );
}
