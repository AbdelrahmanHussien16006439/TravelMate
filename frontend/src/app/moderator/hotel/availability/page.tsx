import type { Metadata } from "next";
import { Badge, Button, Card, EmptyState, ErrorState, Input, PageHeader, Table } from "@/components/ui";
import type { CalendarRoom } from "@/components/hotels/manager-types";
import { getModeratorHotel } from "@/components/hotels/moderator-data";
import { formatDate } from "@/lib/format";
import { errorMessages } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel availability calendar" };

type Params = Record<string, string | string[] | undefined>;
function first(value: string | string[] | undefined): string | undefined { return Array.isArray(value) ? value[0] : value; }
function dateString(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function afterDays(value: string, days: number): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
function displayDate(value: string): string {
  try { return formatDate(value); } catch { return value; }
}

function CellStatus({ status, reference }: { status: CalendarRoom["dates"][number]["status"]; reference?: string | null }) {
  const tone = status === "Available" ? "green" : status === "Booked" ? "blue" : "red";
  return <div className="space-y-1"><Badge tone={tone}>{status}</Badge>{reference && <p className="max-w-32 break-all text-[10px] text-muted">{reference}</p>}</div>;
}

export default async function HotelAvailabilityPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, linked] = await Promise.all([searchParams, getModeratorHotel()]);
  if (!linked) return <ErrorState title="Hotel account not linked" message="Your moderator account is not connected to a hotel." />;
  const today = dateString(new Date());
  const from = first(params.from) ?? today;
  const to = first(params.to) ?? afterDays(from, 13);
  let rooms: CalendarRoom[] = [];
  let error: string | null = null;
  try {
    rooms = await serverApi.get<CalendarRoom[]>(`/hotels/${linked.hotelId}/availability`, { query: { from, to } });
  } catch (cause) {
    error = errorMessages(cause).join(" ");
  }

  const dates = rooms[0]?.dates.map((date) => date.date) ?? [];
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Hotel operations" title="Availability calendar" description="See bookable, booked, and blocked dates for every room." backHref="/moderator/hotel" backLabel="Overview" />
      <Card>
        <form action="/moderator/hotel/availability" method="get" className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-1"><label htmlFor="calendar-from" className="block text-sm font-semibold">From</label><Input id="calendar-from" name="from" type="date" required defaultValue={from} /></div>
          <div className="space-y-1"><label htmlFor="calendar-to" className="block text-sm font-semibold">To</label><Input id="calendar-to" name="to" type="date" required min={from} defaultValue={to} /></div>
          <Button type="submit" variant="secondary">Show dates</Button>
        </form>
        <p className="mt-3 text-sm text-muted">{displayDate(from)} to {displayDate(to)}</p>
      </Card>

      {error ? <ErrorState title="Availability could not be loaded" message={error} /> : rooms.length === 0 ? (
        <EmptyState icon="hotel" title="No rooms to display" message="Add rooms to your hotel to see their availability calendar." />
      ) : (
        <Table>
          <thead><tr><th>Room</th>{dates.map((date) => <th key={date} className="min-w-36">{displayDate(date)}</th>)}</tr></thead>
          <tbody>
            {rooms.map((room) => (
              <tr key={room.roomId}>
                <td className="min-w-40 font-semibold">{room.roomName}</td>
                {room.dates.map((date) => <td key={date.date}><CellStatus status={date.status} reference={date.bookingReference} /></td>)}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {rooms.length > 0 && <p className="text-xs text-muted">Booked dates show their reservation reference when available.</p>}
    </div>
  );
}
