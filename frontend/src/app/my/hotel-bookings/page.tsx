import Link from "next/link";
import { Badge, Card, EmptyState, ErrorState, PageHeader, Pagination, StatusBadge, Tabs } from "@/components/ui";
import type { HotelBookingPage } from "@/components/hotel-bookings/types";
import { ApiError, serverApi } from "@/lib/api/server";
import { formatDate, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "My hotel bookings" };

type SearchParams = Record<string, string | string[] | undefined>;
type BookingGroup = "upcoming" | "past" | "cancelled";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function validGroup(value: string | undefined): BookingGroup {
  return value === "past" || value === "cancelled" ? value : "upcoming";
}

export default async function MyHotelBookingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const group = validGroup(first(params.group));
  const parsedPage = Number.parseInt(first(params.page) ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  let result: HotelBookingPage;

  try {
    result = await serverApi.get<HotelBookingPage>("/hotel-bookings", { query: { group, page } });
  } catch (error) {
    const message = error instanceof ApiError ? error.messages.join(" ") : "Your hotel bookings could not be loaded.";
    return <div><PageHeader title="My hotel bookings" description="Review your stays and reservation details." eyebrow="Your trips" /><ErrorState title="Bookings unavailable" message={message} /></div>;
  }

  const tabs = [
    { label: "Upcoming", href: "/my/hotel-bookings?group=upcoming" },
    { label: "Past", href: "/my/hotel-bookings?group=past" },
    { label: "Cancelled", href: "/my/hotel-bookings?group=cancelled" },
  ];

  return (
    <div>
      <PageHeader title="My hotel bookings" description="Review your stays and reservation details." eyebrow="Your trips" />
      <Tabs tabs={tabs} active={`/my/hotel-bookings?group=${group}`} />
      {result.data.length === 0 ? (
        <EmptyState title={`No ${group} stays`} message="Your hotel reservations will appear here." icon="hotel" />
      ) : (
        <div className="space-y-4">
          {result.data.map((booking) => (
            <Link key={booking.id} href={`/my/hotel-bookings/${booking.id}`} className="block rounded-2xl focus:outline-none focus:ring-4 focus:ring-primary/20">
              <Card interactive className="p-4 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold">{booking.hotel?.name ?? "Hotel reservation"}</h2>
                      <StatusBadge status={booking.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted">{formatDate(booking.checkIn)} – {formatDate(booking.checkOut)} · {booking.nights} night{booking.nights === 1 ? "" : "s"}</p>
                    <p className="mt-2 text-sm text-muted">{booking.rooms.map((room) => room.roomName).join(", ")} · {booking.rooms.reduce((total, room) => total + room.guests, 0)} guest{booking.rooms.reduce((total, room) => total + room.guests, 0) === 1 ? "" : "s"}</p>
                    {booking.bookingReference && <p className="mt-2 font-mono text-xs text-muted">Reference {booking.bookingReference}</p>}
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <Badge tone="violet">Hotel stay</Badge>
                    <p className="text-lg font-extrabold text-primary">{formatMoney(booking.totalPrice)}</p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/my/hotel-bookings" searchParams={{ group }} />
    </div>
  );
}
