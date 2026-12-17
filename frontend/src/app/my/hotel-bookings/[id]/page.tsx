import { notFound } from "next/navigation";
import { Badge, Card, ErrorState, PageHeader, StatusBadge } from "@/components/ui";
import { BookingActions } from "@/components/hotel-bookings/BookingActions";
import type { HotelBookingDetail } from "@/components/hotel-bookings/types";
import { ApiError, serverApi } from "@/lib/api/server";
import { formatDate, formatDateTime, formatMoney, PLATFORM_CURRENCY } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Hotel booking details" };

export default async function HotelBookingDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  let booking: HotelBookingDetail;
  try {
    booking = await serverApi.get<HotelBookingDetail>(`/hotel-bookings/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    const message = error instanceof ApiError ? error.messages.join(" ") : "The booking details could not be loaded.";
    return <div><PageHeader title="Booking details" backHref="/my/hotel-bookings" backLabel="My hotel bookings" /><ErrorState title="Booking unavailable" message={message} /></div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={booking.hotel?.name ?? "Hotel booking"}
        description={booking.hotel?.address ?? "Reservation details and payment status."}
        eyebrow="Hotel reservation"
        backHref="/my/hotel-bookings"
        backLabel="My hotel bookings"
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(17rem,0.8fr)]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Booking reference</p>
              <p className="mt-1 font-mono text-lg font-bold">{booking.bookingReference ?? "Pending confirmation"}</p>
            </div>
            <StatusBadge status={booking.status} />
          </div>
          <div className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted">Check-in</p><p className="mt-1 font-semibold">{formatDate(booking.checkIn)}</p></div>
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted">Check-out</p><p className="mt-1 font-semibold">{formatDate(booking.checkOut)}</p></div>
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted">Length of stay</p><p className="mt-1 font-semibold">{booking.nights} night{booking.nights === 1 ? "" : "s"}</p></div>
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted">Reserved on</p><p className="mt-1 font-semibold">{formatDateTime(booking.createdAt)}</p></div>
          </div>
          <h2 className="mt-7 border-t border-border pt-5 text-lg font-bold">Rooms</h2>
          <ul className="mt-3 divide-y divide-border">
            {booking.rooms.map((room) => (
              <li key={room.roomId} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="font-semibold">{room.roomName}</p><p className="text-sm text-muted">{room.adults} adult{room.adults === 1 ? "" : "s"}{room.children.length > 0 ? ` · ${room.children.length} child${room.children.length === 1 ? "" : "ren"}` : ""}</p></div>
                <p className="text-sm font-semibold">{formatMoney(room.pricePerNight)} per night</p>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-border pt-4 text-lg font-extrabold"><span>Total</span><span>{formatMoney(booking.totalPrice)}</span></div>
        </Card>

        <div className="space-y-5">
          <Card>
            <h2 className="text-lg font-bold">Payment</h2>
            {booking.payment ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">Status</span><StatusBadge status={booking.payment.status} /></div>
                <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">Amount</span><span className="font-semibold">{formatMoney(booking.payment.amount, booking.payment.currency)}</span></div>
                <p className="text-xs text-muted">Updated {formatDateTime(booking.payment.createdAt)}</p>
              </div>
            ) : <p className="mt-3 text-sm text-muted">No payment has been recorded.</p>}
          </Card>

          <Card>
            <h2 className="text-lg font-bold">Refund</h2>
            {booking.refund ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">Status</span><StatusBadge status={booking.refund.status} /></div>
                <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">Amount</span><span className="font-semibold">{formatMoney(booking.refund.amount, booking.payment?.currency ?? PLATFORM_CURRENCY)}</span></div>
                <Badge tone="blue">{booking.refund.refundPercent}% refund</Badge>
                <p className="text-xs text-muted">Created {formatDateTime(booking.refund.createdAt)}</p>
              </div>
            ) : <p className="mt-3 text-sm text-muted">No refund has been issued.</p>}
          </Card>
        </div>
      </div>

      {(booking.status === "confirmed" || booking.status === "completed") && <Card><BookingActions booking={booking} /></Card>}
    </div>
  );
}
