import type { Metadata } from "next";
import { Button, ButtonLink, Card, EmptyState, Input, PageHeader, Pagination, Table } from "@/components/ui";
import type { Paginated } from "@/types/api";
import { serverApi } from "@/lib/api/server";
import { AirlineCreateForm } from "./AirlineCreateForm";
import { CopyAirlineIdButton } from "./CopyAirlineIdButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Airlines",
  description: "Search airlines and create airline profiles.",
};

interface AirlineSummary {
  _id: string;
  name: string;
  code: string;
  isActive: boolean;
}

export default async function AdminAirlinesPage({ searchParams }: PageProps<"/admin/airlines">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const page = Number(params.page) || 1;
  const result = await serverApi.get<Paginated<AirlineSummary>>("/airlines", { query: { q, page } });

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Airlines"
        title="Airline directory"
        description={`${result.total} airline${result.total === 1 ? "" : "s"}${q ? " match your search" : ""}.`}
        actions={<ButtonLink href="#new-airline" variant="accent">New airline</ButtonLink>}
      />

      <form action="/admin/airlines" method="get" role="search" className="grid gap-3 rounded-3xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-[1fr_auto_auto]">
        <Input name="q" defaultValue={q} placeholder="Search airline name or code" aria-label="Search airline name or code" />
        <Button type="submit">Search</Button>
        {q && <ButtonLink href="/admin/airlines" variant="secondary">Clear</ButtonLink>}
      </form>

      {result.data.length === 0 ? (
        <EmptyState
          icon="search"
          title="No airlines found"
          message={q ? "Try a different name or code, or create a new airline below." : "Create an airline profile to get started."}
        />
      ) : (
        <Table>
          <thead><tr><th>Airline</th><th>Code</th><th>Airline ID</th></tr></thead>
          <tbody>
            {result.data.map((airline) => (
              <tr key={airline._id}>
                <td>
                  <p className="font-semibold">{airline.name}</p>
                  <p className="text-xs text-muted">{airline.isActive ? "Active" : "Inactive"}</p>
                </td>
                <td className="font-semibold">{airline.code}</td>
                <td>
                  <div className="flex min-w-64 items-center gap-2">
                    <code className="break-all text-xs text-muted">{airline._id}</code>
                    <CopyAirlineIdButton id={airline._id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/airlines" searchParams={params} />

      <Card className="scroll-mt-8" >
        <div id="new-airline" className="mb-5 scroll-mt-8">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">Provider setup</p>
          <h2 className="mt-1 text-2xl font-extrabold">Create an airline</h2>
          <p className="mt-1 text-sm text-muted">Use a unique two or three letter airline code.</p>
        </div>
        <AirlineCreateForm />
      </Card>
    </div>
  );
}
