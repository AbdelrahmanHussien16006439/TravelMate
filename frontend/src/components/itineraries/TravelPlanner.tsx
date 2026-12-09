"use client";

import { useState } from "react";
import { AirportSelect } from "@/components/reference";
import { HotelCard } from "@/components/hotels";
import type { HotelSearchResult } from "@/components/hotels/types";
import { FlightCard } from "@/components/flights/FlightCard";
import type { FlightSummary } from "@/components/flights/types";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  FormErrors,
  FormField,
  Input,
  Select,
  fieldError,
} from "@/components/ui";
import { api } from "@/lib/api/client";
import type { Itinerary } from "./types";

interface PageResults<T> {
  data: T[];
  page: number;
  totalPages: number;
  total: number;
}

interface RoundTripResults {
  outbound: FlightSummary[];
  return: FlightSummary[];
  page: number;
  totalPages: number;
  total: number;
}

type FlightResults = PageResults<FlightSummary> | RoundTripResults;

export function TravelPlanner({ itinerary }: { itinerary: Itinerary }) {
  const [groupIndex, setGroupIndex] = useState("0");
  const [guests, setGuests] = useState("2");
  const [rooms, setRooms] = useState("1");
  const [originAirportId, setOriginAirportId] = useState("");
  const [hotelResults, setHotelResults] = useState<PageResults<HotelSearchResult> | null>(null);
  const [flightResults, setFlightResults] = useState<FlightResults | null>(null);
  const [hotelError, setHotelError] = useState<unknown>(null);
  const [flightError, setFlightError] = useState<unknown>(null);
  const [hotelLoading, setHotelLoading] = useState(false);
  const [flightLoading, setFlightLoading] = useState(false);
  const [hotelPage, setHotelPage] = useState(1);

  async function searchHotels(page = 1) {
    setHotelLoading(true);
    setHotelError(null);
    setHotelPage(page);

    try {
      const results = await api.get<PageResults<HotelSearchResult>>(
        `/itineraries/${itinerary._id}/hotels`,
        {
          query: {
            groupIndex: Number(groupIndex),
            guests: Number(guests),
            rooms: Number(rooms),
            page,
          },
        },
      );
      setHotelResults(results);
    } catch (cause) {
      setHotelError(cause);
      setHotelResults(null);
    } finally {
      setHotelLoading(false);
    }
  }

  async function searchFlights(page = 1) {
    setFlightLoading(true);
    setFlightError(null);

    try {
      const results = await api.get<FlightResults>(
        `/itineraries/${itinerary._id}/flights`,
        {
          query: {
            originAirportId,
            tripType: "one_way",
            page,
          },
        },
      );
      setFlightResults(results);
    } catch (cause) {
      setFlightError(cause);
      setFlightResults(null);
    } finally {
      setFlightLoading(false);
    }
  }

  const outboundFlights = flightResults
    ? "outbound" in flightResults
      ? flightResults.outbound
      : flightResults.data
    : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="mb-5">
          <h2 className="text-xl font-bold">Stays for a city group</h2>
          <p className="text-sm text-muted">
            Dates and destination are taken from the selected group in your itinerary.
          </p>
        </div>
        {itinerary.cityGroups.length === 0 ? (
          <EmptyState
            title="Add itinerary days to search stays"
            message="A city group is formed from consecutive days in the same city."
            icon="hotel"
          />
        ) : (
          <>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void searchHotels();
              }}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
            >
              <FormField
                label="City group"
                htmlFor="hotel-group"
                error={fieldError(hotelError, "groupIndex")}
              >
                <Select
                  id="hotel-group"
                  value={groupIndex}
                  onChange={(event) => setGroupIndex(event.target.value)}
                >
                  {itinerary.cityGroups.map((group, index) => (
                    <option key={`${group.fromDay}-${index}`} value={index}>
                      {cityName(group.cityId)} · {group.fromDay === group.toDay ? `Day ${group.fromDay}` : `Days ${group.fromDay}–${group.toDay}`}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Guests" htmlFor="hotel-guests">
                <Input
                  id="hotel-guests"
                  type="number"
                  min="1"
                  value={guests}
                  onChange={(event) => setGuests(event.target.value)}
                  aria-invalid={Boolean(fieldError(hotelError, "guests"))}
                  required
                />
                {fieldError(hotelError, "guests") && (
                  <p className="text-sm text-danger">{fieldError(hotelError, "guests")}</p>
                )}
              </FormField>
              <FormField label="Rooms" htmlFor="hotel-rooms">
                <Input
                  id="hotel-rooms"
                  type="number"
                  min="1"
                  value={rooms}
                  onChange={(event) => setRooms(event.target.value)}
                  aria-invalid={Boolean(fieldError(hotelError, "rooms"))}
                  required
                />
                {fieldError(hotelError, "rooms") && (
                  <p className="text-sm text-danger">{fieldError(hotelError, "rooms")}</p>
                )}
              </FormField>
              <Button type="submit" variant="accent" loading={hotelLoading}>
                Search hotels
              </Button>
            </form>
            <FormErrors
              error={hotelError}
              fields={["groupIndex", "guests", "rooms"]}
            />
            {hotelLoading ? (
              <p role="status" className="mt-5 text-sm text-muted">Searching hotels...</p>
            ) : hotelError ? (
              <ErrorState
                title="Hotel search failed"
                message={messageOf(hotelError)}
                action={
                  <Button
                    type="button"
                    variant="secondary"
                  onClick={() => void searchHotels(hotelPage)}
                  >
                    Try again
                  </Button>
                }
              />
            ) : hotelResults ? (
              <div className="mt-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">Available stays</h3>
                  <Badge tone="blue">{resultLabel(hotelResults.total)}</Badge>
                </div>
                {hotelResults.data.length ? (
                  <>
                    <div className="space-y-4">
                      {hotelResults.data.map((hotel) => {
                        const group = itinerary.cityGroups[Number(groupIndex)];
                        const firstDate = itinerary.days[group.fromDay - 1]?.date;
                        const lastDate = itinerary.days[group.toDay - 1]?.date;
                        const checkIn = firstDate?.slice(0, 10);
                        const checkOut = lastDate
                          ? addCalendarDays(lastDate.slice(0, 10), 1)
                          : undefined;
                        const hotelId = hotel._id ?? hotel.id;
                        const bookingQuery = new URLSearchParams({
                          hotelId: hotelId ?? "",
                          checkIn: checkIn ?? "",
                          checkOut: checkOut ?? "",
                        });
                        return (
                          <div key={hotelId} className="space-y-2">
                            <HotelCard
                              hotel={hotel}
                              checkIn={checkIn}
                              checkOut={checkOut}
                            />
                            {hotelId && (
                              <div className="flex justify-end">
                                <ButtonLink
                                  href={`/book/hotel?${bookingQuery.toString()}`}
                                  variant="accent"
                                  size="sm"
                                >
                                  Continue to hotel booking
                                </ButtonLink>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <ResultPagination
                      page={hotelResults.page}
                      totalPages={hotelResults.totalPages}
                      loading={hotelLoading}
                      onPage={(page) => {
                        void searchHotels(page);
                      }}
                    />
                  </>
                ) : (
                  <EmptyState
                    title="No hotels found"
                    message="Try a different city group or adjust the guest and room counts."
                    icon="hotel"
                  />
                )}
              </div>
            ) : (
              <EmptyState
                title="Search this city group"
                message="Choose how many guests and rooms you need to see available hotels."
                icon="hotel"
              />
            )}
          </>
        )}
      </Card>

      <Card>
        <div className="mb-5">
          <h2 className="text-xl font-bold">Flights to your first city</h2>
          <p className="text-sm text-muted">
            Choose a departure airport. The destination and travel date come from your first day.
          </p>
        </div>
        {itinerary.days.length === 0 ? (
          <EmptyState
            title="Add a first day to plan flights"
            message="Your first day's city determines the destination airport."
            icon="plane"
          />
        ) : (
          <>
            <form
              noValidate
              id="flight-search-form"
              onSubmit={(event) => {
                event.preventDefault();
                void searchFlights();
              }}
              className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
            >
              <AirportSelect
                name="originAirportId"
                label="Departing airport"
                value={originAirportId}
                onChange={setOriginAirportId}
                error={fieldError(flightError, "originAirportId")}
              />
              <Button type="submit" variant="accent" loading={flightLoading}>
                Search flights
              </Button>
            </form>
            <FormErrors error={flightError} fields={["originAirportId"]} />
            {flightLoading ? (
              <p role="status" className="mt-5 text-sm text-muted">Searching flights...</p>
            ) : flightError ? (
              <ErrorState
                title="Flight search failed"
                message={messageOf(flightError)}
                action={
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void searchFlights(1)}
                  >
                    Try again
                  </Button>
                }
              />
            ) : flightResults ? (
              <div className="mt-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">Outbound flights</h3>
                  <Badge tone="blue">{resultLabel(flightResults.total)}</Badge>
                </div>
                {outboundFlights.length ? (
                  <>
                    <div className="space-y-4">
                      {outboundFlights.map((flight) => {
                        const cheapestCabin = [...flight.cabins].sort(
                          (first, second) => first.price - second.price,
                        )[0];
                        const bookingQuery = new URLSearchParams({
                          outbound: `${flight.id}:${cheapestCabin?.id ?? ""}`,
                          adults: "1",
                          children: "0",
                          infants: "0",
                        });

                        return (
                          <div key={flight.id} className="space-y-2">
                            <FlightCard
                              flight={flight}
                              searchParams={{
                                adults: "1",
                                children: "0",
                                infants: "0",
                              }}
                            />
                            {cheapestCabin && (
                              <div className="flex justify-end">
                                <ButtonLink
                                  href={`/book/flight?${bookingQuery.toString()}`}
                                  variant="accent"
                                  size="sm"
                                >
                                  Book lowest fare
                                </ButtonLink>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <ResultPagination
                      page={flightResults.page}
                      totalPages={flightResults.totalPages}
                      loading={flightLoading}
                      onPage={(page) => {
                        void searchFlights(page);
                      }}
                    />
                  </>
                ) : (
                  <EmptyState
                    title="No flights found"
                    message="No flights match your first day and selected origin. Try another airport."
                    icon="plane"
                  />
                )}
              </div>
            ) : (
              <EmptyState
                title="Search flights to your itinerary"
                message="Select your departure airport to find flights arriving near your first day."
                icon="plane"
              />
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function ResultPagination({
  page,
  totalPages,
  loading,
  onPage,
}: {
  page: number;
  totalPages: number;
  loading: boolean;
  onPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Search results pages" className="flex items-center justify-between gap-3">
      <Button
        type="button"
        variant="secondary"
        disabled={loading || page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Previous
      </Button>
      <span className="text-sm text-muted">Page {page} of {totalPages}</span>
      <Button
        type="button"
        variant="secondary"
        disabled={loading || page >= totalPages}
        onClick={() => onPage(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}

function cityName(city: Itinerary["cityGroups"][number]["cityId"]): string {
  return typeof city === "string" ? city : city.name;
}

function resultLabel(total: number): string {
  return `${total} ${total === 1 ? "result" : "results"}`;
}

function addCalendarDays(value: string, count: number): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Please try again.";
}
