import { Badge, Button, ButtonLink, Card, EmptyState, ErrorState, Input, PageHeader, Pagination, Select, StatusBadge, Table } from "@/components/ui";
import type { ModeratorReservation } from "@/components/hotel-bookings/types";
import { getModeratorHotel } from "@/components/hotels/moderator-data";
import { errorMessages } from "@/lib/api/errors";
import { formatDate, formatMoney } from "@/lib/format";
import { serverApi } from "@/lib/api/server";
import type { Paginated } from "@/types/api";

export const dynamic = "force-dynamic";

export const metadata = { title: "Hotel reservations" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ModeratorHotelReservationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const status = first(params.status) ?? "";
  const from = first(params.from) ?? "";
  const to = first(params.to) ?? "";
  const parsedPage = Number.parseInt(first(params.page) ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  let linked: Awaited<ReturnType<typeof getModeratorHotel>>;

  try {
    linked = await getModeratorHotel();
  } catch (error) {
    return <div><PageHeader title="Reservations" backHref="/moderator/hotel" backLabel="Hotel overview" /><ErrorState title="Hotel account could not be loaded" message={errorMessages(error).join(" ")} /></div>;
  }

  if (!linked) {
    return <div><PageHeader title="Reservations" backHref="/moderator/hotel" backLabel="Hotel overview" /><ErrorState title="Hotel account not linked" message="Your moderator account is not connected to a hotel." /></div>;
  }

  let result: Paginated<ModeratorReservation>;
  try {
    result = await serverApi.get<Paginated<ModeratorReservation>>(`/hotels/${linked.hotelId}/reservations`, { query: { status: status || undefined, from: from || undefined, to: to || undefined, page } });
  } catch (error) {
    return <div><PageHeader title="Reservations" description={`Reservations for ${linked.hotel.name}.`} backHref="/moderator/hotel" backLabel="Hotel overview" /><ErrorState title="Reservations unavailable" message={errorMessages(error).join(" ")} /></div>;
  }

  return (
    <div>
      <PageHeader title="Reservations" description={`Reservations for ${linked.hotel.name}.`} eyebrow="Hotel operations" backHref="/moderator/hotel" backLabel="Hotel overview" />
      <Card className="mb-6 p-4 sm:p-5">
        <form noValidate method="get" action="/moderator/hotel/reservations" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <label className="space-y-1 text-sm font-semibold"><span>Status</span><Select name="status" defaultValue={status}><option value="">All statuses</option><option value="pending_payment">Pending payment</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="expired">Expired</option><option value="cancelled">Cancelled</option></Select></label>
          <label className="space-y-1 text-sm font-semibold"><span>Check-in from</span><Input name="from" type="date" defaultValue={from} /></label>
          <label className="space-y-1 text-sm font-semibold"><span>Check-in to</span><Input name="to" type="date" defaultValue={to} /></label>
          <div className="flex gap-2"><Button type="submit">Apply filters</Button><ButtonLink href="/moderator/hotel/reservations" variant="secondary">Clear</ButtonLink></div>
        </form>
      </Card>

      {result.data.length === 0 ? (
        <EmptyState title="No reservations found" message="Try changing the date range or status filter." icon="ticket" />
      ) : (
        <Table>
          <thead><tr><th>Guest</th><th>Stay</th><th>Rooms</th><th>Status</th><th>Total</th><th>Reference</th></tr></thead>
          <tbody>
            {result.data.map((reservation) => (
              <tr key={reservation.id}>
                <td className="min-w-36 font-semibold">{reservation.guest.name}</td>
                <td className="min-w-44 whitespace-nowrap">{formatDate(reservation.checkIn)}<span className="block text-xs text-muted">to {formatDate(reservation.checkOut)}</span></td>
                <td className="min-w-44"><div className="space-y-1">{reservation.rooms.map((room) => <p key={room.roomName} className="text-xs">{room.roomName} · {room.guests} guest{room.guests === 1 ? "" : "s"}</p>)}</div></td>
                <td><StatusBadge status={reservation.status} /></td>
                <td className="whitespace-nowrap font-semibold">{formatMoney(reservation.totalPrice)}</td>
                <td className="min-w-32 font-mono text-xs">{reservation.bookingReference ?? <Badge>Not confirmed</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/moderator/hotel/reservations" searchParams={{ status, from, to }} />
    </div>
  );
}
