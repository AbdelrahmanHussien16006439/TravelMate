import type { Metadata } from "next";
import { HotelBookingForm } from "@/components/hotel-bookings/HotelBookingForm";
import type { AvailableHotelRoom } from "@/components/hotel-bookings/booking-types";
import { ButtonLink, ErrorState, PageHeader } from "@/components/ui";
import { errorMessages } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/server";
import { formatDate } from "@/lib/format";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: { absolute: "Book a hotel" } };

interface HotelSummary {
  _id: string;
  name: string;
  address: string;
}

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function values(value: string | string[] | undefined): string[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

function selectedRoomIds(params: SearchParams): string[] {
  const ids = [
    ...values(params.roomId),
    ...values(params.roomIds),
    ...values(params.selectedRoomIds),
    ...values(params["roomIds[]"]),
    ...values(params.rooms),
  ];
  const validIds = ids.flatMap((value) => value.split(",")).filter((value) => /^[a-f\d]{24}$/i.test(value));
  return [...new Set(validIds)];
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export default async function BookHotelPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole("user");
  const params = await searchParams;
  const hotelId = first(params.hotelId) ?? "";
  const checkIn = first(params.checkIn) ?? "";
  const checkOut = first(params.checkOut) ?? "";

  if (!/^[a-f\d]{24}$/i.test(hotelId)) {
    return (
      <div>
        <PageHeader title="Book a hotel" backHref="/hotels" backLabel="Hotel search" />
        <ErrorState title="Hotel not selected" message="Choose a hotel before continuing." action={<ButtonLink href="/hotels" variant="secondary">Find a hotel</ButtonLink>} />
      </div>
    );
  }

  if (!isCalendarDate(checkIn) || !isCalendarDate(checkOut) || checkOut <= checkIn) {
    const detailsHref = `/hotels/${hotelId}`;
    return (
      <div>
        <PageHeader title="Book a hotel" backHref={detailsHref} backLabel="Hotel details" />
        <ErrorState title="Stay dates are missing or invalid" message="Return to the hotel page and choose valid check-in and check-out dates." action={<ButtonLink href={detailsHref} variant="secondary">Choose dates</ButtonLink>} />
      </div>
    );
  }

  const nights = Math.round((Date.parse(`${checkOut}T00:00:00.000Z`) - Date.parse(`${checkIn}T00:00:00.000Z`)) / 86_400_000);
  let hotel: HotelSummary;
  let availableRooms: AvailableHotelRoom[];

  try {
    [hotel, availableRooms] = await Promise.all([
      serverApi.get<HotelSummary>(`/hotels/${hotelId}`, { auth: false }),
      serverApi.get<AvailableHotelRoom[]>(`/hotels/${hotelId}/rooms/available`, { query: { checkIn, checkOut }, auth: false }),
    ]);
  } catch (error) {
    const message = errorMessages(error).join(" ");
    return (
      <div>
        <PageHeader title="Book a hotel" backHref={`/hotels/${hotelId}?checkIn=${checkIn}&checkOut=${checkOut}`} backLabel="Hotel details" />
        <ErrorState title="Hotel booking details unavailable" message={message} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Book a hotel"
        description={hotel.name}
        eyebrow="Your stay"
        backHref={`/hotels/${hotelId}?checkIn=${checkIn}&checkOut=${checkOut}`}
        backLabel="Hotel details"
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted">Hotel</p><p className="mt-1 font-semibold">{hotel.name}</p><p className="mt-1 text-sm text-muted">{hotel.address}</p></div>
        <div className="rounded-2xl border border-border bg-surface p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted">Check-in</p><p className="mt-1 font-semibold">{formatDate(checkIn)}</p></div>
        <div className="rounded-2xl border border-border bg-surface p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted">Check-out</p><p className="mt-1 font-semibold">{formatDate(checkOut)}</p><p className="mt-1 text-sm text-muted">{nights} night{nights === 1 ? "" : "s"}</p></div>
      </div>
      <HotelBookingForm
        hotelId={hotelId}
        checkIn={checkIn}
        checkOut={checkOut}
        nights={nights}
        availableRooms={availableRooms}
        selectedRoomIds={selectedRoomIds(params)}
      />
    </div>
  );
}
