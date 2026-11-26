import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { TableWrap, THead, TH, TBody, TR, TD } from "@/components/ui/table";
import { StatusPill } from "@/components/ui/status-badge";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listEventsForAdmin } from "@/lib/services/event-service";
import { getEventParticipationCounts } from "@/lib/services/participation-service";
import { formatInAppZone } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Hackathons · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminHackathonsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requirePermission(PERMISSIONS.EVENTS_READ);
  const params = await searchParams;
  const page = Number.parseInt(params.page ?? "1", 10);

  const result = await listEventsForAdmin({ q: undefined, category: "WORKSHOP", page });
  const participation = await getEventParticipationCounts(
    result.items.map((event) => event.id),
  );

  const buildHref = (target: number) =>
    `/admin/hackathons?page=${target}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Hackathons"
        description="Hackathons and hands-on workshops (the WORKSHOP category). Open one to manage it or review participation."
        action={
          <Link href="/admin/events/new" className={buttonClasses({ size: "sm" })}>
            New event
          </Link>
        }
      />

      {result.items.length === 0 ? (
        <EmptyState
          eyebrow="Hackathons"
          title="No hackathons yet"
          description="Create an event with the Workshop category to publish it here and on the student Hackathons tab."
          action={
            <Link href="/admin/events/new" className={buttonClasses({ size: "sm" })}>
              Create a hackathon
            </Link>
          }
        />
      ) : (
        <>
          <TableWrap label="Hackathons">
            <THead>
              <TH>Hackathon</TH>
              <TH>Status</TH>
              <TH>Starts</TH>
              <TH className="text-right">Interests</TH>
              <TH className="text-right">Participants</TH>
            </THead>
            <TBody>
              {result.items.map((event) => (
                <TR key={event.id}>
                  <TD>
                    <Link
                      href={`/admin/events/${event.id}`}
                      className="font-extrabold hover:underline"
                    >
                      {event.title}
                    </Link>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {event.location}
                    </span>
                  </TD>
                  <TD>
                    <StatusPill status={event.status} />
                  </TD>
                  <TD className="whitespace-nowrap">
                    {formatInAppZone(event.startsAt, "dd MMM yyyy, HH:mm")}
                  </TD>
                  <TD className="text-right tabular-nums">
                    {formatNumber(event._count.interests)}
                  </TD>
                  <TD className="text-right font-extrabold tabular-nums">
                    {formatNumber(participation.get(event.id) ?? 0)}
                  </TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
          <Pagination page={result.page} totalPages={result.totalPages} buildHref={buildHref} />
        </>
      )}

      <p className="text-xs font-medium text-ink-muted">
        Looking for every student&rsquo;s participation?{" "}
        <Link href="/admin/participation" className="font-extrabold underline underline-offset-4">
          Open the participation report
        </Link>
        .
      </p>
    </div>
  );
}
