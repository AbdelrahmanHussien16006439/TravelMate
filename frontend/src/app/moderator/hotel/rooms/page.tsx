import type { Metadata } from "next";
import { ModeratorRooms } from "@/components/hotels/ModeratorRooms";
import type { HotelRoom } from "@/components/hotels/manager-types";
import { getModeratorHotel } from "@/components/hotels/moderator-data";
import { ErrorState, PageHeader } from "@/components/ui";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel rooms" };

export default async function HotelRoomsPage() {
  const linked = await getModeratorHotel();
  if (!linked) return <ErrorState title="Hotel account not linked" message="Your moderator account is not connected to a hotel." />;
  const rooms = await serverApi.get<HotelRoom[]>(`/hotels/${linked.hotelId}/rooms`);
  return <div className="space-y-8"><PageHeader eyebrow="Hotel operations" title="Rooms" description={`${rooms.length} room${rooms.length === 1 ? "" : "s"}, including inactive rooms.`} backHref="/moderator/hotel" backLabel="Overview" /><ModeratorRooms hotelId={linked.hotelId} rooms={rooms} /></div>;
}
