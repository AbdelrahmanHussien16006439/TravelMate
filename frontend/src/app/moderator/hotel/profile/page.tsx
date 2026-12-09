import type { Metadata } from "next";
import { HotelProfileForm } from "@/components/hotels/HotelProfileForm";
import { getModeratorHotel } from "@/components/hotels/moderator-data";
import { ErrorState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel profile" };

export default async function HotelProfilePage() {
  const linked = await getModeratorHotel();
  if (!linked) return <ErrorState title="Hotel account not linked" message="Your moderator account is not connected to a hotel." />;
  return <div className="space-y-8"><PageHeader eyebrow="Hotel settings" title="Hotel profile" description="Update the hotel details guests see, and manage photos." backHref="/moderator/hotel" backLabel="Overview" /><HotelProfileForm key={linked.hotel._id} hotel={linked.hotel} /></div>;
}
