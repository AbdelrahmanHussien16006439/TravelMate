import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { formatDate } from "@/lib/format";

export interface ExploreItinerarySummary {
  id: string;
  title: string;
  countries: Array<{ name: string } | string>;
  startDate: string;
  days: number;
  author?: { id?: string; name?: string } | null;
}

export function ExploreItineraryCard({ itinerary }: { itinerary: ExploreItinerarySummary }) {
  const countries = itinerary.countries
    .map((country) => (typeof country === "string" ? country : country.name))
    .filter(Boolean)
    .join(", ");

  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-xl font-bold">
            <Link href={`/explore/${itinerary.id}`} className="hover:text-primary">
              {itinerary.title}
            </Link>
          </h2>
          <p className="mt-1 text-sm text-muted">{countries}</p>
        </div>
        <Badge tone="blue">{itinerary.days} {itinerary.days === 1 ? "day" : "days"}</Badge>
      </div>
      <p className="text-sm text-muted">
        Starts {formatDate(itinerary.startDate)}
        {itinerary.author?.name ? ` · Planned by ${itinerary.author.name}` : ""}
      </p>
      <div className="mt-auto">
        <Link href={`/explore/${itinerary.id}`} className="font-semibold text-primary hover:underline">
          View itinerary
        </Link>
      </div>
    </Card>
  );
}
