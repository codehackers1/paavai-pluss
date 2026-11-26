import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { StatusBadge } from "@/components/ui/status-badge";
import { Alert } from "@/components/ui/alert";
import { VotePanel } from "@/components/polls/vote-panel";
import { LiveResults } from "@/components/polls/live-results";
import { getPollBySlug } from "@/lib/services/poll-service";
import { hasVisitorVoted } from "@/lib/services/voting-service";
import { resolveVisitorHash } from "@/lib/anonymous/identity";
import {
  canViewPollResults,
  resolveEffectivePollStatus,
} from "@/lib/voting/rules";
import { formatInAppZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const poll = await getPollBySlug(slug);
  return { title: poll?.title ?? "Poll" };
}

export default async function PollDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const poll = await getPollBySlug(slug);
  if (!poll) notFound();
  if (poll.status === "DRAFT" || poll.status === "ARCHIVED") notFound();

  const now = new Date();
  const effectiveStatus = resolveEffectivePollStatus(poll, now);
  const visitorHash = await resolveVisitorHash();
  const hasVoted = visitorHash
    ? await hasVisitorVoted(poll.id, visitorHash)
    : false;
  const resultsVisible = canViewPollResults(
    poll,
    { hasVoted, isAdministrator: false },
    now,
  );

  const statusTone: "success" | "neutral" | "info" =
    effectiveStatus === "OPEN" ? "success" : effectiveStatus === "SCHEDULED" ? "info" : "neutral";
  const statusLabel =
    effectiveStatus === "OPEN"
      ? "Open"
      : effectiveStatus === "SCHEDULED"
        ? "Scheduled"
        : "Closed";

  return (
    <Container size="default" className="py-10 sm:py-14">
      <Link
        href="/polls"
        className="inline-flex items-center rounded-lg border-2 border-black bg-white px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.08em] neo-shadow-sm"
      >
        ← All polls
      </Link>

      <header className="mt-6 border-b-2 border-black pb-8">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge tone={statusTone}>{statusLabel}</StatusBadge>
          <span className="type-meta text-ink-muted">
            Closes {formatInAppZone(poll.closesAt, "dd MMM yyyy, HH:mm")}
          </span>
          <span className="type-meta text-ink-muted">
            {poll.allowMultiple
              ? `Choose up to ${poll.maxSelections}`
              : "Single choice"}
          </span>
        </div>
        <h1 className="type-display mt-4">{poll.title}</h1>
        <p className="mt-3 max-w-2xl text-base text-ink-soft">{poll.description}</p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section aria-label="Vote">
          {effectiveStatus === "OPEN" && !hasVoted ? (
            <VotePanel
              pollId={poll.id}
              options={poll.options}
              allowMultiple={poll.allowMultiple}
              maxSelections={poll.maxSelections}
              hasVoted={hasVoted}
            />
          ) : hasVoted ? (
            <Alert tone="info" title="You already voted">
              This device has already submitted a ballot for this poll. One vote
              per device — your choice stays private.
            </Alert>
          ) : effectiveStatus === "SCHEDULED" ? (
            <Alert tone="info" title="Voting not open yet">
              This poll opens {formatInAppZone(poll.opensAt, "dd MMM yyyy, HH:mm")}.
            </Alert>
          ) : (
            <Alert tone="info" title="This poll has closed">
              Voting closed {formatInAppZone(poll.closesAt, "dd MMM yyyy, HH:mm")}.
            </Alert>
          )}
        </section>

        <section aria-label="Results" className="border-t-2 border-black pt-6 lg:border-t-0 lg:pt-0">
          <p className="type-eyebrow mb-3">Results</p>
          {resultsVisible ? (
            <LiveResults pollId={poll.id} />
          ) : (
            <Alert tone="warning" title="Results aren’t public yet">
              {effectiveStatus === "OPEN"
                ? "This poll keeps results hidden while it is open. Vote to unlock them if the organiser allows it."
                : "Results are visible only to the administration for this poll."}
            </Alert>
          )}
        </section>
      </div>
    </Container>
  );
}