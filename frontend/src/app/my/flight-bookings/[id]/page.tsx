import { notFound } from "next/navigation";
import {
  Badge,
  Card,
  ErrorState,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { FlightBookingActions } from "@/components/flight-bookings/FlightBookingActions";
import type {
  FlightBookingDetail,
  FlightPageDetails,
} from "@/components/flight-bookings/types";
import { ApiError, serverApi } from "@/lib/api/server";
import { formatDate, formatDateTime, formatMoney, PLATFORM_CURRENCY } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Flight booking details" };

function isValidDate(value: string | null | undefined): value is string {
  if (typeof value !== "string" || value.trim() === "") {
    return false;
  }
  return Number.isFinite(Date.parse(value));
}

export default async function FlightBookingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  let booking: FlightBookingDetail;
  try {
    booking = await serverApi.get<FlightBookingDetail>(`/flight-bookings/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    const message = error instanceof ApiError
      ? error.messages.join(" ")
      : "The flight booking could not be loaded.";
    return (
      <div>
        <PageHeader
          title="Flight booking"
          backHref="/my/flight-bookings"
          backLabel="My flight bookings"
        />
        <ErrorState title="Booking unavailable" message={message} />
      </div>
    );
  }

  const flightDetails = await Promise.all(
    booking.flights.map(async (flight) => {
      try {
        return await serverApi.get<FlightPageDetails>(`/flights/${flight.flightId}`);
      } catch {
        return null;
      }
    }),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Flight booking"
        description="Passenger, flight, payment and refund details."
        eyebrow="Your trips"
        backHref="/my/flight-bookings"
        backLabel="My flight bookings"
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(17rem,0.8fr)]">
        <div className="space-y-5">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted">
                  Booking reference
                </p>
                <p className="mt-1 font-mono text-lg font-bold">
                  {booking.bookingReference ?? "Pending confirmation"}
                </p>
              </div>
              <StatusBadge status={booking.status} />
            </div>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
              <Badge tone="blue">
                {booking.seatsHeld} seat{booking.seatsHeld === 1 ? "" : "s"}
              </Badge>
              {isValidDate(booking.createdAt) && (
                <Badge tone="gray">
                  Created {formatDateTime(booking.createdAt)}
                </Badge>
              )}
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-bold">Flight segments</h2>
            <div className="mt-3 divide-y divide-border">
              {booking.flights.map((flight, index) => {
                const details = flightDetails[index];
                const departureCode = details?.departureAirport.iataCode
                  ?? flight.departureAirportId;
                const arrivalCode = details?.arrivalAirport.iataCode
                  ?? flight.arrivalAirportId;
                return (
                  <div key={`${flight.flightId}-${index}`} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold">
                        {flight.flightNumber}: {departureCode} → {arrivalCode}
                      </h3>
                      <Badge tone="violet">
                        {flight.cabinClass.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted">
                          Departure
                        </p>
                        <p className="mt-1 font-semibold">
                          {isValidDate(flight.departureTime)
                            ? formatDateTime(
                                flight.departureTime,
                                details?.departureAirport.timezone ?? "UTC",
                              )
                            : "Departure time unavailable"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-muted">
                          Arrival
                        </p>
                        <p className="mt-1 font-semibold">
                          {isValidDate(flight.arrivalTime)
                            ? formatDateTime(
                                flight.arrivalTime,
                                details?.arrivalAirport.timezone ?? "UTC",
                              )
                            : "Arrival time unavailable"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-bold">Passengers</h2>
            <div className="mt-3 space-y-3">
              {booking.passengers.map((passenger, index) => (
                <div
                  key={`${passenger.fullName}-${index}`}
                  className="rounded-xl bg-background p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{passenger.fullName}</h3>
                    <Badge tone="blue">{passenger.type}</Badge>
                  </div>
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-muted">Date of birth</dt>
                      <dd className="font-medium">
                        {isValidDate(passenger.dateOfBirth)
                          ? formatDate(passenger.dateOfBirth)
                          : "Not provided"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Passport or ID</dt>
                      <dd className="break-all font-medium">{passenger.documentNumber}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Extra bags</dt>
                      <dd className="font-medium">
                        {passenger.extraBags > 0
                          ? `${passenger.extraBags} extra bag${passenger.extraBags === 1 ? "" : "s"} · ${passenger.extraBagsWeightKg} kg each`
                          : "None"}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <h2 className="text-lg font-bold">Fare summary</h2>
            <div className="mt-4 space-y-3">
              {booking.segments.map((segment, index) => (
                <div key={`${segment.flightId}-${index}`} className="flex justify-between gap-3 text-sm">
                  <span className="text-muted">
                    {booking.flights[index]?.flightNumber ? `${booking.flights[index].flightNumber} · ` : ""}
                    <span className="capitalize">{segment.cabinClass.replace(/_/g, " ")}</span> fare
                  </span>
                  <span>{formatMoney(segment.fare)}</span>
                </div>
              ))}
              <div className="flex justify-between gap-3 border-t border-border pt-3 text-sm">
                <span className="text-muted">Baggage fees</span>
                <span>{formatMoney(booking.baggageFee)}</span>
              </div>
              <div className="flex justify-between gap-3 text-lg font-extrabold">
                <span>Total</span>
                <span>{formatMoney(booking.totalPrice)}</span>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-bold">Payment</h2>
            {booking.payment ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted">Status</span>
                  <StatusBadge status={booking.payment.status} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted">Amount</span>
                  <span className="font-semibold">
                    {formatMoney(booking.payment.amount, booking.payment.currency)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">No payment has been recorded.</p>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-bold">Refund</h2>
            {booking.refund ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted">Status</span>
                  <StatusBadge status={booking.refund.status} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted">Amount</span>
                  <span className="font-semibold">
                    {formatMoney(booking.refund.amount, booking.payment?.currency ?? PLATFORM_CURRENCY)}
                  </span>
                </div>
                <Badge tone="blue">{booking.refund.refundPercent}% refund</Badge>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">No refund has been issued.</p>
            )}
          </Card>

          {booking.status === "confirmed" && (
            <Card>
              <FlightBookingActions
                bookingId={booking._id}
                bookingReference={booking.bookingReference}
                status={booking.status}
              />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
