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
import { listAnnouncementsForAdmin } from "@/lib/services/announcement-service";
import { announcementFilterSchema, announcementStatusValues } from "@/lib/validation/announcement";
import { formatInAppZone } from "@/lib/dates";

export const metadata: Metadata = { title: "Announcements · Admin" };
export const dynamic = "force-dynamic";

function humanise(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export default async function AdminAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.ANNOUNCEMENTS_READ);
  const params = await searchParams;

  const filter = announcementFilterSchema.parse({
    q: params.q,
    status: params.status,
    page: params.page,
  });
  const result = await listAnnouncementsForAdmin(filter);
  const errorMessage = typeof params.error === "string" ? params.error : undefined;

  const buildHref = (target: number) => {
    const search = new URLSearchParams();
    if (filter.q) search.set("q", filter.q);
    if (filter.status) search.set("status", filter.status);
    search.set("page", String(target));
    return `/admin/announcements?${search.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Communication"
        title="Announcements"
        description="Draft, schedule and publish campus-wide notices."
        action={
          <Link href="/admin/announcements/new" className={buttonClasses({ size: "sm" })}>
            New announcement
          </Link>
        }
      />

      {errorMessage ? <Alert tone="danger">{errorMessage}</Alert> : null}

      <FilterBar action="/admin/announcements">
        <FilterField label="Search">
          <Input name="q" defaultValue={filter.q ?? ""} placeholder="Title or body" />
        </FilterField>
        <FilterField label="Status">
          <Select name="status" defaultValue={filter.status ?? ""}>
            <option value="">All statuses</option>
            {announcementStatusValues.map((value) => (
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
        <EmptyState title="No announcements found" description="Create a notice to reach the campus." />
      ) : (
        <>
          <TableWrap label="Announcements">
            <THead>
              <TH>Title</TH>
              <TH>Status</TH>
              <TH>Priority</TH>
              <TH>Published</TH>
              <TH>Expires</TH>
            </THead>
            <TBody>
              {result.items.map((announcement) => (
                <TR key={announcement.id}>
                  <TD>
                    <Link
                      href={`/admin/announcements/${announcement.id}`}
                      className="font-medium hover:underline"
                    >
                      {announcement.title}
                    </Link>
                  </TD>
                  <TD>
                    <StatusPill status={announcement.status} />
                  </TD>
                  <TD>
                    <StatusPill status={announcement.priority} />
                  </TD>
                  <TD className="whitespace-nowrap">
                    {announcement.publishedAt
                      ? formatInAppZone(announcement.publishedAt, "dd MMM yyyy, HH:mm")
                      : "—"}
                  </TD>
                  <TD className="whitespace-nowrap">
                    {announcement.expiresAt
                      ? formatInAppZone(announcement.expiresAt, "dd MMM yyyy, HH:mm")
                      : "—"}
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
