import Link from "next/link";
import { notFound } from "next/navigation";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  StatusBadge,
  Table,
} from "@/components/ui";
import {
  ModeratorFlightBookingsExport,
  ModeratorFlightBookingsFilters,
} from "@/components/flight-bookings/ModeratorFlightBookingsTools";
import type {
  FlightPageDetails,
  ModeratorFlightBookingsPage,
} from "@/components/flight-bookings/types";
import { ApiError, serverApi } from "@/lib/api/server";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Flight bookings" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function validPage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

function validStatus(value: string | undefined): string | undefined {
  return value === "confirmed" || value === "cancelled" ? value : undefined;
}

export default async function ModeratorFlightBookingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  const status = validStatus(first(query.status));
  const passengerQuery = first(query.q)?.trim() ?? "";
  const page = validPage(first(query.page));
  let flight: FlightPageDetails;
  let bookings: ModeratorFlightBookingsPage;

  try {
    flight = await serverApi.get<FlightPageDetails>(`/flights/${id}`, { auth: false });
    bookings = await serverApi.get<ModeratorFlightBookingsPage>(
      `/flights/${id}/bookings`,
      { query: { page, status, q: passengerQuery || undefined } },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    const message = error instanceof ApiError
      ? error.messages.join(" ")
      : "Bookings for this flight could not be loaded.";
    return (
      <div>
        <PageHeader title="Flight bookings" description="This flight or its bookings could not be loaded." />
        <ErrorState title="Bookings unavailable" message={message} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`${flight.flightNumber} bookings`}
        description={`${flight.departureAirport.iataCode} to ${flight.arrivalAirport.iataCode} · Departs ${formatDateTime(flight.departureTimeUtc, flight.departureAirport.timezone)}`}
        eyebrow="Airline operations"
        actions={<ModeratorFlightBookingsExport flightId={id} status={status} query={passengerQuery} />}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {bookings.seatsRemainingPerCabin.map((cabin) => (
          <div key={cabin.cabinId} className="rounded-2xl border border-border bg-surface p-4">
            <p className="font-semibold capitalize">{cabin.cabinClass.replace(/_/g, " ")}</p>
            <p className="mt-1 text-sm text-muted">{cabin.seatsRemaining} seat{cabin.seatsRemaining === 1 ? "" : "s"} remaining</p>
          </div>
        ))}
      </div>
      <ModeratorFlightBookingsFilters status={status ?? ""} query={passengerQuery} />
      {bookings.data.length === 0 ? (
        <EmptyState
          title="No bookings found"
          message="Try changing the filters, or check again after passengers book this flight."
          icon="users"
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Booking reference</th>
              <th>Passengers</th>
              <th>Cabin</th>
              <th>Seats</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.data.map((booking, index) => (
              <tr key={`${booking.bookingReference ?? "booking"}-${index}`}>
                <td className="font-mono">{booking.bookingReference ?? "—"}</td>
                <td>{booking.passengerNames.join(", ") || "—"}</td>
                <td className="capitalize">{booking.cabin?.replace(/_/g, " ") ?? "—"}</td>
                <td>{booking.seats}</td>
                <td><StatusBadge status={booking.status} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination
        page={bookings.page}
        totalPages={bookings.totalPages}
        basePath={`/moderator/airline/flights/${id}/bookings`}
        searchParams={{ status, q: passengerQuery || undefined }}
      />
      <Link href={`/moderator/airline/flights/${id}`} className="mt-6 inline-flex text-sm font-semibold text-primary">
        Back to flight
      </Link>
    </div>
  );
}
