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
import { listEventsForAdmin } from "@/lib/services/event-service";
import { eventFilterSchema, eventCategoryValues, eventStatusValues } from "@/lib/validation/event";
import { formatInAppZone } from "@/lib/dates";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Events · Admin" };
export const dynamic = "force-dynamic";

function humanise(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.EVENTS_READ);
  const params = await searchParams;

  const filter = eventFilterSchema.parse({
    q: params.q,
    category: params.category,
    status: params.status,
    page: params.page,
  });
  const result = await listEventsForAdmin(filter);
  const errorMessage = typeof params.error === "string" ? params.error : undefined;
  const created = params.created === "1";

  const buildHref = (target: number) => {
    const search = new URLSearchParams();
    if (filter.q) search.set("q", filter.q);
    if (filter.category) search.set("category", filter.category);
    if (filter.status) search.set("status", filter.status);
    search.set("page", String(target));
    return `/admin/events?${search.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Events"
        description="Create, schedule and publish campus events. Drafts are invisible to students until published."
        action={
          <Link href="/admin/events/new" className={buttonClasses({ size: "sm" })}>
            New event
          </Link>
        }
      />

      {errorMessage ? <Alert tone="danger">{errorMessage}</Alert> : null}
      {created ? <Alert tone="success">Event created.</Alert> : null}

      <FilterBar action="/admin/events">
        <FilterField label="Search">
          <Input name="q" defaultValue={filter.q ?? ""} placeholder="Title or location" />
        </FilterField>
        <FilterField label="Category">
          <Select name="category" defaultValue={filter.category ?? ""}>
            <option value="">All categories</option>
            {eventCategoryValues.map((value) => (
              <option key={value} value={value}>
                {humanise(value)}
              </option>
            ))}
          </Select>
        </FilterField>
        <FilterField label="Status">
          <Select name="status" defaultValue={filter.status ?? ""}>
            <option value="">All statuses</option>
            {eventStatusValues.map((value) => (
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
        <EmptyState
          title="No events found"
          description="Adjust the filters, or create the first event."
        />
      ) : (
        <>
          <TableWrap label="Events">
            <THead>
              <TH>Title</TH>
              <TH>Status</TH>
              <TH>Category</TH>
              <TH>Starts</TH>
              <TH className="text-right">Interests</TH>
            </THead>
            <TBody>
              {result.items.map((event) => (
                <TR key={event.id}>
                  <TD>
                    <Link href={`/admin/events/${event.id}`} className="font-medium hover:underline">
                      {event.title}
                    </Link>
                    <span className="mt-0.5 block text-xs text-ink-muted">{event.location}</span>
                  </TD>
                  <TD>
                    <StatusPill status={event.status} />
                  </TD>
                  <TD>{humanise(event.category)}</TD>
                  <TD className="whitespace-nowrap">
                    {formatInAppZone(event.startsAt, "dd MMM yyyy, HH:mm")}
                  </TD>
                  <TD className="text-right tabular-nums">{formatNumber(event._count.interests)}</TD>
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
