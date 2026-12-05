import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { getModeratorAirline } from "../data";
import { AirlineProfileForm } from "./AirlineProfileForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Airline profile" };

export default async function AirlineProfilePage() {
  const airline = await getModeratorAirline();
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Airline settings" title="Airline profile" description="Update the public name and code, and upload the airline logo." backHref="/moderator/airline" backLabel="Overview" />
      <AirlineProfileForm key={`${airline._id}:${airline.logoUrl ?? "no-logo"}`} airline={airline} />
    </div>
  );
}
