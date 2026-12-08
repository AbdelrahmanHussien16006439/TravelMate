import type { Metadata } from "next";
import { HotelPoliciesForm } from "@/components/hotels/HotelPoliciesForm";
import { getModeratorHotel } from "@/components/hotels/moderator-data";
import { ErrorState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel policies" };

export default async function HotelPoliciesPage() {
  const linked = await getModeratorHotel();
  if (!linked) return <ErrorState title="Hotel account not linked" message="Your moderator account is not connected to a hotel." />;
  return <div className="space-y-8"><PageHeader eyebrow="Hotel settings" title="Policies" description="Set standard check-in and check-out times and cancellation refund tiers." backHref="/moderator/hotel" backLabel="Overview" /><HotelPoliciesForm key={linked.hotel._id} hotel={linked.hotel} /></div>;
}
