import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { NewFlightForm } from "./NewFlightForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create a flight" };

export default function NewAirlineFlightPage() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Flight schedule" title="Create a flight" description="Schedule a route, then add at least one cabin fare." backHref="/moderator/airline/flights" backLabel="Flights" />
      <NewFlightForm />
    </div>
  );
}
