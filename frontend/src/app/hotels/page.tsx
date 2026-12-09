import type { Metadata } from "next";
import { Badge, Button, Card, EmptyState, ErrorState, Icon, Input, PageHeader, Pagination, Select } from "@/components/ui";
import { HotelCard, HotelSearchForm } from "@/components/hotels";
import type { HotelSearchResult, HotelSearchValues } from "@/components/hotels/types";
import { formatDate } from "@/lib/format";
import { errorMessages } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import type { Paginated } from "@/types/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search hotels",
  description: "Find available hotels by destination, travel dates, guests, and rooms.",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function integerValue(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : fallback;
}

function SearchFilters({ params }: { params: SearchParams }) {
  const cityId = first(params.cityId);
  const countryId = first(params.countryId);
  const checkIn = first(params.checkIn);
  const checkOut = first(params.checkOut);
  const guests = first(params.guests);
  const rooms = first(params.rooms);

  return (
    <Card className="p-4 sm:p-5">
      <form action="/hotels" method="get" className="space-y-4">
        {[
          ["cityId", cityId], ["countryId", countryId], ["checkIn", checkIn],
          ["checkOut", checkOut], ["guests", guests], ["rooms", rooms],
        ].map(([name, value]) => value ? <input key={name} type="hidden" name={name} value={value} /> : null)}
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="search" className="h-4 w-4 text-primary" />Refine your results
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.2fr_auto] lg:items-end">
          <div className="space-y-1">
            <label htmlFor="hotel-min-price" className="block text-sm font-semibold">Minimum nightly price</label>
            <Input id="hotel-min-price" name="minPrice" type="number" min="0" step="0.01" placeholder="No minimum" defaultValue={first(params.minPrice)} />
          </div>
          <div className="space-y-1">
            <label htmlFor="hotel-max-price" className="block text-sm font-semibold">Maximum nightly price</label>
            <Input id="hotel-max-price" name="maxPrice" type="number" min="0" step="0.01" placeholder="No maximum" defaultValue={first(params.maxPrice)} />
          </div>
          <div className="space-y-1">
            <label htmlFor="hotel-min-rating" className="block text-sm font-semibold">Minimum rating</label>
            <Select id="hotel-min-rating" name="minRating" defaultValue={first(params.minRating) ?? ""}>
              <option value="">Any rating</option>
              {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating}+ rating</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <label htmlFor="hotel-sort" className="block text-sm font-semibold">Sort hotels by</label>
            <Select id="hotel-sort" name="sortBy" defaultValue={first(params.sortBy) ?? "price"}>
              <option value="price">Nightly price</option>
              <option value="rating">Guest rating</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label htmlFor="hotel-order" className="block text-sm font-semibold">Order</label>
            <Select id="hotel-order" name="order" defaultValue={first(params.order) ?? "asc"}>
              <option value="asc">Lowest first</option>
              <option value="desc">Highest first</option>
            </Select>
          </div>
          <Button type="submit" variant="secondary" className="w-full lg:col-span-5">Apply filters</Button>
        </div>
      </form>
    </Card>
  );
}

export default async function HotelsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const value = (key: string) => first(params[key]);
  const cityId = value("cityId");
  const countryId = value("countryId");
  const checkIn = value("checkIn");
  const checkOut = value("checkOut");
  const guests = value("guests");
  const rooms = value("rooms");
  const hasSearch = Boolean((cityId || countryId) && checkIn && checkOut && guests);
  const initialValues: HotelSearchValues = {
    cityId,
    countryId,
    checkIn,
    checkOut,
    guests: integerValue(guests, 2),
    rooms: integerValue(rooms, 1),
  };

  let results: Paginated<HotelSearchResult> | null = null;
  let errorMessage: string | null = null;
  if (hasSearch) {
    try {
      results = await serverApi.get<Paginated<HotelSearchResult>>("/hotels/search", {
        query: {
          cityId,
          countryId,
          checkIn,
          checkOut,
          guests,
          rooms,
          minPrice: value("minPrice"),
          maxPrice: value("maxPrice"),
          minRating: value("minRating"),
          sortBy: value("sortBy") ?? "price",
          order: value("order") ?? "asc",
          page: value("page") ?? "1",
        },
        auth: false,
      });
    } catch (error) {
      errorMessage = errorMessages(error).join(" ");
    }
  }

  const summary = checkIn && checkOut
    ? `${formatDate(checkIn)} to ${formatDate(checkOut)} · ${guests ?? "—"} guest${guests === "1" ? "" : "s"}`
    : "Choose your destination and dates to see available stays.";

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Hotels" title="Find a place to stay" description="Compare hotels by nightly price, guest rating, and availability." />
      <HotelSearchForm key={JSON.stringify(initialValues)} initialValues={initialValues} />

      {!hasSearch ? (
        <EmptyState title="Start your hotel search" message="Choose a city or country, your stay dates, and the number of guests to see available hotels." icon="hotel" />
      ) : errorMessage ? (
        <ErrorState title="We couldn't search hotels" message={errorMessage} />
      ) : results ? (
        <section aria-labelledby="hotel-results-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="hotel-results-heading" className="text-2xl font-extrabold">Available stays</h2>
              <p className="mt-1 text-sm text-muted">{summary}</p>
            </div>
            <Badge tone="blue">{results.total} {results.total === 1 ? "hotel" : "hotels"}</Badge>
          </div>
          <SearchFilters params={params} />
          {results.data.length ? (
            <div className="space-y-4">
              {results.data.map((hotel) => <HotelCard key={hotel._id} hotel={hotel} checkIn={checkIn} checkOut={checkOut} />)}
            </div>
          ) : (
            <EmptyState title="No hotels found" message="No stays match these dates and filters. Try another destination, adjust your dates, or widen the price range." icon="hotel" />
          )}
          <Pagination page={results.page} totalPages={results.totalPages} basePath="/hotels" searchParams={params} />
        </section>
      ) : null}
    </div>
  );
}
