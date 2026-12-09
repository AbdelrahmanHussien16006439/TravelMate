import { Badge, Button, ButtonLink, Card, EmptyState, ErrorState, Input, PageHeader, Pagination, Select, StatusBadge, Table } from "@/components/ui";
import type { AdminBooking, AdminBookingPage } from "@/components/hotel-bookings/types";
import { errorMessages } from "@/lib/api/errors";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export const metadata = { title: "All bookings" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function bookingDates(booking: AdminBooking): string[] {
  if (Array.isArray(booking.dates)) {
    return booking.dates.flatMap((segment) => segment.departureTime ? [`${segment.flightNumber ?? "Flight"} · ${formatDateTime(segment.departureTime)}`] : []);
  }
  return [`${formatDate(booking.dates.checkIn)} to ${formatDate(booking.dates.checkOut)}`];
}

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const type = first(params.type) ?? "";
  const status = first(params.status) ?? "";
  const from = first(params.from) ?? "";
  const to = first(params.to) ?? "";
  const parsedPage = Number.parseInt(first(params.page) ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  let result: AdminBookingPage;

  try {
    result = await serverApi.get<AdminBookingPage>("/admin/bookings", { query: { type: type || undefined, status: status || undefined, from: from || undefined, to: to || undefined, page } });
  } catch (error) {
    return <div><PageHeader title="All bookings" description="Read-only overview of flight and hotel reservations." eyebrow="Administration" /><ErrorState title="Bookings unavailable" message={errorMessages(error).join(" ")} /></div>;
  }

  const hasFilters = Boolean(type || status || from || to);
  return (
    <div>
      <PageHeader title="All bookings" description={`${result.total} booking${result.total === 1 ? "" : "s"} across flights and hotels.`} eyebrow="Administration" />
      <Card className="mb-6 p-4 sm:p-5">
        <form noValidate method="get" action="/admin/bookings" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_11rem_11rem_auto] lg:items-end">
          <label className="space-y-1 text-sm font-semibold"><span>Booking type</span><Select name="type" defaultValue={type}><option value="">All types</option><option value="flight">Flight</option><option value="hotel">Hotel</option></Select></label>
          <label className="space-y-1 text-sm font-semibold"><span>Status</span><Select name="status" defaultValue={status}><option value="">All statuses</option><option value="pending_payment">Pending payment</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="expired">Expired</option><option value="cancelled">Cancelled</option></Select></label>
          <label className="space-y-1 text-sm font-semibold"><span>Travel date from</span><Input name="from" type="date" defaultValue={from} /></label>
          <label className="space-y-1 text-sm font-semibold"><span>Travel date to</span><Input name="to" type="date" defaultValue={to} /></label>
          <div className="flex gap-2"><Button type="submit">Apply</Button>{hasFilters && <ButtonLink href="/admin/bookings" variant="secondary">Clear</ButtonLink>}</div>
        </form>
      </Card>

      {result.data.length === 0 ? (
        <EmptyState title="No bookings found" message={hasFilters ? "Try changing or clearing the filters." : "Flight and hotel bookings will appear here."} icon="ticket" />
      ) : (
        <Table>
          <thead><tr><th>Reference</th><th>Type</th><th>User</th><th>Provider</th><th>Travel dates</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            {result.data.map((booking) => (
              <tr key={`${booking.type}-${booking.id}`}>
                <td className="min-w-32 font-mono text-xs">{booking.bookingReference ?? "Pending"}</td>
                <td><Badge tone={booking.type === "hotel" ? "violet" : "blue"}>{booking.type === "hotel" ? "Hotel" : "Flight"}</Badge></td>
                <td className="min-w-36">{booking.user.name}</td>
                <td className="min-w-36">{booking.provider.name}</td>
                <td className="min-w-56"><div className="space-y-1">{bookingDates(booking).map((date) => <p key={date} className="text-xs">{date}</p>)}</div></td>
                <td className="whitespace-nowrap font-semibold">{formatMoney(booking.amount)}</td>
                <td><StatusBadge status={booking.status} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/bookings" searchParams={{ type, status, from, to }} />
    </div>
  );
}
