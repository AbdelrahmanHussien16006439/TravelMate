import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, ButtonLink, Card, EmptyState, Icon, PageHeader, StatusBadge } from "@/components/ui";
import type { FlightSummary } from "@/components/flights/types";
import { ApiError, serverApi } from "@/lib/api/server";
import { formatDateTime, formatDuration, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

interface FlightDetails extends FlightSummary {
  status: "scheduled" | "cancelled" | "departed";
  cancellationPolicy?: CancellationTier[];
}

interface CancellationTier {
  daysBefore: number;
  refundPercent: number;
}

interface AirlineProfile {
  _id: string;
  name: string;
  code: string;
  baggagePolicy: {
    extraBagPrice: number;
    maxExtraBagsPerPassenger: number;
  };
  cancellationTiers: CancellationTier[];
}

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function cityName(city: FlightSummary["departureAirport"]["cityId"], fallback: string): string {
  if (typeof city === "object") return city.name ?? city.cityId ?? fallback;
  return city || fallback;
}

async function getFlight(id: string): Promise<FlightDetails> {
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  try {
    return await serverApi.get<FlightDetails>(`/flights/${id}`, { auth: false });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) return { title: "Flight not found" };
  try {
    const flight = await serverApi.get<FlightDetails>(`/flights/${id}`, { auth: false });
    const route = `${cityName(flight.departureAirport.cityId, flight.departureAirport.iataCode)} to ${cityName(flight.arrivalAirport.cityId, flight.arrivalAirport.iataCode)}`;
    return {
      title: `${flight.flightNumber} · ${route}`,
      description: `Flight ${flight.flightNumber} from ${route}. View local departure and arrival times, cabin fares and airline policies.`,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { title: "Flight not found" };
    return { title: "Flight details" };
  }
}

function tierLabel(tiers: CancellationTier[], index: number): string {
  const tier = tiers[index];
  if (index === 0) return tier.daysBefore > 0 ? `${tier.daysBefore}+ days before` : "Any time before departure";
  const upper = tiers[index - 1].daysBefore - 1;
  return `${tier.daysBefore}–${upper} days before`;
}

/**
 * Where a cabin's button leads:
 * - one way: straight to booking;
 * - round trip, choosing the outbound flight: back to the results to pick a return flight (outbound kept in the URL);
 * - round trip, choosing the return flight: booking with both flights.
 */
function cabinAction(flight: FlightDetails, cabinId: string, params: SearchParams): { href: string; label: string } {
  const selected = `${flight.id}:${cabinId}`;
  const passengers = {
    adults: first(params.adults) ?? "1",
    children: first(params.children) ?? "0",
    infants: first(params.infants) ?? "0",
  };
  const chosenOutbound = first(params.outbound);
  if (chosenOutbound) {
    const query = new URLSearchParams({ outbound: chosenOutbound, return: selected, ...passengers });
    return { href: `/book/flight?${query.toString()}`, label: "Book round trip" };
  }
  if (first(params.returnDate)) {
    const query = new URLSearchParams();
    for (const key of ["from", "to", "departDate", "returnDate", "adults", "children", "infants", "cabinClass"]) {
      const value = first(params[key]);
      if (value !== undefined) query.set(key, value);
    }
    query.set("outbound", selected);
    return { href: `/flights?${query.toString()}`, label: "Select, then choose return" };
  }
  const query = new URLSearchParams({ outbound: selected, ...passengers });
  return { href: `/book/flight?${query.toString()}`, label: "Book this cabin" };
}

function resultsHref(params: SearchParams): string {
  const query = new URLSearchParams();
  for (const key of ["from", "to", "departDate", "returnDate", "outbound", "adults", "children", "infants", "cabinClass", "minPrice", "maxPrice", "sortBy", "page"]) {
    const value = first(params[key]);
    if (value !== undefined) query.set(key, value);
  }
  return `/flights${query.size ? `?${query.toString()}` : ""}`;
}

export default async function FlightDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, queryParams] = await Promise.all([params, searchParams]);
  const flight = await getFlight(id);
  const airlineId = flight.airline?.id;
  if (!airlineId) notFound();
  const airline = await serverApi.get<AirlineProfile>(`/airlines/${airlineId}`, { auth: false });
  const departureCity = cityName(flight.departureAirport.cityId, flight.departureAirport.iataCode);
  const arrivalCity = cityName(flight.arrivalAirport.cityId, flight.arrivalAirport.iataCode);
  const cancellationTiers = [...(airline.cancellationTiers ?? flight.cancellationPolicy ?? [])]
    .sort((a, b) => b.daysBefore - a.daysBefore);
  const baggagePolicy = airline.baggagePolicy;
  const canBook = flight.status === "scheduled";

  return (
    <div className="space-y-8">
      <Link href={resultsHref(queryParams)} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-muted transition hover:border-primary/40 hover:text-primary">
        <Icon name="arrowRight" className="h-4 w-4 rotate-180" />Back to results
      </Link>

      <PageHeader
        eyebrow="Flight details"
        title={`${departureCity} to ${arrivalCity}`}
        description={`${flight.airline?.name ?? airline.name} · flight ${flight.flightNumber}`}
        actions={<StatusBadge status={flight.status} />}
      />

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-border pb-5">
          <Badge tone="blue">{flight.flightNumber}</Badge>
          <h2 className="text-lg font-bold">{airline.name}</h2>
          <span className="text-sm text-muted">{airline.code}</span>
          <span className="sm:ml-auto inline-flex items-center gap-2 text-sm font-semibold text-muted">
            <Icon name="calendar" className="h-4 w-4" />{formatDuration(flight.durationMinutes)} flight duration
          </span>
        </div>

        <div className="grid gap-8 pt-6 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Departure · local time</p>
            <p className="mt-2 text-3xl font-extrabold">{formatDateTime(flight.departureTimeUtc, flight.departureAirport.timezone).split(", ").at(-1)}</p>
            <p className="mt-1 font-semibold">{formatDateTime(flight.departureTimeUtc, flight.departureAirport.timezone).split(", ").slice(0, -1).join(", ")}</p>
            <p className="mt-3 text-lg font-bold">{departureCity} <span className="text-primary">({flight.departureAirport.iataCode})</span></p>
            <p className="text-sm text-muted">{flight.departureAirport.name}</p>
            <p className="mt-1 text-xs text-muted">{flight.departureAirport.timezone}</p>
          </div>

          <div className="flex items-center justify-center gap-2 text-primary" aria-label="Direct flight">
            <span className="h-px w-8 bg-primary/30 sm:w-14" />
            <Icon name="plane" className="h-6 w-6" />
            <span className="h-px w-8 bg-primary/30 sm:w-14" />
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Arrival · local time</p>
            <p className="mt-2 text-3xl font-extrabold">{formatDateTime(flight.arrivalTimeUtc, flight.arrivalAirport.timezone).split(", ").at(-1)}</p>
            <p className="mt-1 font-semibold">{formatDateTime(flight.arrivalTimeUtc, flight.arrivalAirport.timezone).split(", ").slice(0, -1).join(", ")}</p>
            <p className="mt-3 text-lg font-bold">{arrivalCity} <span className="text-primary">({flight.arrivalAirport.iataCode})</span></p>
            <p className="text-sm text-muted">{flight.arrivalAirport.name}</p>
            <p className="mt-1 text-xs text-muted">{flight.arrivalAirport.timezone}</p>
          </div>
        </div>
      </Card>

      <section aria-labelledby="cabins-heading" className="space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-accent">Choose your fare</p>
          <h2 id="cabins-heading" className="mt-1 text-2xl font-extrabold">Available cabins</h2>
        </div>
        {flight.cabins.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {flight.cabins.map((cabin) => {
              const unavailable = cabin.seatsRemaining <= 0 || !canBook;
              const cabinLabel = cabin.cabinClass.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
              return (
                <Card key={cabin.id} className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-bold">{cabinLabel}</h3>
                      <p className="mt-1 text-2xl font-extrabold text-primary">{formatMoney(cabin.price)} <span className="text-sm font-medium text-muted">per passenger</span></p>
                    </div>
                    <Badge tone={unavailable ? "gray" : "green"}>{unavailable ? "Unavailable" : `${cabin.seatsRemaining} seat${cabin.seatsRemaining === 1 ? "" : "s"} left`}</Badge>
                  </div>
                  <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
                    <div><dt className="text-muted">Seats left</dt><dd className="mt-1 font-semibold">{cabin.seatsRemaining}</dd></div>
                    <div><dt className="text-muted">Free bags</dt><dd className="mt-1 font-semibold">{cabin.freeBags}</dd></div>
                    <div className="col-span-2"><dt className="text-muted">Maximum bag weight</dt><dd className="mt-1 font-semibold">{cabin.maxBagWeightKg} kg per bag</dd></div>
                  </dl>
                  {unavailable ? (
                    <Button className="mt-5 w-full" variant="secondary" disabled>{flight.status === "cancelled" ? "Flight cancelled" : flight.status !== "scheduled" ? "Flight has departed" : "No seats available"}</Button>
                  ) : (
                    <ButtonLink className="mt-5 w-full" variant="accent" href={cabinAction(flight, cabin.id, queryParams).href}>{cabinAction(flight, cabin.id, queryParams).label}</ButtonLink>
                  )}
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState title="No cabins are available" message="The airline has not added any cabin fares for this flight." icon="ticket" />
        )}
      </section>

      <section aria-labelledby="baggage-heading" className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary"><Icon name="ticket" /></span>
            <div><p className="text-xs font-bold uppercase tracking-wider text-accent">Baggage</p><h2 id="baggage-heading" className="text-xl font-extrabold">{airline.name} baggage policy</h2></div>
          </div>
          {baggagePolicy ? (
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-background p-4"><dt className="text-sm text-muted">Extra bag price</dt><dd className="mt-1 font-bold">{formatMoney(baggagePolicy.extraBagPrice)} per bag</dd></div>
              <div className="rounded-xl bg-background p-4"><dt className="text-sm text-muted">Extra bags allowed</dt><dd className="mt-1 font-bold">{baggagePolicy.maxExtraBagsPerPassenger} per passenger</dd></div>
            </dl>
          ) : <p className="mt-5 text-sm text-muted">No additional baggage policy is available.</p>}
          <p className="mt-4 text-xs text-muted">Free baggage allowance for each cabin is listed with the cabin fare above.</p>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary"><Icon name="refund" /></span>
            <div><p className="text-xs font-bold uppercase tracking-wider text-accent">Changes and refunds</p><h2 className="text-xl font-extrabold">Cancellation policy</h2></div>
          </div>
          {cancellationTiers.length ? (
            <div className="mt-5 overflow-hidden rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-primary-soft/50 text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3 font-semibold">When you cancel</th><th className="px-4 py-3 text-right font-semibold">Refund</th></tr></thead>
                <tbody>{cancellationTiers.map((tier, index) => (
                  <tr key={tier.daysBefore} className="border-t border-border"><td className="px-4 py-3">{tierLabel(cancellationTiers, index)}</td><td className="px-4 py-3 text-right font-semibold">{tier.refundPercent}%</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : <p className="mt-5 text-sm text-muted">The airline has not configured cancellation tiers.</p>}
          {cancellationTiers.length > 0 && cancellationTiers[cancellationTiers.length - 1].daysBefore > 0 && (
            <p className="mt-3 text-xs text-muted">Cancellations below {cancellationTiers[cancellationTiers.length - 1].daysBefore} days before departure receive a 0% refund.</p>
          )}
        </Card>
      </section>
    </div>
  );
}
