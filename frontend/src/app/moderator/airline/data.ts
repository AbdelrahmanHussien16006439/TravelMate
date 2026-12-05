import { getCurrentUser } from "@/lib/auth/server";
import { serverApi } from "@/lib/api/server";
import type { AirlineProfile } from "./types";

export async function getModeratorAirline(): Promise<AirlineProfile> {
  const user = await getCurrentUser();
  if (!user?.providerId) throw new Error("Your moderator account is not connected to an airline.");
  return serverApi.get<AirlineProfile>(`/airlines/${user.providerId}`);
}
