import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink, ErrorState, PageHeader, StatusBadge } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/server";
import { ApiError, serverApi } from "@/lib/api/server";
import { FlightEditForm } from "./FlightEditForm";
import type { FlightDetails } from "../types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit flight" };

async function getFlight(id: string): Promise<FlightDetails> {
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  try {
    return await serverApi.get<FlightDetails>(`/flights/${id}`, { auth: false });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export default async function EditAirlineFlightPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [flight, user] = await Promise.all([getFlight(id), getCurrentUser()]);
  if (!user?.providerId || flight.airline?.id !== user.providerId) notFound();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Flight schedule"
        title={`Edit ${flight.flightNumber}`}
        description={`${flight.departureAirport.iataCode} to ${flight.arrivalAirport.iataCode}`}
        backHref="/moderator/airline/flights"
        backLabel="Flights"
        actions={<StatusBadge status={flight.status} />}
      />
      {flight.status === "scheduled" ? (
        <FlightEditForm key={`${flight.id}:${flight.departureTimeUtc}:${flight.arrivalTimeUtc}:${JSON.stringify(flight.cabins)}`} flight={flight} />
      ) : (
        <ErrorState
          title="This flight can no longer be edited"
          message="Only scheduled flights can be edited."
          action={<ButtonLink href="/moderator/airline/flights" variant="secondary">Back to flights</ButtonLink>}
        />
      )}
    </div>
  );
}
