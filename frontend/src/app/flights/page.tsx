import type { Metadata } from "next";
import { Badge, Button, ButtonLink, Card, EmptyState, ErrorState, Icon, Input, PageHeader, Pagination, Select } from "@/components/ui";
import { FlightCard } from "@/components/flights/FlightCard";
import { FlightSearchForm } from "@/components/flights/FlightSearchForm";
import type { FlightSearchValues, FlightSummary } from "@/components/flights/types";
import { serverApi } from "@/lib/api/server";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { Paginated } from "@/types/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search flights",
  description: "Search available flights by route, travel dates, passengers, and cabin class.",
};

type SearchParams = Record<string, string | string[] | undefined>;

type OneWayResults = Paginated<FlightSummary>;

interface RoundTripResults {
  outbound: FlightSummary[];
  return: FlightSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

type FlightSearchResponse = OneWayResults | RoundTripResults;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function count(value: string | undefined, fallback: number): number {
  return value === undefined || value === "" ? fallback : Number(value);
}

function inputCount(value: string | undefined, fallback: number): number {
  const parsed = count(value, fallback);
  return Number.isFinite(parsed) && Number.isInteger(parsed) ? parsed : fallback;
}

function filterPrice(value?: string): number | undefined {
  if (value === undefined || value === "") return undefined;
  return Number(value);
}

function hasOutbound(results: FlightSearchResponse): results is RoundTripResults {
  return "outbound" in results;
}

function SearchFilters({ params }: { params: SearchParams }) {
  const value = (key: string) => first(params[key]);

  return (
    <Card className="p-4 sm:p-5">
      <form action="/flights" method="get" className="space-y-4">
        {(["from", "to", "departDate", "returnDate", "outbound", "adults", "children", "infants", "cabinClass"] as const).map((key) => {
          const fieldValue = value(key);
          return fieldValue ? <input key={key} type="hidden" name={key} value={fieldValue} /> : null;
        })}
        <div className="flex items-center gap-2 text-sm font-semibold"><Icon name="search" className="h-4 w-4 text-primary" />Refine your results</div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_auto] lg:items-end">
          <div className="space-y-1">
            <label htmlFor="min-price" className="block text-sm font-semibold">Minimum price</label>
            <Input id="min-price" name="minPrice" type="number" min="0" step="0.01" placeholder="No minimum" defaultValue={value("minPrice")} />
          </div>
          <div className="space-y-1">
            <label htmlFor="max-price" className="block text-sm font-semibold">Maximum price</label>
            <Input id="max-price" name="maxPrice" type="number" min="0" step="0.01" placeholder="No maximum" defaultValue={value("maxPrice")} />
          </div>
          <div className="space-y-1">
            <label htmlFor="sort-by" className="block text-sm font-semibold">Sort by</label>
            <Select id="sort-by" name="sortBy" defaultValue={value("sortBy") ?? "departureTime"}>
              <option value="departureTime">Departure time</option>
              <option value="price">Lowest price</option>
              <option value="duration">Shortest duration</option>
            </Select>
          </div>
          <Button type="submit" variant="secondary" className="w-full lg:w-auto">Apply filters</Button>
        </div>
      </form>
    </Card>
  );
}

function FlightList({ flights, title, emptyMessage, searchParams }: { flights: FlightSummary[]; title: string; emptyMessage: string; searchParams: Record<string, string | undefined> }) {
  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-extrabold">{title}</h2>
        <Badge tone="blue">{flights.length} {flights.length === 1 ? "flight" : "flights"}</Badge>
      </div>
      {flights.length ? (
        <div className="space-y-4">{flights.map((flight) => <FlightCard key={flight.id} flight={flight} searchParams={searchParams} />)}</div>
      ) : (
        <EmptyState title="No flights found" message={emptyMessage} icon="plane" />
      )}
    </section>
  );
}

/** Round trip, step 2: the outbound flight the traveller already chose, with a link to choose again. */
function ChosenOutbound({ flight, cabinId, changeHref }: { flight: FlightSummary; cabinId: string; changeHref: string }) {
  const cabin = flight.cabins.find((item) => item.id === cabinId);
  return (
    <Card className="flex flex-col gap-4 border-primary/30 bg-primary-soft/40 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-accent">Your outbound flight</p>
        <p className="mt-1 text-lg font-bold">
          {flight.departureAirport.iataCode} → {flight.arrivalAirport.iataCode} · {flight.airline?.name ?? "Flight"} {flight.flightNumber}
        </p>
        <p className="mt-1 text-sm text-muted">
          Departs {formatDateTime(flight.departureTimeUtc, flight.departureAirport.timezone)}
          {cabin ? ` · ${cabin.cabinClass.replace("_", " ")} · ${formatMoney(cabin.price)} per passenger` : ""}
        </p>
      </div>
      <ButtonLink href={changeHref} variant="secondary" size="sm">Change outbound flight</ButtonLink>
    </Card>
  );
}

