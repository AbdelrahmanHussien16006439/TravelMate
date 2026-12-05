import type { Metadata } from "next";
import { Badge, Button, ButtonLink, EmptyState, PageHeader, Pagination, StatusBadge, Table, Tabs } from "@/components/ui";
import { serverApi } from "@/lib/api/server";
import type { Paginated } from "@/types/api";
import { formatDateTime } from "@/lib/format";
import { FlightRowActions } from "./FlightRowActions";
import type { FlightStatus, ModeratorFlight } from "./types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage flights" };

type SearchParams = Record<string, string | string[] | undefined>;
const BASE_PATH = "/moderator/airline/flights";
const STATUSES: Array<{ value: FlightStatus | ""; label: string }> = [
  { value: "", label: "All" },
  { value: "scheduled", label: "Scheduled" },
  { value: "cancelled", label: "Cancelled" },
  { value: "departed", label: "Departed" },
];

export default async function AirlineFlightsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "";
  const page = Number(params.page) || 1;
  const result = await serverApi.get<Paginated<ModeratorFlight>>("/flights/mine", {
    query: { status: status || undefined, page },
  });
  const tabs = STATUSES.map((item) => ({
    label: item.label,
    href: item.value ? `${BASE_PATH}?status=${item.value}` : BASE_PATH,
  }));
  const active = tabs.find((tab) => tab.href === (status ? `${BASE_PATH}?status=${status}` : BASE_PATH))?.href ?? BASE_PATH;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Airline operations"
        title="Flights"
        description={`${result.total} ${status ? `${status} ` : ""}flight${result.total === 1 ? "" : "s"}.`}
        actions={<ButtonLink href={`${BASE_PATH}/new`} variant="accent">Create flight</ButtonLink>}
      />

      <Tabs tabs={tabs} active={active} />

      {result.data.length === 0 ? (
        <EmptyState
          icon="plane"
          title="No flights found"
          message={status ? `There are no ${status} flights for your airline.` : "Create your first flight to start offering seats to travellers."}
          action={!status ? <ButtonLink href={`${BASE_PATH}/new`} variant="accent">Create flight</ButtonLink> : undefined}
        />
      ) : (
        <Table>
          <thead><tr><th>Flight</th><th>Route</th><th>Departure · local</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {result.data.map((flight) => {
              const departureAirport = typeof flight.departureAirportId === "object" ? flight.departureAirportId : null;
              const arrivalAirport = typeof flight.arrivalAirportId === "object" ? flight.arrivalAirportId : null;
              return (
                <tr key={flight._id}>
                  <td className="whitespace-nowrap font-semibold">{flight.flightNumber}</td>
                  <td className="whitespace-nowrap">
                    {departureAirport?.iataCode ?? "Unknown"} <span className="text-muted">to</span> {arrivalAirport?.iataCode ?? "Unknown"}
                  </td>
                  <td className="whitespace-nowrap text-muted">
                    {departureAirport ? formatDateTime(flight.departureTime, departureAirport.timezone) : flight.departureTime}
                  </td>
                  <td><StatusBadge status={flight.status} /></td>
                  <td>
                    <div className="flex min-w-64 flex-wrap justify-end gap-2">
                      {flight.status === "scheduled" ? (
                        <ButtonLink href={`${BASE_PATH}/${flight._id}`} variant="secondary" size="sm">Edit</ButtonLink>
                      ) : <Button disabled variant="secondary" size="sm">Edit</Button>}
                      <FlightRowActions id={flight._id} flightNumber={flight.flightNumber} status={flight.status} />
                      <ButtonLink href={`${BASE_PATH}/${flight._id}/bookings`} variant="ghost" size="sm">Bookings</ButtonLink>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      <Pagination page={result.page} totalPages={result.totalPages} basePath={BASE_PATH} searchParams={params} />
      {result.total > 0 && <p className="text-xs text-muted"><Badge tone="gray">Page size 10</Badge></p>}
    </div>
  );
}
