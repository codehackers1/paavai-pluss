import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import { Alert } from "@/components/ui/alert";
import { StatusPill } from "@/components/ui/status-badge";
import { PollForm } from "@/components/admin/poll-form";
import { TransitionBar, type Transition } from "@/components/admin/transition-bar";
import { PollResultsChart } from "@/components/charts/poll-results-chart";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import {
  getPollById,
  getPollResults,
} from "@/lib/services/poll-service";
import { countVisitors } from "@/lib/services/visitor-service";
import { updatePollAction, transitionPollAction } from "@/app/admin/polls/actions";
import { formatInAppZone, toDateTimeLocalValue } from "@/lib/dates";
import { formatNumber, formatPercent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const poll = await getPollById(id);
  return { title: poll ? `${poll.title} · Admin` : "Poll · Admin" };
}

function transitionsFor(status: string): Transition[] {
  switch (status) {
    case "DRAFT":
    case "SCHEDULED":
      return [
        { value: "publish", label: "Open poll", variant: "primary" },
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this poll? Archived polls cannot be edited.",
        },
      ];
    case "OPEN":
      return [
        {
          value: "close",
          label: "Close poll",
          variant: "secondary",
          confirm: "Close this poll now? No further ballots will be accepted.",
        },
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this poll?",
        },
      ];
    case "CLOSED":
      return [
        { value: "publish", label: "Reopen", variant: "secondary" },
        {
          value: "archive",
          label: "Archive",
          variant: "danger",
          confirm: "Archive this poll?",
        },
      ];
    default:
      return [];
  }
}

export default async function EditPollPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.POLLS_WRITE);
  const { id } = await params;
  const query = await searchParams;

  const poll = await getPollById(id);
  if (!poll) notFound();

  const [results, reach] = await Promise.all([
    getPollResults(poll.id),
    countVisitors(),
  ]);

  const errorMessage = typeof query.error === "string" ? query.error : undefined;
  const transitions = transitionsFor(poll.status);
  const participation =
    reach > 0 ? results.totalBallots / reach : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Polls"
        title={poll.title}
        description={`Slug: ${poll.slug}`}
        action={
          <Link href="/admin/polls" className="type-meta text-ink-muted hover:text-ink">
            ← All polls
          </Link>
        }
      />

      {query.created === "1" ? <Alert tone="success">Poll created.</Alert> : null}
      {errorMessage ? <Alert tone="danger">{errorMessage}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel title="Edit poll">
          <PollForm
            action={updatePollAction}
            submitLabel="Save changes"
            values={{
              id: poll.id,
              title: poll.title,
              description: poll.description,
              opensAt: toDateTimeLocalValue(poll.opensAt),
              closesAt: toDateTimeLocalValue(poll.closesAt),
              allowMultiple: poll.allowMultiple,
              maxSelections: String(poll.maxSelections),
              resultsVisibility: poll.resultsVisibility,
              options: poll.options.map((option) => ({
                label: option.label,
                description: option.description ?? "",
              })),
              hasBallots: results.totalBallots > 0,
            }}
          />
        </Panel>

        <div className="space-y-6">
          <Panel eyebrow="Status" title="Lifecycle">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={poll.status} />
              <span className="type-meta text-ink-muted">
                Closes {formatInAppZone(poll.closesAt, "dd MMM yyyy, HH:mm")}
              </span>
            </div>
            {transitions.length > 0 ? (
              <div className="mt-4">
                <TransitionBar
                  action={transitionPollAction}
                  id={poll.id}
                  fieldName="transition"
                  transitions={transitions}
                />
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-muted">Archived polls have no further actions.</p>
            )}
          </Panel>

          <Panel eyebrow="Privacy" title="Results">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="type-meta text-ink-muted">Ballots</dt>
                <dd className="font-display text-2xl tabular-nums">
                  {formatNumber(results.totalBallots)}
                </dd>
              </div>
              <div>
                <dt className="type-meta text-ink-muted">Reach</dt>
                <dd className="font-display text-2xl tabular-nums">
                  {formatNumber(reach)}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-ink-muted">
              Participation {participation === null ? "— (no visitors yet)" : formatPercent(participation)}
              . Reach is the approximate audience (all-time anonymous visitors); ballots
              are aggregate counts only, with no voter identity stored.
            </p>
            {results.options.length > 0 ? (
              <div className="mt-4">
                <PollResultsChart
                  data={results.options.map((option) => ({
                    label: option.label,
                    value: option.count,
                  }))}
                />
              </div>
            ) : null}
          </Panel>
        </div>
      </div>
    </div>
  );
}
