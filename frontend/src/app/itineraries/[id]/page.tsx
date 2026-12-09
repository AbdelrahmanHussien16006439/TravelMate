import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ErrorState, PageHeader } from "@/components/ui";
import { serverApi } from "@/lib/api/server";
import { errorMessages } from "@/lib/api/errors";
import { ItineraryEditor } from "@/components/itineraries/ItineraryEditor";
import type { Itinerary } from "@/components/itineraries/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  try {
    const itinerary = await serverApi.get<Itinerary>(`/itineraries/${id}`);
    return { title: itinerary.title };
  } catch {
    return { title: "Itinerary editor" };
  }
}

export default async function ItineraryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let itinerary: Itinerary;
  try {
    itinerary = await serverApi.get<Itinerary>(`/itineraries/${id}`);
  } catch (error) {
    if (error && typeof error === "object" && "status" in error && error.status === 404) notFound();
    return <ErrorState title="Itinerary could not be loaded" message={errorMessages(error).join(" ")} />;
  }
  return <div className="space-y-6"><PageHeader eyebrow="My itineraries" title={itinerary.title} description="Edit trip details, organize days, and add activities." backHref="/itineraries" /><ItineraryEditor initialItinerary={itinerary} /></div>;
}
