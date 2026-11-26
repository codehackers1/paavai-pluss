import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { PollCard } from "@/components/polls/poll-card";
import { EmptyState } from "@/components/ui/empty-state";
import { listPollsForVisitor } from "@/lib/services/poll-service";
import { resolveVisitorHash } from "@/lib/anonymous/identity";

export const metadata: Metadata = { title: "Polls" };
export const dynamic = "force-dynamic";

export default async function PollsPage() {
  const visitorHash = await resolveVisitorHash();
  const polls = await listPollsForVisitor(visitorHash);

  const openPolls = polls.filter((item) => item.effectiveStatus === "OPEN");
  const otherPolls = polls.filter((item) => item.effectiveStatus !== "OPEN");

  return (
    <Container size="default" className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Campus decisions"
        title="Polls"
        description="Anonymous, one-vote-per-device polls with live results. No account, no profile — your opinion is pooled with everyone else's."
        descriptionClassName="text-base font-semibold text-black"
      />

      <div className="mt-10 space-y-10">
        <section>
          <h2 className="type-title">Open now</h2>
          {openPolls.length === 0 ? (
            <EmptyState
              title="No polls are open right now"
              description="Check back soon — new polls open regularly."
            />
          ) : (
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {openPolls.map(({ poll, effectiveStatus, hasVoted }) => (
                <PollCard
                  key={poll.id}
                  slug={poll.slug}
                  title={poll.title}
                  description={poll.description}
                  optionCount={poll.options.length}
                  effectiveStatus={effectiveStatus}
                  closesAt={poll.closesAt}
                  hasVoted={hasVoted}
                  ballotCount={
                    poll.resultsVisibility === "ALWAYS"
                      ? poll._count?.ballots ?? null
                      : null
                  }
                />
              ))}
            </div>
          )}
        </section>

        {otherPolls.length > 0 ? (
          <section>
            <h2 className="type-title">Scheduled &amp; closed</h2>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {otherPolls.map(({ poll, effectiveStatus, hasVoted }) => (
                <PollCard
                  key={poll.id}
                  slug={poll.slug}
                  title={poll.title}
                  description={poll.description}
                  optionCount={poll.options.length}
                  effectiveStatus={effectiveStatus}
                  closesAt={poll.closesAt}
                  hasVoted={hasVoted}
                  ballotCount={
                    poll._count && poll.resultsVisibility === "ALWAYS"
                      ? poll._count.ballots
                      : null
                  }
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </Container>
  );
}