import { getCurrentUser } from "@/lib/auth/server";
import { serverApi } from "@/lib/api/server";
import type { HotelProfile } from "./manager-types";

export async function getModeratorHotel() {
  const user = await getCurrentUser();
  if (!user?.providerId) return null;
  const hotel = await serverApi.get<HotelProfile>(`/hotels/${user.providerId}`);
  return { hotelId: user.providerId, hotel };
}