export default async function FlightsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const value = (key: string) => first(params[key]);
  const from = value("from");
  const to = value("to");
  const departDate = value("departDate");
  const returnDate = value("returnDate");
  const chosenOutbound = returnDate ? value("outbound") : undefined;
  const initialValues: FlightSearchValues = {
    from,
    to,
    departDate,
    returnDate,
    adults: inputCount(value("adults"), 1),
    children: inputCount(value("children"), 0),
    infants: inputCount(value("infants"), 0),
    cabinClass: value("cabinClass") ?? "economy",
  };
  const resultSearchParams = {
    from,
    to,
    departDate,
    returnDate,
    outbound: chosenOutbound,
    adults: value("adults"),
    children: value("children"),
    infants: value("infants"),
    cabinClass: value("cabinClass"),
    minPrice: value("minPrice"),
    maxPrice: value("maxPrice"),
    sortBy: value("sortBy"),
    page: value("page"),
  };
  const canSearch = Boolean(from && to && departDate);

  let results: FlightSearchResponse | null = null;
  let errorMessage: string | null = null;
  if (canSearch) {
    try {
      results = await serverApi.get<FlightSearchResponse>("/flights/search", {
        query: {
          fromAirportId: from,
          toAirportIds: [to],
          departDate,
          returnDate,
          adults: count(value("adults"), 1),
          children: count(value("children"), 0),
          infants: count(value("infants"), 0),
          cabinClass: value("cabinClass") || undefined,
          minPrice: filterPrice(value("minPrice")),
          maxPrice: filterPrice(value("maxPrice")),
          sortBy: value("sortBy") || "departureTime",
          page: count(value("page"), 1),
        },
      });
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : "The flight search could not be completed.";
    }
  }

  const outbound = results ? (hasOutbound(results) ? results.outbound : results.data) : [];
  const returnFlights = results && hasOutbound(results) ? results.return : undefined;

  // Round trip: first choose the outbound flight, then a return flight (the outbound stays in the URL).
  let outboundFlight: FlightSummary | null = null;
  const [outboundFlightId, outboundCabinId] = (chosenOutbound ?? "").split(":");
  if (returnFlights && outboundFlightId && outboundCabinId) {
    outboundFlight = await serverApi.get<FlightSummary>(`/flights/${outboundFlightId}`, { auth: false }).catch(() => null);
  }
  const changeOutboundParams = new URLSearchParams();
  for (const [key, item] of Object.entries(resultSearchParams)) {
    if (item !== undefined && key !== "outbound" && key !== "page") changeOutboundParams.set(key, item);
  }
  const changeOutboundHref = `/flights?${changeOutboundParams.toString()}`;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Flights" title="Find your next flight" description="Compare routes, schedules and fares from airlines around the world." />
      <FlightSearchForm key={JSON.stringify(initialValues)} initialValues={initialValues} />

      {!canSearch ? (
        <EmptyState
          title="Start with your route"
          message="Choose departure and arrival airports and a travel date above to see available flights. You can add a return date for a round trip."
          icon="plane"
        />
      ) : errorMessage ? (
        <ErrorState title="We couldn't find flights right now" message={errorMessage} />
      ) : results ? (
        <div className="space-y-8">
          <SearchFilters params={params} />
          {!returnFlights ? (
            <FlightList flights={outbound} title="Outbound flights" emptyMessage="No outbound flights match this route and these filters. Try a different date or widen the price range." searchParams={resultSearchParams} />
          ) : outboundFlight ? (
            <>
              <ChosenOutbound flight={outboundFlight} cabinId={outboundCabinId} changeHref={changeOutboundHref} />
              <FlightList flights={returnFlights} title="Step 2 of 2: choose your return flight" emptyMessage="No return flights match this route and these filters. Try a different return date." searchParams={resultSearchParams} />
            </>
          ) : (
            <FlightList flights={outbound} title="Step 1 of 2: choose your outbound flight" emptyMessage="No outbound flights match this route and these filters. Try a different date or widen the price range." searchParams={resultSearchParams} />
          )}
          <Pagination page={results.page} totalPages={results.totalPages} basePath="/flights" searchParams={params} />
        </div>
      ) : null}
    </div>
  );
}
