import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { FilterBar, FilterField } from "@/components/admin/filter-bar";
import { Panel } from "@/components/ui/panel";
import { TableWrap, THead, TH, TBody, TR, TD } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listAuditLogs } from "@/lib/services/audit-service";
import { formatInAppZone } from "@/lib/dates";
import { truncate } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log · Admin" };
export const dynamic = "force-dynamic";

function parseDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !value) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission(PERMISSIONS.AUDIT_READ);
  const params = await searchParams;

  const action = typeof params.action === "string" && params.action ? params.action : undefined;
  const from = parseDate(params.from);
  const toRaw = parseDate(params.to);
  const to = toRaw ? new Date(toRaw.getTime() + 24 * 60 * 60 * 1000 - 1) : undefined;
  const page = Number.parseInt(typeof params.page === "string" ? params.page : "1", 10);

  const result = await listAuditLogs({
    action,
    from,
    to,
    page: Number.isNaN(page) ? 1 : page,
    pageSize: 25,
  });
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  const buildHref = (target: number) => {
    const search = new URLSearchParams();
    if (action) search.set("action", action);
    if (typeof params.from === "string") search.set("from", params.from);
    if (typeof params.to === "string") search.set("to", params.to);
    search.set("page", String(target));
    return `/admin/audit?${search.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Accountability"
        title="Audit log"
        description="An append-only record of security-relevant activity. IP addresses are stored only as a peppered hash. Vote choices are never recorded."
      />

      <FilterBar action="/admin/audit">
        <FilterField label="Action contains">
          <Input name="action" defaultValue={action ?? ""} placeholder="e.g. votes" />
        </FilterField>
        <FilterField label="From">
          <Input
            type="date"
            name="from"
            defaultValue={typeof params.from === "string" ? params.from : ""}
          />
        </FilterField>
        <FilterField label="To">
          <Input
            type="date"
            name="to"
            defaultValue={typeof params.to === "string" ? params.to : ""}
          />
        </FilterField>
        <Button type="submit" variant="secondary" size="sm">
          Apply
        </Button>
      </FilterBar>

      <Panel>
        {result.items.length === 0 ? (
          <EmptyState title="No matching audit entries" />
        ) : (
          <>
            <TableWrap label="Audit log">
              <THead>
                <TH>When</TH>
                <TH>Action</TH>
                <TH>Actor</TH>
                <TH>Entity</TH>
                <TH>Outcome</TH>
                <TH>IP hash</TH>
              </THead>
              <TBody>
                {result.items.map((entry) => (
                  <TR key={entry.id}>
                    <TD className="whitespace-nowrap">
                      {formatInAppZone(entry.createdAt, "dd MMM yyyy, HH:mm:ss")}
                    </TD>
                    <TD className="font-mono text-xs">{entry.action}</TD>
                    <TD className="text-xs">{entry.actor?.email ?? "system"}</TD>
                    <TD className="text-xs">
                      {entry.entityType ? `${entry.entityType}` : "—"}
                      {entry.entityId ? (
                        <span className="mt-0.5 block font-mono text-[0.8125rem] text-ink-muted">
                          {truncate(entry.entityId, 14)}
                        </span>
                      ) : null}
                    </TD>
                    <TD>
                      <StatusBadge tone={entry.outcome === "SUCCESS" ? "success" : "danger"}>
                        {entry.outcome.toLowerCase()}
                      </StatusBadge>
                    </TD>
                    <TD className="font-mono text-xs text-ink-muted">
                      {entry.ipHash ? truncate(entry.ipHash, 12) : "—"}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </TableWrap>
            <Pagination page={result.page} totalPages={totalPages} buildHref={buildHref} />
          </>
        )}
      </Panel>
    </div>
  );
}
