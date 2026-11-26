import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { TableWrap, THead, TH, TBody, TR, TD } from "@/components/ui/table";
import { StatusPill } from "@/components/ui/status-badge";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listPollsForAdmin } from "@/lib/services/poll-service";
import { pollFilterSchema, pollStatusValues } from "@/lib/validation/poll";
import { formatInAppZone } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Polls · Admin" };
export const dynamic = "force-dynamic";

function humanise(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export default async function AdminPollsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.POLLS_READ);
  const params = await searchParams;

  const filter = pollFilterSchema.parse({
    q: params.q,
    status: params.status,
    page: params.page,
  });
  const result = await listPollsForAdmin(filter);
  const errorMessage = typeof params.error === "string" ? params.error : undefined;

  const buildHref = (target: number) => {
    const search = new URLSearchParams();
    if (filter.q) search.set("q", filter.q);
    if (filter.status) search.set("status", filter.status);
    search.set("page", String(target));
    return `/admin/polls?${search.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student voice"
        title="Polls"
        description="Anonymous polls, open to every visitor. Ballots are stored without any device or student identifier; results are aggregate only."
        action={
          <Link href="/admin/polls/new" className={buttonClasses({ size: "sm" })}>
            New poll
          </Link>
        }
      />

      {errorMessage ? <Alert tone="danger">{errorMessage}</Alert> : null}

      <FilterBar action="/admin/polls">
        <FilterField label="Search">
          <Input name="q" defaultValue={filter.q ?? ""} placeholder="Title or description" />
        </FilterField>
        <FilterField label="Status">
          <Select name="status" defaultValue={filter.status ?? ""}>
            <option value="">All statuses</option>
            {pollStatusValues.map((value) => (
              <option key={value} value={value}>
                {humanise(value)}
              </option>
            ))}
          </Select>
        </FilterField>
        <Button type="submit" variant="secondary" size="sm">
          Apply
        </Button>
      </FilterBar>

      {result.items.length === 0 ? (
        <EmptyState title="No polls found" description="Adjust the filters, or create the first poll." />
      ) : (
        <>
          <TableWrap label="Polls">
            <THead>
              <TH>Question</TH>
              <TH>Status</TH>
              <TH>Closes</TH>
              <TH className="text-right">Ballots</TH>
            </THead>
            <TBody>
              {result.items.map((poll) => (
                <TR key={poll.id}>
                  <TD>
                    <Link href={`/admin/polls/${poll.id}`} className="font-medium hover:underline">
                      {poll.title}
                    </Link>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {poll.options.length} options
                    </span>
                  </TD>
                  <TD>
                    <StatusPill status={poll.status} />
                  </TD>
                  <TD className="whitespace-nowrap">
                    {formatInAppZone(poll.closesAt, "dd MMM yyyy, HH:mm")}
                  </TD>
                  <TD className="text-right tabular-nums">
                    {formatNumber(poll._count?.ballots ?? 0)}
                  </TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
          <Pagination page={result.page} totalPages={result.totalPages} buildHref={buildHref} />
        </>
      )}
    </div>
  );
}
