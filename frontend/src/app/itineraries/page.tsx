import Link from "next/link";
import { ButtonLink, Badge, Card, EmptyState, ErrorState, PageHeader, Pagination } from "@/components/ui";
import { serverApi } from "@/lib/api/server";
import { errorMessages } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import type { Paginated } from "@/types/api";
import { ItineraryActions } from "@/components/itineraries/ItineraryActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "My itineraries", description: "Manage your travel plans." };
type SearchParams = Record<string, string | string[] | undefined>;
type Country = { _id?: string; name: string };
export interface ItinerarySummary { id: string; title: string; countries: Country[]; startDate: string; days: number; isPublic: boolean; updatedAt: string }

export default async function ItinerariesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const pageValue = Array.isArray(params.page) ? params.page[0] : params.page;
  let result: Paginated<ItinerarySummary> | null = null;
  let error: string | null = null;
  try { result = await serverApi.get<Paginated<ItinerarySummary>>("/itineraries", { query: { page: pageValue ?? 1 } }); }
  catch (cause) { error = errorMessages(cause).join(" "); }
  return <div className="space-y-8">
    <PageHeader eyebrow="Your travel plans" title="My itineraries" description="Build a day-by-day plan and keep your travel details together." />
    <div className="flex justify-end"><ButtonLink variant="accent" href="/itineraries/new">Create itinerary</ButtonLink></div>
    {error ? <ErrorState title="Itineraries could not be loaded" message={error} /> : result?.data.length ? <>
      <div className="grid gap-4 sm:grid-cols-2">{result.data.map((item) => <Card key={item.id} className="flex min-w-0 flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="break-words text-xl font-bold">{item.title}</h2><p className="mt-1 text-sm text-muted">{item.countries.map((country) => country.name).join(", ")}</p></div><Badge tone={item.isPublic ? "blue" : "gray"}>{item.isPublic ? "Public" : "Private"}</Badge></div>
        <p className="text-sm text-muted">{formatDate(item.startDate)} · {item.days} {item.days === 1 ? "day" : "days"}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3"><Link className="font-semibold text-primary hover:underline" href={`/itineraries/${item.id}`}>Open editor</Link><ItineraryActions itineraryId={item.id} title={item.title} /></div>
      </Card>)}</div>
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/itineraries" searchParams={params} />
    </> : !error ? <EmptyState title="No itineraries yet" message="Create an itinerary to start organizing your next trip." icon="map" action={<ButtonLink variant="accent" href="/itineraries/new">Create itinerary</ButtonLink>} /> : null}
  </div>;
}
