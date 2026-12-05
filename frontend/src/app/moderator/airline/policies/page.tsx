import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { getModeratorAirline } from "../data";
import { AirlinePoliciesForm } from "./AirlinePoliciesForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Baggage and cancellation policies" };

export default async function AirlinePoliciesPage() {
  const airline = await getModeratorAirline();
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Airline settings" title="Baggage & cancellation" description="Set the extra baggage allowance and the refund tiers passengers see before booking." backHref="/moderator/airline" backLabel="Overview" />
      <AirlinePoliciesForm key={airline._id} airline={airline} />
    </div>
  );
}
