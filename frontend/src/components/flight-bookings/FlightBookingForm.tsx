"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ApiError } from "@/lib/api/client";
import { Badge, Button, Card, EmptyState, ErrorState, FormErrors, FormField, Input, LoadingState } from "@/components/ui";
import { formatDateTime, formatMoney } from "@/lib/format";
import { errorMessages } from "@/lib/api/errors";
import { HoldCountdown } from "@/components/payments/HoldCountdown";
import { PolicyAcceptance } from "@/components/payments/PolicyAcceptance";
import { StripeCheckout } from "@/components/payments/StripeCheckout";
import type { BookingPaymentStatus } from "@/components/payments/types";
import { fieldError } from "@/components/ui";

interface FlightSelection {
  flightId: string;
  cabinId: string;
}

interface Passenger {
  fullName: string;
  dateOfBirth: string;
  documentNumber: string;
  extraBags: number;
  extraBagsWeightKg: number;
}

interface FlightInfo {
  id: string;
  flightNumber: string;
  airline: { id: string; name: string; code: string };
  departureAirport: { iataCode: string; timezone: string };
  arrivalAirport: { iataCode: string; timezone: string };
  departureTimeUtc: string;
  arrivalTimeUtc: string;
  cabins: Array<{ id: string; cabinClass: string; price: number; freeBags: number; maxBagWeightKg: number }>;
}

interface AirlineInfo {
  baggagePolicy?: { maxExtraBagsPerPassenger: number; extraBagPrice: number };
  cancellationTiers?: Array<{ daysBefore: number; refundPercent: number }>;
}

interface BookingSummary {
  segments: Array<{ direction: string; flight: { flightNumber: string; departureTime: string; arrivalTime: string }; cabin: { cabinClass: string; farePerSeat: number; freeBags: number; maxBagWeightKg: number }; passengers: Array<{ type: string; fare: number }>; baggageFee: number }>;
  passengers: Array<{ fullName: string; type: string; fare: number; extraBags: number; extraBagsWeightKg: number }>;
  baggage: { totalFee: number };
  totalPrice: number;
}

interface HeldBooking {
  booking: { _id?: string; id?: string; status: string; bookingReference?: string; totalPrice: number };
  holdExpiresAt: string;
  summary: BookingSummary;
}

function selection(value: string | null): FlightSelection | null {
  if (!value) return null;
  const [flightId, cabinId] = value.split(":");
  if (!flightId || !cabinId) return null;
  return { flightId, cabinId };
}

function ageOnDate(dateOfBirth: string, departureDate: string): number | null {
  if (!dateOfBirth || !departureDate) return null;
  const birth = new Date(`${dateOfBirth}T00:00:00Z`);
  const departure = new Date(departureDate);
  if (Number.isNaN(birth.getTime()) || Number.isNaN(departure.getTime())) return null;
  let age = departure.getUTCFullYear() - birth.getUTCFullYear();
  const hadBirthday = departure.getUTCMonth() > birth.getUTCMonth() || (departure.getUTCMonth() === birth.getUTCMonth() && departure.getUTCDate() >= birth.getUTCDate());
  if (!hadBirthday) age -= 1;
  return age;
}

function passengerType(passenger: Passenger, departureDate: string): string {
  const age = ageOnDate(passenger.dateOfBirth, departureDate);
  if (age === null) return "Age calculated from date of birth";
  if (age >= 12) return "Adult · full fare and seat";
  if (age >= 2) return "Child · full fare and seat";
  return "Infant · 10% fare, no seat";
}

function makePassengers(adults: number, children: number, infants: number): Passenger[] {
  return Array.from({ length: adults + children + infants }, () => ({ fullName: "", dateOfBirth: "", documentNumber: "", extraBags: 0, extraBagsWeightKg: 0 }));
}

function passengerFieldError(error: unknown, index: number, field: keyof Passenger): string | undefined {
  const messages = errorMessages(error);
  const nestedPath = new RegExp(`passengers(?:\\.|\\[)${index}(?:\\]|\\.)\\.?${field}`, "i");
  return messages.find((message) => nestedPath.test(message)) ?? (index === 0 ? fieldError(error, field) : undefined);
}

