import type { Metadata } from "next";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
} from "@/components/ui";
import {
  ExploreItineraryCard,
  type ExploreItinerarySummary,
} from "@/components/itineraries/ExploreItineraryCard";
import {
  ExploreSearchFilters,
  type ExploreFilters,
} from "@/components/itineraries/ExploreSearchFilters";
import { ApiError, serverApi } from "@/lib/api/server";
import type { Paginated } from "@/types/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore itineraries",
  description: "Discover public travel plans shared by other travelers.",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters: ExploreFilters = {
    q: first(params.q),
    minDays: first(params.minDays),
    maxDays: first(params.maxDays),
    countryId: first(params.countryId),
    cityId: first(params.cityId),
  };
  const page = first(params.page) ?? "1";
  let results: Paginated<ExploreItinerarySummary> | null = null;
  let errorMessages: string[] = [];

  try {
    results = await serverApi.get<Paginated<ExploreItinerarySummary>>(
      "/itineraries/public/search",
      {
        query: {
          ...filters,
          page,
        },
        auth: false,
      },
    );
  } catch (cause) {
    errorMessages = cause instanceof ApiError
      ? cause.messages
      : [cause instanceof Error ? cause.message : "The public itineraries could not be loaded."];
  }

  const fieldErrors: Record<string, string | undefined> = {};
  for (const message of errorMessages) {
    if (message.toLowerCase().includes("mindays cannot be greater than maxdays")) {
      fieldErrors.minDays = message;
      fieldErrors.maxDays = message;
      continue;
    }
    const field = ["minDays", "maxDays", "countryId", "cityId", "q"].find((key) =>
      message.toLowerCase().startsWith(key.toLowerCase()),
    );
    if (field) fieldErrors[field] = message;
  }
  const otherErrors = errorMessages.filter(
    (message) => !Object.keys(fieldErrors).some((field) =>
      message.toLowerCase().startsWith(field.toLowerCase()),
    ),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Shared travel plans"
        title="Explore itineraries"
        description="Find ideas from public itineraries and tailor them to your own trip."
      />
      <section className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
        <ExploreSearchFilters initialValues={filters} fieldErrors={fieldErrors} />
      </section>
      {otherErrors.length > 0 && (
        <ErrorState
          title="Some search filters need attention"
          message={otherErrors.join(" ")}
        />
      )}
      {results ? (
        <section className="space-y-5" aria-labelledby="explore-results-title">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="explore-results-title" className="text-2xl font-extrabold">
                Public itineraries
              </h2>
              <p className="text-sm text-muted">
                {results.total} {results.total === 1 ? "result" : "results"}
              </p>
            </div>
          </div>
          {results.data.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {results.data.map((itinerary) => (
                <ExploreItineraryCard key={itinerary.id} itinerary={itinerary} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No public itineraries found"
              message="Try a different keyword, country, city, or trip length."
              icon="search"
            />
          )}
          <Pagination
            page={results.page}
            totalPages={results.totalPages}
            basePath="/explore"
            searchParams={params}
          />
        </section>
      ) : errorMessages.length ? (
        <ErrorState
          title="Itineraries could not be searched"
          message={errorMessages.join(" ")}
        />
      ) : null}
    </div>
  );
}
