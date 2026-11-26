import Link from "next/link";
import { IconArrowRight } from "@/components/ui/icons";
import { formatInAppZone } from "@/lib/dates";
import { publicEnv } from "@/lib/env";

export type HeroEvent = {
  slug: string;
  title: string;
  location: string;
  startsAt: Date;
};

type HeroStats = {
  events: number;
  polls: number;
  announcements: number;
  hackathons: number;
};

export function NeoHero({
  stats,
  events,
}: {
  stats: HeroStats;
  events: HeroEvent[];
}) {
  return (
    <section className="neo-dots relative overflow-hidden border-b-2 border-black bg-[#ffe17c]">
      <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:items-center md:py-16 lg:py-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-white px-3.5 py-1.5 neo-shadow-sm">
            <span className="flex size-2.5 rounded-full bg-[#171e19]" />
            <span className="text-[0.75rem] font-extrabold uppercase tracking-[0.16em] text-black">
              Campus engagement · anonymous &amp; private
            </span>
          </p>

          <h1 className="mt-6 max-w-2xl text-[clamp(2.3rem,5.2vw,4.1rem)] font-extrabold leading-[0.94] tracking-tighter text-black">
            What&rsquo;s happening on{" "}
            <span className="text-transparent [-webkit-text-stroke:2px_#000]">
              campus
            </span>{" "}
            — and what you think about it.
          </h1>

          <p className="mt-5 max-w-xl text-[0.95rem] font-medium leading-relaxed text-black/75">
            Browse events, vote in live polls, and read announcements on{" "}
            {publicEnv.collegeName} — with no sign-in and no profile. Your device
            reacts and votes anonymously, and every result is aggregate.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-black px-6 py-3.5 text-sm font-extrabold uppercase tracking-wide text-white neo-shadow-md neo-press"
            >
              Explore events
              <IconArrowRight className="size-4" />
            </Link>
            <Link
              href="/polls"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-black bg-white px-6 py-3.5 text-sm font-extrabold uppercase tracking-wide text-black neo-shadow-sm neo-press"
            >
              Live polls
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-black/70">
            <Link href="/announcements" className="underline-offset-4 hover:text-black hover:underline">
              Announcements →
            </Link>
            <Link
              href="/events?category=WORKSHOP"
              className="underline-offset-4 hover:text-black hover:underline"
            >
              Hackathons →
            </Link>
            <Link
              href="/student/login"
              className="underline-offset-4 hover:text-black hover:underline"
            >
              Student login →
            </Link>
            <Link href="/login" className="underline-offset-4 hover:text-black hover:underline">
              Admin
            </Link>
          </div>
        </div>

        <BrowserMockup stats={stats} events={events} />
      </div>
    </section>
  );
}

function BrowserMockup({
  stats,
  events,
}: {
  stats: HeroStats;
  events: HeroEvent[];
}) {
  const max = Math.max(stats.events, stats.polls, stats.announcements, stats.hackathons, 1);
  const bars = [
    { label: "Events", value: stats.events },
    { label: "Polls", value: stats.polls },
    { label: "Notices", value: stats.announcements },
    { label: "Hacks", value: stats.hackathons },
  ];

  return (
    <div className="w-full rounded-2xl border-2 border-black bg-white neo-shadow-lg">
      <div className="flex items-center gap-1.5 rounded-t-[14px] border-b-2 border-black bg-black px-4 py-3">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-2 truncate text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-[#b7c6c2]">
          app.paavai.edu.in / campus pulse
        </span>
      </div>

      <div className="grid gap-3 p-3.5 sm:grid-cols-[1.25fr_0.75fr]">
        <div className="rounded-xl border-2 border-black bg-[#ffe17c] p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[0.6875rem] font-extrabold uppercase tracking-[0.16em] text-black/60">
              Campus pulse
            </p>
            <span className="rounded-full border-2 border-black bg-white px-2 py-0.5 text-[0.625rem] font-extrabold uppercase tracking-wider">
              Live
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold tracking-tighter text-black">
            {stats.events + stats.polls + stats.announcements}
            <span className="ml-1 text-xs font-bold uppercase tracking-wide">
              signals
            </span>
          </p>

          <div className="mt-4 flex h-24 items-end gap-2 border-b-2 border-black pb-1">
            {bars.map((bar) => (
              <div key={bar.label} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[0.6875rem] font-extrabold tabular-nums">{bar.value}</span>
                <div
                  className="w-full rounded-t border-2 border-black bg-[#171e19]"
                  style={{ height: `${18 + (bar.value / max) * 56}px` }}
                />
                <span className="text-[0.625rem] font-bold uppercase tracking-wide text-black/60">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-xl border-2 border-black bg-[#b7c6c2] p-3.5">
            <p className="text-[0.6875rem] font-extrabold uppercase tracking-[0.16em] text-black/60">
              Live polls
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tighter text-black">
              {stats.polls}
            </p>
            <p className="text-[0.6875rem] font-bold uppercase tracking-wide text-black/60">
              open now
            </p>
          </div>
          <div className="rounded-xl border-2 border-black bg-[#171e19] p-3.5 text-white">
            <p className="text-[0.6875rem] font-extrabold uppercase tracking-[0.16em] text-[#b7c6c2]">
              Notices
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tighter">{stats.announcements}</p>
            <p className="text-[0.6875rem] font-bold uppercase tracking-wide text-[#b7c6c2]">
              on the board
            </p>
          </div>
        </div>

        <div className="rounded-xl border-2 border-black p-3.5 sm:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-[0.6875rem] font-extrabold uppercase tracking-[0.16em] text-black/60">
              Next up
            </p>
            <Link
              href="/events"
              className="text-[0.6875rem] font-extrabold uppercase tracking-wide underline underline-offset-2 hover:text-black"
            >
              View all
            </Link>
          </div>
          <div className="mt-2 divide-y-2 divide-black/10">
            {events.length === 0 ? (
              <p className="py-2 text-[0.8125rem] font-medium text-black/60">
                Nothing on the calendar yet — check back soon.
              </p>
            ) : (
              events.slice(0, 2).map((event) => (
                <Link
                  key={event.slug}
                  href={`/events/${event.slug}`}
                  className="flex items-center gap-2.5 py-2"
                >
                  <span className="flex size-9 shrink-0 flex-col items-center justify-center rounded-md border-2 border-black bg-[#ffe17c] leading-none">
                    <span className="text-[0.625rem] font-bold uppercase text-black/60">
                      {formatInAppZone(event.startsAt, "MMM")}
                    </span>
                    <span className="text-xs font-extrabold tabular-nums">
                      {formatInAppZone(event.startsAt, "dd")}
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[0.8125rem] font-bold text-black">
                      {event.title}
                    </span>
                    <span className="block truncate text-[0.6875rem] font-medium text-black/55">
                      {event.location} · {formatInAppZone(event.startsAt, "HH:mm")}
                    </span>
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
