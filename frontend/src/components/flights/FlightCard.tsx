import { Badge, ButtonLink, Card, Icon } from "@/components/ui";
import { formatDateTime, formatDuration, formatMoney } from "@/lib/format";
import type { FlightSummary } from "./types";

function cityName(city: FlightSummary["departureAirport"]["cityId"], fallback: string): string {
  if (typeof city === "object") return city.name ?? city.cityId ?? fallback;
  return city || fallback;
}

function cabinName(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function FlightCard({
  flight,
  searchParams,
}: {
  flight: FlightSummary;
  searchParams?: Record<string, string | undefined>;
}) {
  const cheapest = [...flight.cabins].sort((a, b) => a.price - b.price)[0];
  const departureCity = cityName(flight.departureAirport.cityId, flight.departureAirport.iataCode);
  const arrivalCity = cityName(flight.arrivalAirport.cityId, flight.arrivalAirport.iataCode);
  const departureDateTime = formatDateTime(flight.departureTimeUtc, flight.departureAirport.timezone).split(", ");
  const arrivalDateTime = formatDateTime(flight.arrivalTimeUtc, flight.arrivalAirport.timezone).split(", ");
  const passengerQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams ?? {})) {
    if (value !== undefined) passengerQuery.set(key, value);
  }
  const detailHref = `/flights/${flight.id}${passengerQuery.size ? `?${passengerQuery}` : ""}`;

  return (
    <Card className="p-4 sm:p-6">
      <article className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{flight.flightNumber}</Badge>
            {flight.airline && <span className="text-sm font-semibold">{flight.airline.name}</span>}
            {flight.airline && <span className="text-xs text-muted">{flight.airline.code}</span>}
          </div>

          <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="min-w-0">
              <p className="text-2xl font-extrabold">{departureDateTime.slice(-1)[0]}</p>
              <p className="truncate text-sm font-semibold">{departureCity}</p>
              <p className="text-xs text-muted">{flight.departureAirport.iataCode} · {flight.departureAirport.name}</p>
              <p className="mt-1 text-xs text-muted">{departureDateTime.slice(0, -1).join(", ")}</p>
            </div>
            <div className="flex flex-col items-center gap-1 text-muted" aria-label={`${formatDuration(flight.durationMinutes)} flight duration`}>
              <span className="text-xs font-medium">{formatDuration(flight.durationMinutes)}</span>
              <span className="flex w-16 items-center gap-1 text-primary"><span className="h-px flex-1 bg-primary/40" /><Icon name="plane" className="h-4 w-4" /><span className="h-px flex-1 bg-primary/40" /></span>
              <span className="text-xs">Direct</span>
            </div>
            <div className="min-w-0 text-right">
              <p className="text-2xl font-extrabold">{arrivalDateTime.slice(-1)[0]}</p>
              <p className="truncate text-sm font-semibold">{arrivalCity}</p>
              <p className="text-xs text-muted">{flight.arrivalAirport.iataCode} · {flight.arrivalAirport.name}</p>
              <p className="mt-1 text-xs text-muted">{arrivalDateTime.slice(0, -1).join(", ")}</p>
            </div>
          </div>

          {cheapest && (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-sm text-muted">
              <span>{cabinName(cheapest.cabinClass)}</span>
              <span className="inline-flex items-center gap-1"><Icon name="ticket" className="h-4 w-4" />{cheapest.seatsRemaining} seat{cheapest.seatsRemaining === 1 ? "" : "s"} left</span>
              <span>{cheapest.freeBags} free bag{cheapest.freeBags === 1 ? "" : "s"}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border pt-4 sm:min-w-44 sm:flex-col sm:items-end sm:justify-center sm:border-0 sm:border-l sm:pt-0 sm:pl-6">
          <div className="sm:text-right">
            <p className="text-xs text-muted">From</p>
            <p className="text-2xl font-extrabold text-primary">{cheapest ? formatMoney(cheapest.price) : "Price unavailable"}</p>
            {cheapest && <p className="text-xs text-muted">per passenger</p>}
          </div>
          <ButtonLink href={detailHref} variant="primary" size="sm" aria-label={`View flight ${flight.flightNumber}`}>
            View flight
          </ButtonLink>
        </div>
      </article>
    </Card>
  );
}
