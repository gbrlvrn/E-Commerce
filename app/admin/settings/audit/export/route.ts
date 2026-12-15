import { exportAuditLog, parseAuditQuery } from "@/features/admin/audit-log/queries";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";

/** The audit log as CSV, filtered like the screen. Before and after values are JSON. */
export async function GET(request: Request): Promise<Response> {
  const rows = await exportAuditLog(parseAuditQuery(requestParams(request)));
  return csvResponse(
    "audit-log",
    ["When", "Who", "Action", "Area", "Record", "Before", "After", "IP address"],
    rows.map((row) => [
      row.createdAt.toISOString(),
      row.actorEmail,
      row.action,
      row.entityType,
      row.entityId,
      row.before ? JSON.stringify(row.before) : "",
      row.after ? JSON.stringify(row.after) : "",
      row.ipAddress ?? "",
    ]),
  );
}
