import Link from "next/link";
import { serverApi } from "@/lib/api/server";
import { formatDateTime } from "@/lib/format";
import { Badge, Button, ButtonLink, EmptyState, Input, PageHeader, Pagination, Select, Table } from "@/components/ui";
import type { Paginated } from "@/types/api";

export const dynamic = "force-dynamic";
export const metadata = { title: "Audit log" };

interface Actor {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
}

interface AuditLogRow {
  _id: string;
  /** Populated with the actor's name, email and role; a bare id if the account no longer exists. */
  actorId: Actor | string | null;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
  createdAt: string;
}

/** Every action the backend writes to the audit log (GEN-07), in plain words. */
const ACTIONS: Record<string, string> = {
  MODERATOR_CREATED: "Moderator created",
  ACCOUNT_SUSPENDED: "Account suspended",
  ACCOUNT_REACTIVATED: "Account reactivated",
  PASSWORD_RESET: "Password reset",
  PROVIDER_DEACTIVATED: "Provider deactivated",
  PROVIDER_REACTIVATED: "Provider reactivated",
  REPORT_DISMISS: "Report dismissed",
  REPORT_HIDE: "Reported content hidden",
  REPORT_DELETE: "Reported content deleted",
  CONTENT_HIDDEN: "Content hidden",
  CONTENT_UNHIDDEN: "Content restored",
  CONTENT_DELETED: "Content deleted",
};

function actionLabel(action: string): string {
  return ACTIONS[action] ?? action.charAt(0) + action.slice(1).toLowerCase().replace(/_/g, " ");
}

function actionTone(action: string) {
  if (/SUSPENDED|DEACTIVATED|DELETE/.test(action)) return "red" as const;
  if (/HIDE|HIDDEN|RESET/.test(action)) return "yellow" as const;
  if (/REACTIVATED|UNHIDDEN|CREATED/.test(action)) return "green" as const;
  return "blue" as const;
}

/** "moderatorCount" → "Moderator count". */
function humanKey(key: string): string {
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function humanValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string") return value.replace(/_/g, " ");
  if (typeof value === "number") return String(value);
  return JSON.stringify(value);
}

function targetHref(type: string, id: string): string | null {
  if (type === "post") return `/blog/${id}`;
  if (type === "itinerary") return `/explore/${id}`;
  if (type === "airline") return "/admin/airlines";
  if (type === "hotel") return `/hotels/${id}`;
  return null;
}

function ActorCell({ actor }: { actor: AuditLogRow["actorId"] }) {
  if (!actor) return <span className="text-muted">System</span>;
  if (typeof actor === "string") return <span className="font-mono text-xs text-muted">{actor}</span>;
  return (
    <Link href={`/admin/audit-logs?actorId=${actor._id}`} className="block hover:underline" title="Show only this person's actions">
      <span className="font-semibold">{actor.name ?? "Unknown"}</span>
      {actor.email && <span className="block text-xs text-muted">{actor.email}</span>}
    </Link>
  );
}

export default async function AuditLogsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const actorId = typeof sp.actorId === "string" ? sp.actorId : "";
  const action = typeof sp.action === "string" ? sp.action : "";
  const startDate = typeof sp.startDate === "string" ? sp.startDate : "";
  const endDate = typeof sp.endDate === "string" ? sp.endDate : "";
  const page = Number(sp.page) || 1;
  const result = await serverApi.get<Paginated<AuditLogRow>>("/admin/audit-logs", { query: { actorId, action, startDate, endDate, page } });
  const filtered = Boolean(actorId || action || startDate || endDate);
  const actorFilter = actorId && result.data[0] && typeof result.data[0].actorId === "object" ? result.data[0].actorId : null;

  return (
    <div>
      <PageHeader
        eyebrow="📜 Administration"
        title="Audit log"
        description={`${result.total} recorded action${result.total === 1 ? "" : "s"}${actorFilter?.name ? ` by ${actorFilter.name}` : ""}.`}
      />
      <form className="mb-6 grid gap-3 rounded-3xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1fr_11rem_11rem_auto]" role="search">
        {actorId && <input type="hidden" name="actorId" value={actorId} />}
        <Select name="action" defaultValue={action} aria-label="Action">
          <option value="">All actions</option>
          {Object.entries(ACTIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Input name="startDate" type="date" defaultValue={startDate} aria-label="From date" title="From date" />
        <Input name="endDate" type="date" defaultValue={endDate} aria-label="To date" title="To date" />
        <div className="flex gap-2">
          <Button type="submit">Filter</Button>
          {filtered && <ButtonLink href="/admin/audit-logs" variant="secondary">Clear</ButtonLink>}
        </div>
      </form>
      {result.data.length === 0 ? <EmptyState emoji="📜" title="No audit entries found" message={filtered ? "Try different filters." : "Administrative actions will appear here."} /> : (
        <Table>
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
          <tbody>
            {result.data.map((entry) => {
              const href = targetHref(entry.targetType, entry.targetId);
              const details = Object.entries(entry.details ?? {});
              return (
                <tr key={entry._id}>
                  <td className="whitespace-nowrap text-muted">{formatDateTime(entry.createdAt)}</td>
                  <td><ActorCell actor={entry.actorId} /></td>
                  <td className="whitespace-nowrap"><Badge tone={actionTone(entry.action)}>{actionLabel(entry.action)}</Badge></td>
                  <td>
                    <span className="font-semibold capitalize">{entry.targetType}</span>
                    {href
                      ? <Link href={href} className="block text-xs text-primary hover:underline">View</Link>
                      : <span className="block max-w-32 truncate font-mono text-xs text-muted" title={entry.targetId}>{entry.targetId}</span>}
                  </td>
                  <td className="max-w-sm text-xs text-muted">
                    {details.length === 0 ? "—" : (
                      <dl className="space-y-0.5">
                        {details.map(([key, value]) => (
                          <div key={key} className="flex gap-1">
                            <dt className="shrink-0 font-semibold text-foreground">{humanKey(key)}:</dt>
                            <dd className="truncate" title={humanValue(value)}>{humanValue(value)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/audit-logs" searchParams={sp} />
    </div>
  );
}
