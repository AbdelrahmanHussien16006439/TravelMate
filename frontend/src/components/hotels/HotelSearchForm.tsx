"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Icon, Input } from "@/components/ui";
import { CitySelect, CountrySelect } from "@/components/reference";
import { formatDate } from "@/lib/format";
import type { HotelSearchValues } from "./types";

function dateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(value: string, days: number): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function initialDates() {
  const checkIn = new Date();
  checkIn.setDate(checkIn.getDate() + 14);
  const checkInValue = dateString(checkIn);
  return { checkIn: checkInValue, checkOut: addDays(checkInValue, 3) };
}

export function HotelSearchForm({ initialValues = {} }: { initialValues?: HotelSearchValues }) {
  const router = useRouter();
  const [locationType, setLocationType] = useState<"city" | "country">(initialValues.countryId ? "country" : "city");
  const [cityId, setCityId] = useState(initialValues.cityId ?? "");
  const [countryId, setCountryId] = useState(initialValues.countryId ?? "");
  const [dates] = useState(initialDates);
  const [checkIn, setCheckIn] = useState(initialValues.checkIn ?? dates.checkIn);
  const [checkOut, setCheckOut] = useState(initialValues.checkOut ?? dates.checkOut);
  const [guests, setGuests] = useState(String(initialValues.guests ?? 2));
  const [rooms, setRooms] = useState(String(initialValues.rooms ?? 1));
  const [error, setError] = useState<string | null>(null);
  const today = dateString(new Date());

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const locationId = locationType === "city" ? cityId : countryId;
    if (!locationId) return setError(`Choose a ${locationType} to search.`);
    if (!checkIn || !checkOut) return setError("Choose check-in and check-out dates.");
    if (checkIn < today) return setError("Check-in cannot be in the past.");
    if (checkOut <= checkIn) return setError("Check-out must be after check-in.");

    const guestCount = Number(guests);
    const roomCount = Number(rooms);
    if (!Number.isInteger(guestCount) || guestCount < 1) return setError("Guests must be at least 1.");
    if (!Number.isInteger(roomCount) || roomCount < 1) return setError("Rooms must be at least 1.");

    const query = new URLSearchParams({
      [locationType === "city" ? "cityId" : "countryId"]: locationId,
      checkIn,
      checkOut,
      guests: String(guestCount),
      rooms: String(roomCount),
    });
    router.push(`/hotels?${query.toString()}`);
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6" aria-labelledby="hotel-search-heading">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-accent">Find your stay</p>
          <h2 id="hotel-search-heading" className="mt-1 text-xl font-extrabold sm:text-2xl">Where would you like to stay?</h2>
        </div>
        <div className="flex gap-2" role="radiogroup" aria-label="Search destination by">
          {(["city", "country"] as const).map((type) => (
            <button
              key={type}
              type="button"
              role="radio"
              aria-checked={locationType === type}
              onClick={() => {
                setLocationType(type);
                setCityId("");
                setCountryId("");
              }}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${locationType === type ? "border-primary bg-primary-soft text-primary" : "border-border text-muted hover:text-foreground"}`}
            >
              By {type}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1.4fr_1.4fr_0.8fr_0.8fr]">
          {locationType === "city" ? (
            <div className="lg:col-span-1"><CitySelect name="cityId" label="Destination city" value={cityId} onChange={setCityId} /></div>
          ) : (
            <div className="lg:col-span-1"><CountrySelect name="countryId" label="Destination country" value={countryId} onChange={setCountryId} /></div>
          )}
          <div className="space-y-1">
            <label htmlFor="hotel-check-in" className="block text-sm font-semibold">Check-in</label>
            <Input id="hotel-check-in" name="checkIn" type="date" min={today} value={checkIn}
              onChange={(event) => {
                const nextDate = event.target.value;
                setCheckIn(nextDate);
                if (nextDate && checkOut <= nextDate) setCheckOut(addDays(nextDate, 1));
              }} />
          </div>
          <div className="space-y-1">
            <label htmlFor="hotel-check-out" className="block text-sm font-semibold">Check-out</label>
            <Input id="hotel-check-out" name="checkOut" type="date" min={checkIn || today} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} />
          </div>
          <div className="space-y-1">
            <label htmlFor="hotel-guests" className="block text-sm font-semibold">Guests</label>
            <Input id="hotel-guests" name="guests" type="number" min={1} max={30} value={guests} onChange={(event) => setGuests(event.target.value)} />
          </div>
          <div className="space-y-1">
            <label htmlFor="hotel-rooms" className="block text-sm font-semibold">Rooms</label>
            <Input id="hotel-rooms" name="rooms" type="number" min={1} max={10} value={rooms} onChange={(event) => setRooms(event.target.value)} />
          </div>
        </div>

        {checkIn && checkOut && checkOut > checkIn && (
          <p className="flex flex-wrap items-center gap-2 rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-semibold text-primary">
            <Icon name="calendar" className="h-4 w-4" />
            {formatDate(checkIn)} <span aria-hidden="true">→</span> {formatDate(checkOut)}
          </p>
        )}
        {error && <p role="alert" className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">{error}</p>}
        <div className="flex justify-end">
          <Button type="submit" variant="accent" size="lg"><Icon name="search" />Search hotels</Button>
        </div>
      </form>
    </section>
  );
}
