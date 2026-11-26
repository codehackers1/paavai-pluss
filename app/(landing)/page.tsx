import { NeoHero } from "@/components/landing/neo-hero";
import {
  NeoFeatures,
  NeoFinalCta,
  NeoHowItWorks,
  NeoMarquee,
  NeoOnCampus,
  NeoPersonas,
  NeoProblemSolution,
  NeoTestimonials,
} from "@/components/landing/neo-sections";
import { getUpcomingEvents } from "@/lib/services/event-service";
import { listPollsForVisitor } from "@/lib/services/poll-service";
import { listVisibleAnnouncements } from "@/lib/services/announcement-service";
import { resolveVisitorHash } from "@/lib/anonymous/identity";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const visitorHash = await resolveVisitorHash();

  const [events, pollList, announcements] = await Promise.all([
    getUpcomingEvents(6),
    listPollsForVisitor(visitorHash),
    listVisibleAnnouncements(),
  ]);

  const openPolls = pollList
    .filter((item) => item.effectiveStatus === "OPEN")
    .slice(0, 3);
  const visiblePolls =
    openPolls.length > 0
      ? openPolls
      : pollList
          .filter((item) => item.effectiveStatus !== "CLOSED")
          .slice(0, 3);

  // Hackathons live in the events calendar as workshops / sprints.
  const hackathons = events
    .filter(
      (event) =>
        event.category === "WORKSHOP" ||
        /hackathon|hack\b/i.test(`${event.title} ${event.summary}`),
    )
    .slice(0, 2);

  const stats = {
    events: events.length,
    polls: openPolls.length,
    announcements: announcements.length,
    hackathons: hackathons.length,
  };

  return (
    <>
      <NeoHero stats={stats} events={events} />
      <NeoMarquee />
      <NeoProblemSolution />
      <NeoFeatures />

      <NeoOnCampus
        events={events}
        polls={visiblePolls.map(({ poll, effectiveStatus, hasVoted }) => ({
          slug: poll.slug,
          title: poll.title,
          effectiveStatus,
          hasVoted,
          closesAt: poll.closesAt,
        }))}
        notices={announcements.slice(0, 3)}
      />

      <NeoHowItWorks />
      <NeoPersonas />
      <NeoTestimonials />
      <NeoFinalCta />
    </>
  );
}
