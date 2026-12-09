import { PageHeader } from "@/components/ui";
import { ItineraryCreateForm } from "@/components/itineraries/ItineraryCreateForm";
export const metadata = { title: "Create itinerary" };
export default function NewItineraryPage() { return <div className="space-y-6"><PageHeader eyebrow="My itineraries" title="Create an itinerary" description="Add a title, destination countries, and the first day of your trip." backHref="/itineraries" /><ItineraryCreateForm /></div>; }
