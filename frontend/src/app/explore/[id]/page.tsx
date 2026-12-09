import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/ui";
import { PublicItineraryActions } from "@/components/itineraries/PublicItineraryActions";
import { ApiError, serverApi } from "@/lib/api/server";
import { formatDate, formatMoney } from "@/lib/format";
import type { Paginated } from "@/types/api";
import type { ReferenceOption } from "@/components/reference";
import type { Activity, Itinerary } from "@/components/itineraries/types";

export const revalidate = 60;

interface PublicItinerary extends Itinerary {
  author?: { id?: string; name?: string } | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  try {
    const itinerary = await serverApi.get<PublicItinerary>(
      `/itineraries/public/${id}`,
      { auth: false, revalidate: 60 },
    );
    return {
      title: itinerary.title,
      description: `Explore ${itinerary.title}, a ${itinerary.days.length}-day public travel plan.`,
    };
  } catch {
    return {
      title: "Public itinerary",
      description: "Explore a public travel itinerary.",
    };
  }
}

export default async function PublicItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let itinerary: PublicItinerary;

  try {
    itinerary = await serverApi.get<PublicItinerary>(
      `/itineraries/public/${id}`,
      { auth: false, revalidate: 60 },
    );
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) notFound();
    return (
      <ErrorState
        title="Public itinerary could not be loaded"
        message={cause instanceof Error ? cause.message : "Please try again."}
      />
    );
  }

  const cityNames = await loadCityNameMap().catch(() => ({}));

  const countries = itinerary.countryIds
    .map((country) => (typeof country === "string" ? country : country.name))
    .join(", ");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Explore itineraries"
        title={itinerary.title}
        description={countries ? `Travel through ${countries}.` : undefined}
        backHref="/explore"
      />
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-sm text-muted">
            {itinerary.days.length} {itinerary.days.length === 1 ? "day" : "days"} · Starts {formatDate(itinerary.startDate)}
          </p>
          {itinerary.author?.name && (
            <p className="mt-1 text-sm font-semibold">Planned by {itinerary.author.name}</p>
          )}
        </div>
        <PublicItineraryActions itineraryId={itinerary._id} />
      </div>

      {itinerary.days.length ? (
        <section className="space-y-4" aria-label="Itinerary days">
          {itinerary.days.map((day) => (
            <Card key={day._id}>
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-accent">
                    Day {day.dayNumber} · {formatDate(day.date)}
                  </p>
                  <h2 className="mt-1 text-xl font-bold">{cityName(day.cityId, cityNames)}</h2>
                  {day.notes && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{day.notes}</p>
                  )}
                </div>
                <Badge tone="blue">
                  {day.activities.length} {day.activities.length === 1 ? "activity" : "activities"}
                </Badge>
              </div>
              {day.activities.length ? (
                <ul className="space-y-3">
                  {day.activities.map((activity) => (
                    <PublicActivity key={activity._id} activity={activity} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No activities listed for this day.</p>
              )}
              {day.budgetEntries.length > 0 && (
                <div className="mt-5 border-t border-border pt-4">
                  <h3 className="mb-2 font-semibold">Budget entries</h3>
                  <ul className="space-y-2">
                    {day.budgetEntries.map((entry) => (
                      <li
                        key={entry._id}
                        className="flex flex-wrap justify-between gap-2 text-sm"
                      >
                        <span className="capitalize">
                          {entry.category}{entry.note ? ` · ${entry.note}` : ""}
                        </span>
                        <span className="font-semibold">
                          {formatMoney(entry.amount, entry.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          ))}
        </section>
      ) : (
        <EmptyState
          title="No days have been shared"
          message="This public itinerary does not include any day plans yet."
          icon="map"
        />
      )}

      {itinerary.transportCosts.length > 0 && (
        <Card>
          <h2 className="mb-4 text-xl font-bold">Intercity transport</h2>
          <ul className="space-y-3">
            {itinerary.transportCosts.map((cost) => (
              <li key={cost._id} className="flex flex-wrap justify-between gap-2 text-sm">
                <span>
                  Day {itinerary.days.find((day) => day._id === cost.dayId)?.dayNumber ?? "—"}: {cost.mode}, {cityName(cost.fromCityId, cityNames)} to {cityName(cost.toCityId, cityNames)}
                </span>
                <span className="font-semibold">{formatMoney(cost.amount, cost.currency)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function PublicActivity({ activity }: { activity: Activity }) {
  return (
    <li className="rounded-xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{activity.name}</h3>
          {activity.time && <p className="text-xs text-muted">{activity.time}</p>}
          <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{activity.description}</p>
        </div>
        {activity.cost !== undefined && (
          <span className="font-semibold">{formatMoney(activity.cost, activity.currency)}</span>
        )}
      </div>
      {activity.images.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {activity.images.map((image) => (
            <Image
              key={image.id}
              src={image.url}
              alt={`${activity.name} photo`}
              width={500}
              height={350}
              unoptimized
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          ))}
        </div>
      )}
    </li>
  );
}

async function loadCityNameMap(): Promise<Record<string, string>> {
  const firstPage = await serverApi.get<Paginated<ReferenceOption>>("/cities", {
    auth: false,
    revalidate: 60,
    query: { page: 1 },
  });
  const pageNumbers = Array.from(
    { length: Math.max(0, firstPage.totalPages - 1) },
    (_, index) => index + 2,
  );
  const otherPages = await Promise.all(
    pageNumbers.map((page) =>
      serverApi.get<Paginated<ReferenceOption>>("/cities", {
        auth: false,
        revalidate: 60,
        query: { page },
      }),
    ),
  );
  const cities = [...firstPage.data, ...otherPages.flatMap((page) => page.data)];

  return Object.fromEntries(
    cities.flatMap((city) => [
      [city._id, city.name],
      ...(typeof city.cityId === "string" ? [[city.cityId, city.name] as const] : []),
    ]),
  );
}

function cityName(
  city: Itinerary["days"][number]["cityId"] | Itinerary["transportCosts"][number]["fromCityId"],
  names: Record<string, string>,
): string {
  if (typeof city === "string") return names[city] ?? city;
  const referenceCityId = "cityId" in city ? city.cityId : undefined;
  if (city.name) return city.name;
  if (referenceCityId && typeof referenceCityId === "string") {
    return names[referenceCityId] ?? referenceCityId;
  }
  return names[city._id ?? ""] ?? city._id ?? "City";
}
