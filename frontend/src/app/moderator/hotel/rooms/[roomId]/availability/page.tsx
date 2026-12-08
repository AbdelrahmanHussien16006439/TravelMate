import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoomAvailabilityManager } from "@/components/hotels/RoomAvailabilityManager";
import type { HotelRoom } from "@/components/hotels/manager-types";
import { getModeratorHotel } from "@/components/hotels/moderator-data";
import { ErrorState, PageHeader } from "@/components/ui";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Room availability" };

export default async function RoomAvailabilityPage({ params }: { params: Promise<{ roomId: string }> }) {
  const [{ roomId }, linked] = await Promise.all([params, getModeratorHotel()]);
  if (!linked) return <ErrorState title="Hotel account not linked" message="Your moderator account is not connected to a hotel." />;
  const rooms = await serverApi.get<HotelRoom[]>(`/hotels/${linked.hotelId}/rooms`);
  const room = rooms.find((item) => item._id === roomId);
  if (!room) notFound();
  return <div className="space-y-8"><PageHeader eyebrow="Room management" title={`Availability · ${room.name}`} description="Add bookable dates and block periods when the room cannot be sold." backHref="/moderator/hotel/rooms" backLabel="Rooms" /><RoomAvailabilityManager hotelId={linked.hotelId} room={room} /></div>;
}
