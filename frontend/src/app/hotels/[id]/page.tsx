import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Badge, Button, ButtonLink, Card, EmptyState, ErrorState, Icon, Input, PageHeader } from "@/components/ui";
import type { HotelReference } from "@/components/hotels/types";
import { ReviewList } from "@/components/reviews/ReviewList";
import { ApiError, serverApi } from "@/lib/api/server";
import { errorMessages } from "@/lib/api/errors";
import { formatDate, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

interface CancellationTier {
  daysBefore: number;
  refundPercent: number;
}

interface HotelDetails {
  _id: string;
  name: string;
  address: string;
  cityId: HotelReference | string;
  countryId: HotelReference | string;
  description: string;
  photos: Array<{ id: string; url: string }>;
  stars: number;
  amenities: string[];
  checkInTime?: string;
  checkOutTime?: string;
  cancellationTiers: CancellationTier[];
  averageRating: number;
  ratingsCount: number;
  reviews?: { averageRating?: number; ratingsCount?: number };
}

interface AvailableRoom {
  _id: string;
  name: string;
  type: string;
  beds: number;
  maxOccupancy: number;
  pricePerNight: number;
  totalStayPrice: number;
}

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function referenceName(reference: HotelReference | string | undefined): string {
  if (!reference) return "";
  if (typeof reference === "string") return reference;
  return reference.name ?? reference.code ?? "";
}

async function getHotel(id: string): Promise<HotelDetails> {
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  try {
    return await serverApi.get<HotelDetails>(`/hotels/${id}`, { query: { page: 1 }, auth: false });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) return { title: "Hotel not found" };
  try {
    const hotel = await serverApi.get<HotelDetails>(`/hotels/${id}`, { query: { page: 1 }, auth: false });
    const location = [referenceName(hotel.cityId), referenceName(hotel.countryId)].filter(Boolean).join(", ");
    return {
      title: hotel.name,
      description: `Explore ${hotel.name}${location ? ` in ${location}` : ""}: photos, amenities, room availability, and hotel policies.`,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { title: "Hotel not found" };
    return { title: "Hotel details" };
  }
}

function selectRoomsHref(hotelId: string, checkIn: string, checkOut: string): string {
  const query = new URLSearchParams({ hotelId, checkIn, checkOut });
  return `/book/hotel?${query.toString()}`;
}

export default async function HotelDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, queryParams] = await Promise.all([params, searchParams]);
  const hotel = await getHotel(id);
  const checkIn = first(queryParams.checkIn) ?? "";
  const checkOut = first(queryParams.checkOut) ?? "";
  const reviewPage = Math.max(1, Number.parseInt(first(queryParams.page) ?? "1", 10) || 1);

  let rooms: AvailableRoom[] | null = null;
  let roomsError: string | null = null;
  if (checkIn && checkOut) {
    try {
      rooms = await serverApi.get<AvailableRoom[]>(`/hotels/${id}/rooms/available`, {
        query: { checkIn, checkOut },
        auth: false,
      });
    } catch (error) {
      roomsError = errorMessages(error).join(" ");
    }
  }

  const location = [referenceName(hotel.cityId), referenceName(hotel.countryId)].filter(Boolean).join(", ");
  const rating = hotel.reviews?.averageRating ?? hotel.averageRating ?? 0;
  const ratingsCount = hotel.reviews?.ratingsCount ?? hotel.ratingsCount ?? 0;
  const photos = hotel.photos ?? [];
  const cancellationTiers = [...(hotel.cancellationTiers ?? [])].sort((a, b) => b.daysBefore - a.daysBefore);

  return (
    <div className="space-y-8">
      <PageHeader backHref="/hotels" backLabel="Hotel search" eyebrow="Hotel details" title={hotel.name} description={location || hotel.address} />

      {photos.length > 0 ? (
        <section aria-label="Hotel photos" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {photos.slice(0, 5).map((photo, index) => (
            <div key={photo.id} className={`relative min-h-52 overflow-hidden rounded-2xl bg-primary-soft ${index === 0 ? "sm:row-span-2 sm:min-h-[27rem]" : ""}`}>
              <Image unoptimized src={photo.url} alt={`${hotel.name} photo ${index + 1}`} fill sizes={index === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 640px) 25vw, 100vw"} className="object-cover" priority={index === 0} />
            </div>
          ))}
        </section>
      ) : (
        <Card className="flex min-h-52 items-center justify-center bg-primary-soft text-primary">
          <div className="text-center"><Icon name="hotel" className="mx-auto h-12 w-12" /><p className="mt-2 text-sm font-semibold">No hotel photos yet</p></div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,0.8fr)]">
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="violet">{hotel.stars} star{hotel.stars === 1 ? "" : "s"}</Badge>
            <Badge tone="blue"><Icon name="star" className="h-3.5 w-3.5" />{ratingsCount ? `${rating.toFixed(1)} · ${ratingsCount} review${ratingsCount === 1 ? "" : "s"}` : "No reviews yet"}</Badge>
          </div>
          <h2 className="mt-5 text-2xl font-extrabold">About this hotel</h2>
          <p className="mt-3 whitespace-pre-line leading-7 text-muted">{hotel.description}</p>
          <p className="mt-4 text-sm font-medium">{hotel.address}{location ? ` · ${location}` : ""}</p>

          <div className="mt-7 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted">Check-in</p><p className="mt-1 font-semibold">{hotel.checkInTime ?? "Not specified"}</p></div>
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted">Check-out</p><p className="mt-1 font-semibold">{hotel.checkOutTime ?? "Not specified"}</p></div>
          </div>
        </Card>

        <Card>
          <h2 className="text-xl font-extrabold">Cancellation policy</h2>
          {cancellationTiers.length ? (
            <ul className="mt-4 space-y-3">
              {cancellationTiers.map((tier) => (
                <li key={tier.daysBefore} className="flex items-start justify-between gap-3 border-b border-border pb-3 text-sm last:border-0 last:pb-0">
                  <span className="text-muted">{tier.daysBefore === 0 ? "Less than 1 day before check-in" : `${tier.daysBefore}+ days before check-in`}</span>
                  <span className="shrink-0 font-semibold">{tier.refundPercent}% refund</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-muted">No cancellation tiers have been provided.</p>}
        </Card>
      </div>

      <section aria-labelledby="amenities-heading">
        <h2 id="amenities-heading" className="text-2xl font-extrabold">Amenities</h2>
        {hotel.amenities?.length ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {hotel.amenities.map((amenity) => <li key={amenity}><Badge>{amenity}</Badge></li>)}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">No amenities listed.</p>}
      </section>

      <section aria-labelledby="rooms-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-accent">Find your room</p>
            <h2 id="rooms-heading" className="mt-1 text-2xl font-extrabold">Rooms and availability</h2>
          </div>
          {checkIn && checkOut && rooms && rooms.length > 0 && (
            <ButtonLink href={selectRoomsHref(id, checkIn, checkOut)} variant="accent">Select rooms</ButtonLink>
          )}
        </div>

        <Card className="p-4 sm:p-5">
          <form action={`/hotels/${id}`} method="get" className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="space-y-1">
              <label htmlFor="details-check-in" className="block text-sm font-semibold">Check-in</label>
              <Input id="details-check-in" name="checkIn" type="date" required defaultValue={checkIn} />
            </div>
            <div className="space-y-1">
              <label htmlFor="details-check-out" className="block text-sm font-semibold">Check-out</label>
              <Input id="details-check-out" name="checkOut" type="date" required defaultValue={checkOut} />
            </div>
            <Button type="submit" variant="secondary">Check availability</Button>
          </form>
          {checkIn && checkOut && (
            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-primary"><Icon name="calendar" className="h-4 w-4" />{formatDate(checkIn)} to {formatDate(checkOut)}</p>
          )}
        </Card>

        {!checkIn || !checkOut ? (
          <EmptyState title="Choose your stay dates" message="Enter check-in and check-out dates to see rooms available for your stay." icon="calendar" />
        ) : roomsError ? (
          <ErrorState title="Room availability could not be loaded" message={roomsError} />
        ) : rooms?.length ? (
          <div className="space-y-3">
            {rooms.map((room) => (
              <Card key={room._id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold">{room.name}</h3>
                    <p className="text-sm text-muted">{room.type} · {room.beds} bed{room.beds === 1 ? "" : "s"} · Up to {room.maxOccupancy} guest{room.maxOccupancy === 1 ? "" : "s"}</p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xl font-extrabold text-primary">{formatMoney(room.totalStayPrice)}</p>
                    <p className="text-xs text-muted">total stay · {formatMoney(room.pricePerNight)} per night</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="No rooms available" message="There are no rooms available for these dates. Try different dates or check back later." icon="hotel" />
        )}
      </section>

      <section aria-labelledby="reviews-heading">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-accent">Guest feedback</p>
          <h2 id="reviews-heading" className="mt-1 text-2xl font-extrabold">Reviews</h2>
        </div>
        <div className="mt-4">
          <ReviewList
            hotelId={id}
            page={reviewPage}
            searchParams={{ checkIn: checkIn || undefined, checkOut: checkOut || undefined }}
          />
        </div>
      </section>
    </div>
  );
}
