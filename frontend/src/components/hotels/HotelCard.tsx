import Image from "next/image";
import { Badge, ButtonLink, Card, Icon } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { HotelReference, HotelSearchResult } from "./types";

function referenceName(reference: HotelReference | string | undefined): string {
  if (!reference) return "";
  if (typeof reference === "string") return reference;
  return reference.name ?? reference.code ?? "";
}

export function HotelCard({
  hotel,
  checkIn,
  checkOut,
}: {
  hotel: HotelSearchResult;
  checkIn?: string;
  checkOut?: string;
}) {
  const hotelId = hotel._id ?? hotel.id;
  const city = referenceName(hotel.cityId);
  const country = referenceName(hotel.countryId);
  const photo = hotel.photos?.[0];
  const query = new URLSearchParams();
  if (checkIn) query.set("checkIn", checkIn);
  if (checkOut) query.set("checkOut", checkOut);
  const detailsHref = `/hotels/${hotelId}${query.size ? `?${query.toString()}` : ""}`;

  return (
    <Card className="overflow-hidden p-0">
      <article className="grid sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
        <div className="relative min-h-48 bg-primary-soft sm:min-h-full">
          {photo?.url ? (
            <Image unoptimized src={photo.url} alt={hotel.name} fill sizes="(min-width: 640px) 35vw, 100vw" className="object-cover" />
          ) : (
            <div className="flex h-full min-h-48 items-center justify-center text-primary" aria-hidden="true">
              <Icon name="hotel" className="h-12 w-12" />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="violet">{hotel.stars} star{hotel.stars === 1 ? "" : "s"}</Badge>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-foreground" aria-label={`${hotel.averageRating ?? 0} out of 5 from ${hotel.ratingsCount ?? 0} reviews`}>
              <Icon name="star" className="h-4 w-4 text-accent" />
              {hotel.ratingsCount ? `${hotel.averageRating?.toFixed(1)} (${hotel.ratingsCount})` : "No reviews yet"}
            </span>
          </div>

          <div>
            <h2 className="text-xl font-extrabold sm:text-2xl">{hotel.name}</h2>
            <p className="mt-1 text-sm text-muted">{[city, country].filter(Boolean).join(", ")}</p>
            <p className="mt-1 text-sm text-muted">{hotel.address}</p>
          </div>

          {checkIn && checkOut && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
              <Icon name="calendar" className="h-4 w-4 text-primary" />
              {formatDate(checkIn)} <span aria-hidden="true">→</span> {formatDate(checkOut)}
            </p>
          )}

          <div className="mt-auto flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs text-muted">From</p>
              <p className="text-2xl font-extrabold text-primary">{formatMoney(hotel.cheapestRoomPrice)}</p>
              <p className="text-xs text-muted">per room, per night · {hotel.availableRoomCount} available room{hotel.availableRoomCount === 1 ? "" : "s"}</p>
            </div>
            <ButtonLink href={detailsHref} variant="primary" size="sm">View hotel</ButtonLink>
          </div>
        </div>
      </article>
    </Card>
  );
}