export function FlightBookingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const outboundValue = searchParams.get("outbound");
  const returnValue = searchParams.get("return");
  const outbound = useMemo(() => selection(outboundValue), [outboundValue]);
  const returning = useMemo(() => selection(returnValue), [returnValue]);
  const adults = Math.max(0, Number(searchParams.get("adults") ?? 1) || 0);
  const children = Math.max(0, Number(searchParams.get("children") ?? 0) || 0);
  const infants = Math.max(0, Number(searchParams.get("infants") ?? 0) || 0);
  const [passengers, setPassengers] = useState(() => makePassengers(adults, children, infants));
  const [flights, setFlights] = useState<FlightInfo[]>([]);
  const [airline, setAirline] = useState<AirlineInfo | null>(null);
  const [loading, setLoading] = useState(Boolean(outbound));
  const [error, setError] = useState<unknown>(null);
  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const [held, setHeld] = useState<HeldBooking | null>(null);
  const [success, setSuccess] = useState<BookingPaymentStatus | null>(null);
  const [policiesAccepted, setPoliciesAccepted] = useState(false);
  const [holdExpired, setHoldExpired] = useState(false);

  useEffect(() => {
    if (!outbound) {
      return;
    }
    let active = true;
    async function loadSelections() {
      try {
        const selections = [outbound, ...(returning ? [returning] : [])];
        const loaded = await Promise.all(selections.map((item) => api.get<FlightInfo>(`/flights/${item.flightId}`)));
        if (!active) return;
        setFlights(loaded);
        const airlineData = await api.get<AirlineInfo>(`/airlines/${loaded[0].airline.id}`);
        if (active) setAirline(airlineData);
      } catch (reason) {
        if (active) setError(reason);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadSelections();
    return () => { active = false; };
  }, [outbound, returning]);

  if (loading) return <LoadingState label="Loading your selected flights…" />;
  if (!outbound) return <EmptyState title="Choose a flight first" message="Select an outbound flight and cabin to start a booking." icon="plane" />;
  if (error && !flights.length) return <ErrorState title="Selected flights could not be loaded" message={error instanceof ApiError ? error.messages.join(" ") : "Please check the flight selection and try again."} action={<Button onClick={() => window.location.reload()}>Try again</Button>} />;
  if (!flights.length) return <ErrorState title="Flight selection is unavailable" />;

  const departureDate = flights[0].departureTimeUtc;
  const maxBags = airline?.baggagePolicy?.maxExtraBagsPerPassenger ?? 0;
  const maxBagWeightKg = Math.min(...flights.map((flight) => flight.cabins.find((cabin) => cabin.id === (flight.id === outbound.flightId ? outbound.cabinId : returning?.cabinId))?.maxBagWeightKg ?? 0));
  const passengerData = passengers;
  const payload = { outbound, ...(returning ? { return: returning } : {}), passengers: passengerData };
  const infantCount = passengerData.filter((passenger) => {
    const age = ageOnDate(passenger.dateOfBirth, departureDate);
    return age !== null && age < 2;
  }).length;
  const adultCount = passengerData.filter((passenger) => {
    const age = ageOnDate(passenger.dateOfBirth, departureDate);
    return age !== null && age >= 12;
  }).length;
  const passengerError = adultCount < 1 ? "At least one adult passenger is required." : infantCount > adultCount ? "There cannot be more infants than adults." : undefined;
  const passengerFieldIssues = passengerData.map((passenger) => {
    const age = ageOnDate(passenger.dateOfBirth, departureDate);
    return {
      dateOfBirth: age !== null && age < 0 ? "Date of birth must be on or before the outbound departure." : undefined,
      extraBags: passenger.extraBags > maxBags ? `No more than ${maxBags} extra bags are allowed per passenger.` : undefined,
      extraBagsWeightKg: passenger.extraBags > 0 && passenger.extraBagsWeightKg > maxBagWeightKg
        ? `Each bag must weigh no more than ${maxBagWeightKg} kg.`
        : passenger.extraBags === 0 && passenger.extraBagsWeightKg > 0
          ? "Enter a bag weight only when extra bags are selected."
          : undefined,
    };
  });
  const fieldIssue = passengerFieldIssues.find((issues) => issues.dateOfBirth || issues.extraBags || issues.extraBagsWeightKg);
  const hasPassengerFieldIssues = Boolean(fieldIssue);

  async function previewBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (passengerError || hasPassengerFieldIssues) {
      setError(new Error(passengerError ?? "Correct the passenger details marked below."));
      return;
    }
    setLoading(true);
    try {
      const result = await api.post<BookingSummary>("/flight-bookings", payload);
      setSummary(result);
    } catch (reason) {
      setError(reason);
    } finally {
      setLoading(false);
    }
  }

  async function placeHold() {
    setLoading(true);
    setError(null);
    try {
      const result = await api.post<HeldBooking>("/flight-bookings/hold", payload);
      setHeld(result);
    } catch (reason) {
      setError(reason);
    } finally {
      setLoading(false);
    }
  }

  function updatePassenger(index: number, field: keyof Passenger, value: string | number) {
    setPassengers((current) => current.map((passenger, passengerIndex) => passengerIndex === index ? { ...passenger, [field]: value } : passenger));
  }

  function finish(booking: BookingPaymentStatus) {
    const reference = booking.bookingReference ?? booking.reference ?? "";
    router.push(`/book/flight/success?reference=${encodeURIComponent(reference)}`);
    setSuccess(booking);
  }

  if (success) return <p className="sr-only">Booking confirmed.</p>;

  if (held) {
    const bookingId = held.booking._id ?? held.booking.id;
    if (!bookingId) return <ErrorState title="Booking reference is missing" message="Please open My flight bookings to check its status." />;
    return (
      <div className="space-y-6">
        <HoldCountdown expiresAt={held.holdExpiresAt} onExpired={() => setHoldExpired(true)} />
        <Card className="space-y-3">
          <h2 className="text-xl font-bold">Booking summary</h2>
          <p className="text-sm text-muted">{held.summary.passengers.length} passengers · {held.summary.segments.length} flight segment{held.summary.segments.length === 1 ? "" : "s"}</p>
          <p className="text-2xl font-extrabold">{formatMoney(held.booking.totalPrice)}</p>
          <p className="text-sm text-muted">Extra baggage: {formatMoney(held.summary.baggage.totalFee)}</p>
        </Card>
        <PolicyAcceptance bookingType="flight" bookingId={bookingId} onAccepted={() => setPoliciesAccepted(true)} />
        {policiesAccepted && !holdExpired && <StripeCheckout bookingType="flight" bookingId={bookingId} amount={held.booking.totalPrice} onPaid={finish} />}
        {holdExpired && <ErrorState title="Your booking hold has expired" message="Start the booking again to check seat availability." />}
        <FormErrors error={error} />
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <form noValidate onSubmit={previewBooking} className="space-y-5">
        <FormErrors error={error} />
        <FormErrors error={passengerError ? new Error(passengerError) : null} />
        <Card className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-accent">Passenger details</p>
            <h2 className="mt-1 text-xl font-bold">Who is travelling?</h2>
            <p className="mt-1 text-sm text-muted">Age bands are calculated on the outbound departure date, {formatDateTime(departureDate, flights[0].departureAirport.timezone)}.</p>
          </div>
          {passengers.map((passenger, index) => (
            <section key={index} className="space-y-4 border-t border-border pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">Passenger {index + 1}</h3>
                <Badge tone="blue">{passengerType(passenger, departureDate)}</Badge>
              </div>
              <FormField label="Full name" htmlFor={`passenger-${index}-name`} required error={passengerFieldError(error, index, "fullName")}>
                <Input id={`passenger-${index}-name`} autoComplete="name" maxLength={120} value={passenger.fullName} onChange={(event) => updatePassenger(index, "fullName", event.target.value)} />
              </FormField>
              <FormField label="Date of birth" htmlFor={`passenger-${index}-dob`} required hint="Used to determine the fare and age band." error={passengerFieldIssues[index].dateOfBirth ?? passengerFieldError(error, index, "dateOfBirth")}>
                <Input id={`passenger-${index}-dob`} type="date" max={departureDate.slice(0, 10)} value={passenger.dateOfBirth} onChange={(event) => updatePassenger(index, "dateOfBirth", event.target.value)} />
              </FormField>
              <FormField label="Passport or ID number" htmlFor={`passenger-${index}-document`} required error={passengerFieldError(error, index, "documentNumber")}>
                <Input id={`passenger-${index}-document`} maxLength={80} autoComplete="off" value={passenger.documentNumber} onChange={(event) => updatePassenger(index, "documentNumber", event.target.value)} />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Extra bags" htmlFor={`passenger-${index}-bags`} hint={`Maximum ${maxBags} per passenger`} error={passengerFieldIssues[index].extraBags ?? passengerFieldError(error, index, "extraBags")}>
                  <Input id={`passenger-${index}-bags`} type="number" min={0} max={maxBags} step={1} value={passenger.extraBags} onChange={(event) => updatePassenger(index, "extraBags", Number(event.target.value))} />
                </FormField>
                <FormField label="Weight per extra bag (kg)" htmlFor={`passenger-${index}-weight`} hint="Must be within the selected cabin limit." error={passengerFieldIssues[index].extraBagsWeightKg ?? passengerFieldError(error, index, "extraBagsWeightKg")}>
                  <Input id={`passenger-${index}-weight`} type="number" min={0} max={maxBagWeightKg} step="0.1" value={passenger.extraBagsWeightKg} onChange={(event) => updatePassenger(index, "extraBagsWeightKg", Number(event.target.value))} />
                </FormField>
              </div>
            </section>
          ))}
          <Button type="submit" variant="accent" loading={loading}>Review booking</Button>
        </Card>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Selected flights</h2>
          {flights.map((flight, index) => {
            const cabinId = index === 0 ? outbound.cabinId : returning?.cabinId;
            const cabin = flight.cabins.find((item) => item.id === cabinId);
            return (
              <div key={flight.id} className="border-t border-border pt-3 text-sm">
                <p className="font-semibold">{flight.airline.name} · {flight.flightNumber}</p>
                <p className="mt-1 text-muted">{flight.departureAirport.iataCode} to {flight.arrivalAirport.iataCode}</p>
                <p className="text-muted">{formatDateTime(flight.departureTimeUtc, flight.departureAirport.timezone)}</p>
                <p className="text-muted">{cabin?.cabinClass.replace(/_/g, " ")} · {cabin?.freeBags ?? 0} included bags</p>
                {cabin && <p className="mt-1 font-semibold">{formatMoney(cabin.price)} per seat</p>}
              </div>
            );
          })}
          {summary && (
            <div className="space-y-2 border-t border-border pt-4">
              <p className="flex justify-between gap-3 text-sm"><span>Passengers</span><span>{summary.passengers.length}</span></p>
              <div className="space-y-2 border-t border-border py-3">
                {summary.passengers.map((passenger, index) => (
                  <p key={`${passenger.fullName}-${index}`} className="flex flex-wrap justify-between gap-2 text-sm">
                    <span>{passenger.fullName} · {passenger.type}{passenger.extraBags ? ` · ${passenger.extraBags} extra bag${passenger.extraBags === 1 ? "" : "s"}` : ""}</span>
                    <span>{formatMoney(passenger.fare)}</span>
                  </p>
                ))}
              </div>
              <p className="flex justify-between gap-3 text-sm"><span>Extra baggage</span><span>{formatMoney(summary.baggage.totalFee)}</span></p>
              <p className="flex justify-between gap-3 text-lg font-extrabold"><span>Total</span><span>{formatMoney(summary.totalPrice)}</span></p>
              <Button onClick={() => void placeHold()} variant="accent" loading={loading} className="w-full">Hold seats and continue</Button>
            </div>
          )}
        </Card>
      </aside>
    </div>
  );
}
