"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { adminColumnHelper } from "@/components/admin/data-table/columns";
import { DataTable, type TableState } from "@/components/admin/data-table/data-table";
import { SelectFilter } from "@/components/admin/data-table/select-filter";
import { orderDateTime } from "@/features/account/format";
import type { SavedView } from "@/features/admin/table/views";

import { auditChanges, auditRecordHref } from "../links";
import { AUDIT_ENTITIES, AUDIT_ENTITY_LABELS } from "../entities";
import type { AuditRow } from "../queries";

const helper = adminColumnHelper<AuditRow>();

function Changes({ row }: { row: AuditRow }) {
  const changes = auditChanges(row.before, row.after);
  if (changes.length === 0) return <span className="text-ink-muted">No values recorded</span>;
  return (
    <dl className="flex max-w-[32rem] min-w-[16rem] flex-col gap-1 text-xs">
      {changes.map((change) => (
        <div key={change.field} className="flex flex-wrap items-baseline gap-x-2">
          <dt className="text-ink-muted">{change.field}</dt>
          <dd className="flex min-w-0 flex-wrap items-baseline gap-x-2 font-mono break-all">
            {change.from !== null ? <span className="text-ink-muted line-through">{change.from}</span> : null}
            {change.from !== null && change.to !== null ? (
              <>
                <ArrowRight aria-hidden="true" size={12} strokeWidth={1.5} className="shrink-0 self-center" />
                <span className="sr-only">changed to</span>
              </>
            ) : null}
            {change.to !== null ? (
              <span>{change.to}</span>
            ) : (
              <span className="text-ink-muted">(removed)</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const columns = helper.columns([
  helper.accessor("createdAt", {
    id: "created",
    header: "When",
    enableHiding: false,
    cell: (info) => <span className="whitespace-nowrap">{orderDateTime.format(info.getValue())}</span>,
  }),
  helper.accessor("actorEmail", {
    header: "Who",
    cell: (info) => <span className="break-all">{info.getValue()}</span>,
  }),
  helper.accessor("action", {
    header: "Action",
    cell: (info) => <span className="font-mono text-xs whitespace-nowrap">{info.getValue()}</span>,
  }),
  helper.accessor("entityId", {
    header: "Record",
    cell: (info) => {
      const row = info.row.original;
      const href = auditRecordHref(row.entityType, row.entityId);
      const label = <span className="font-mono text-xs break-all">{row.entityId}</span>;
      return (
        <div className="max-w-[16rem] min-w-[8rem]">
          <p className="text-xs text-ink-muted">{row.entityType}</p>
          {href ? (
            <Link
              href={href}
              className="rounded-xs underline-offset-4 hover:underline focus-visible:focus-ring"
            >
              {label}
            </Link>
          ) : (
            label
          )}
        </div>
      );
    },
  }),
  helper.display({ id: "changes", header: "Changes", cell: (info) => <Changes row={info.row.original} /> }),
  helper.accessor("ipAddress", {
    header: "IP address",
    cell: (info) => (
      <span className="font-mono text-xs text-ink-muted">{info.getValue() ?? "Not recorded"}</span>
    ),
  }),
]);

const entityOptions = AUDIT_ENTITIES.map((value) => ({ value, label: AUDIT_ENTITY_LABELS[value] }));

export function AuditTable({
  rows,
  state,
  filtered,
  savedViews,
  actors,
}: {
  rows: AuditRow[];
  state: TableState;
  filtered: boolean;
  savedViews: SavedView[];
  actors: string[];
}) {
  return (
    <DataTable
      tableKey="audit"
      label="Audit log"
      columns={columns}
      data={rows}
      state={state}
      getRowId={(row) => row.id}
      rowLabel={(row) => `${row.action} on ${row.entityId}`}
      sortable={["created"]}
      searchLabel="Search action, record or email"
      filters={
        <>
          <SelectFilter param="entity" label="Area" allLabel="All areas" options={entityOptions} />
          <SelectFilter
            param="actor"
            label="Who"
            allLabel="Everyone"
            options={actors.map((email) => ({ value: email, label: email }))}
          />
        </>
      }
      filtered={filtered}
      savedViews={savedViews}
      exportHref="/admin/settings/audit/export"
      empty={{ title: "Nothing recorded yet", description: "Every change made in the admin is listed here." }}
    />
  );
}
