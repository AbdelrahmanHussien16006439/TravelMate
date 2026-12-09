import type { Metadata } from "next";
import { AdminHotelCreateForm } from "@/components/hotels/AdminHotelCreateForm";
import type { HotelReference } from "@/components/hotels/types";
import { Badge, Button, ButtonLink, Card, EmptyState, ErrorState, Input, PageHeader, Pagination, Table } from "@/components/ui";
import { errorMessages } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import type { Paginated } from "@/types/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotels", description: "Search and create hotel profiles." };

interface AdminHotel {
  _id: string;
  name: string;
  cityId: HotelReference | string;
  countryId: HotelReference | string;
  stars: number;
  isActive: boolean;
}

type Params = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function label(value: HotelReference | string): string {
  return typeof value === "string" ? value : value.name ?? value.code ?? "";
}

export default async function AdminHotelsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const q = first(params.q) ?? "";
  const parsedPage = Number(first(params.page));
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  let result: Paginated<AdminHotel> | null = null;
  let error: string | null = null;
  try {
    result = await serverApi.get<Paginated<AdminHotel>>("/hotels", { query: { q, page } });
  } catch (cause) {
    error = errorMessages(cause).join(" ");
  }

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Hotel directory" title="Hotels" description={result ? `${result.total} hotel${result.total === 1 ? "" : "s"}${q ? " match your search" : ""}.` : "Search hotels and create provider profiles."} actions={<ButtonLink href="#new-hotel" variant="accent">New hotel</ButtonLink>} />

      <form action="/admin/hotels" method="get" role="search" className="grid gap-3 rounded-3xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-[1fr_auto_auto]">
        <Input name="q" defaultValue={q} placeholder="Search hotel name or address" aria-label="Search hotel name or address" />
        <Button type="submit">Search</Button>
        {q && <ButtonLink href="/admin/hotels" variant="secondary">Clear</ButtonLink>}
      </form>

      {error ? <ErrorState title="The hotel list could not be loaded" message={error} /> : result?.data.length === 0 ? (
        <EmptyState title="No hotels found" message={q ? "Try a different search, or create a hotel below." : "Create a hotel profile to get started."} icon="hotel" />
      ) : result ? (
        <>
          <Table>
            <thead><tr><th>Hotel</th><th>Location</th><th>Class</th><th>Status</th><th>Hotel ID</th></tr></thead>
            <tbody>
              {result.data.map((hotel) => (
                <tr key={hotel._id}>
                  <td className="font-semibold">{hotel.name}</td>
                  <td>{[label(hotel.cityId), label(hotel.countryId)].filter(Boolean).join(", ")}</td>
                  <td>{hotel.stars} star{hotel.stars === 1 ? "" : "s"}</td>
                  <td><Badge tone={hotel.isActive ? "green" : "gray"}>{hotel.isActive ? "Active" : "Inactive"}</Badge></td>
                  <td><code className="break-all text-xs text-muted">{hotel._id}</code></td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/hotels" searchParams={params} />
        </>
      ) : null}

      <Card className="scroll-mt-8">
        <div id="new-hotel">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">Provider setup</p>
          <h2 className="mt-1 text-2xl font-extrabold">Create a hotel</h2>
          <p className="mt-1 text-sm text-muted">Choose a location from the reference data and add the public hotel profile.</p>
        </div>
        <AdminHotelCreateForm />
        </div>
      </Card>
    </div>
  );
}
