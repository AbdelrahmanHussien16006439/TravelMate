import Link from "next/link";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  StatusBadge,
  Tabs,
} from "@/components/ui";
import type {
  FlightBookingPage,
  FlightPageDetails,
} from "@/components/flight-bookings/types";
import { ApiError, serverApi } from "@/lib/api/server";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "My flight bookings" };

type SearchParams = Record<string, string | string[] | undefined>;
type BookingGroup = "upcoming" | "past" | "cancelled";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function validGroup(value: string | undefined): BookingGroup {
  if (value === "past" || value === "cancelled") return value;
  return "upcoming";
}

function validPage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

async function getFlightDetails(flightId: string): Promise<FlightPageDetails | null> {
  try {
    return await serverApi.get<FlightPageDetails>(`/flights/${flightId}`);
  } catch {
    return null;
  }
}

export default async function MyFlightBookingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const group = validGroup(first(params.group));
  const page = validPage(first(params.page));
  let result: FlightBookingPage;

  try {
    result = await serverApi.get<FlightBookingPage>("/flight-bookings", {
      query: { group, page },
    });
  } catch (error) {
    const message = error instanceof ApiError
      ? error.messages.join(" ")
      : "Your flight bookings could not be loaded.";
    return (
      <div>
        <PageHeader
          title="My flight bookings"
          description="Review your flights and booking details."
          eyebrow="Your trips"
        />
        <ErrorState title="Bookings unavailable" message={message} />
      </div>
    );
  }

  const uniqueFlightIds = Array.from(new Set(
    result.data.flatMap((booking) => booking.flights.map((flight) => flight.flightId)),
  ));
  const detailEntries = await Promise.all(
    uniqueFlightIds.map(async (flightId) => [flightId, await getFlightDetails(flightId)] as const),
  );
  const flightDetails = new Map(detailEntries);
  const tabs = [
    { label: "Upcoming", href: "/my/flight-bookings?group=upcoming" },
    { label: "Past", href: "/my/flight-bookings?group=past" },
    { label: "Cancelled", href: "/my/flight-bookings?group=cancelled" },
  ];

  return (
    <div>
      <PageHeader
        title="My flight bookings"
        description="Review your flights, passengers and booking status."
        eyebrow="Your trips"
      />
      <Tabs tabs={tabs} active={`/my/flight-bookings?group=${group}`} />
      {result.data.length === 0 ? (
        <EmptyState
          title={`No ${group} flights`}
          message="Your flight bookings will appear here."
          icon="plane"
        />
      ) : (
        <div className="space-y-4">
          {result.data.map((booking) => {
            const passengerCount = booking.passengers.length;
            return (
              <Link
                key={booking.id}
                href={`/my/flight-bookings/${booking.id}`}
                className="block rounded-2xl focus:outline-none focus:ring-4 focus:ring-primary/20"
              >
                <Card interactive className="p-4 sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold">
                          {booking.flights.map((flight) => flight.flightNumber).join(" · ") || "Flight booking"}
                        </h2>
                        <StatusBadge status={booking.status} />
                      </div>
                      {booking.flights.map((flight, index) => {
                        const details = flightDetails.get(flight.flightId);
                        const departure = details?.departureAirport;
                        const arrival = details?.arrivalAirport;
                        return (
                          <div key={`${flight.flightId}-${index}`} className="text-sm">
                            <p className="font-semibold">
                              {departure?.iataCode ?? flight.departureAirportId}
                              {" → "}
                              {arrival?.iataCode ?? flight.arrivalAirportId}
                              {" · "}
                              {flight.cabinClass.replace(/_/g, " ")}
                            </p>
                            <p className="mt-1 text-muted">
                              {formatDateTime(
                                flight.departureTime,
                                departure?.timezone ?? "UTC",
                              )}
                            </p>
                          </div>
                        );
                      })}
                      <p className="text-sm text-muted">
                        {passengerCount} passenger{passengerCount === 1 ? "" : "s"}
                        {booking.passengers.length > 0 && ` · ${booking.passengers.map((passenger) => passenger.fullName).join(", ")}`}
                      </p>
                      {booking.bookingReference && (
                        <p className="font-mono text-xs text-muted">
                          Reference {booking.bookingReference}
                        </p>
                      )}
                    </div>
                    <Badge tone="violet">Flight booking</Badge>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        basePath="/my/flight-bookings"
        searchParams={{ group }}
      />
    </div>
  );
}
