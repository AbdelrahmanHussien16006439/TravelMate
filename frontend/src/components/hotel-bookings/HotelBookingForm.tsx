"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api/client";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { Badge, Button, Card, EmptyState, ErrorState, FormErrors, FormField, Icon, Input } from "@/components/ui";
import type { AvailableHotelRoom, HotelHold, HotelRoomSelection } from "./booking-types";

interface HotelBookingFormProps {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  availableRooms: AvailableHotelRoom[];
  selectedRoomIds: string[];
}

interface RoomOccupants {
  roomId: string;
  adults: number;
  childrenAges: Array<number | "">;
}

function matchingError(error: unknown, includes: string[]): string | undefined {
  if (!error) return undefined;
  const messages = error instanceof ApiError ? error.messages : error instanceof Error ? [error.message] : [];
  return messages.find((message) => includes.some((field) => message.toLowerCase().includes(field)));
}

function roomIndex(message: string): number | undefined {
  const match = message.match(/rooms?\.(\d+)/i);
  return match ? Number(match[1]) : undefined;
}

function roomFieldError(error: unknown, index: number, field: "adults" | "childrenAges"): string | undefined {
  const messages = error instanceof ApiError ? error.messages : error instanceof Error ? [error.message] : [];
  return messages.find((message) => roomIndex(message) === index && message.toLowerCase().includes(field.toLowerCase()));
}

function roomOtherError(error: unknown, index: number): string | undefined {
  const messages = error instanceof ApiError ? error.messages : error instanceof Error ? [error.message] : [];
  return messages.find((message) => {
    const messageRoomIndex = roomIndex(message);
    if (messageRoomIndex !== index) return false;
    const lowerMessage = message.toLowerCase();
    return !lowerMessage.includes("adult") && !lowerMessage.includes("childrenages");
  });
}

function topLevelError(error: unknown): ApiError | null {
  if (!(error instanceof Error)) return null;
  if (error instanceof ApiError && error.status === 409) return null;

  const messages = error instanceof ApiError ? error.messages : [error.message];
  const globalMessages = messages.filter((message) => {
    const isRoomMessage = roomIndex(message) !== undefined;
    const isGuestFieldMessage = /adult|child|childrenages|age|maximum occupancy|room .* exceeds/i.test(message);
    return !isRoomMessage && !isGuestFieldMessage;
  });

  return globalMessages.length > 0 ? new ApiError(error instanceof ApiError ? error.status : 400, globalMessages) : null;
}

function HoldTimer({ expiresAt }: { expiresAt: string }) {
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));

  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [expiresAt]);

  const minutes = Math.floor(secondsLeft / 60).toString().padStart(2, "0");
  const seconds = (secondsLeft % 60).toString().padStart(2, "0");

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-warning/30 bg-warning-soft p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <Icon name="calendar" className="h-5 w-5 text-warning" />
        <div>
          <p className="font-semibold">Room hold expires at {formatDateTime(expiresAt)}</p>
          <p className="text-sm text-muted">Continue with the next booking step before the hold expires.</p>
        </div>
      </div>
      <p className="font-mono text-2xl font-bold text-warning" aria-live="polite">{secondsLeft > 0 ? `${minutes}:${seconds}` : "Expired"}</p>
    </div>
  );
}

export function HotelBookingForm({ hotelId, checkIn, checkOut, nights, availableRooms, selectedRoomIds }: HotelBookingFormProps) {
  const [occupants, setOccupants] = useState<RoomOccupants[]>(() =>
    availableRooms
      .filter((room) => selectedRoomIds.includes(room._id))
      .map((room, index) => ({ roomId: room._id, adults: index === 0 ? 1 : 0, childrenAges: [] })),
  );
  const [requestError, setRequestError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [hold, setHold] = useState<HotelHold | null>(null);

  const selectedRooms = useMemo(
    () => occupants.flatMap((selection) => {
      const room = availableRooms.find((availableRoom) => availableRoom._id === selection.roomId);
      return room ? [{ ...room, ...selection }] : [];
    }),
    [availableRooms, occupants],
  );
  const totalPrice = selectedRooms.reduce((total, room) => total + room.pricePerNight * nights, 0);
  const isConflict = requestError instanceof ApiError && requestError.status === 409;
  const formError = topLevelError(requestError);
  const messages = requestError instanceof ApiError ? requestError.messages : requestError instanceof Error ? [requestError.message] : [];
  const adultError = messages.find((message) => /adult/i.test(message) && roomIndex(message) === undefined);
  const childError = matchingError(requestError, ["childrenages", "child age", "age"]);
  const occupancyError = messages.find((message) => /maximum occupancy|room .* exceeds/i.test(message) && roomIndex(message) === undefined);
  const availabilityHref = `/hotels/${hotelId}?${new URLSearchParams({ checkIn, checkOut }).toString()}`;

  function toggleRoom(roomId: string, checked: boolean) {
    setRequestError(null);
    setOccupants((current) => {
      if (checked) {
        const firstRoom = current.length === 0;
        return [...current, { roomId, adults: firstRoom ? 1 : 0, childrenAges: [] }];
      }
      return current.filter((room) => room.roomId !== roomId);
    });
  }

  function updateRoom(roomId: string, update: Partial<RoomOccupants>) {
    setRequestError(null);
    setOccupants((current) => current.map((room) => room.roomId === roomId ? { ...room, ...update } : room));
  }

  function updateChildAge(roomId: string, childIndex: number, age: string) {
    const room = occupants.find((selectedRoom) => selectedRoom.roomId === roomId);
    if (!room) return;
    const childrenAges = [...room.childrenAges];
    childrenAges[childIndex] = age === "" ? "" : Number(age);
    updateRoom(roomId, { childrenAges });
  }

  async function submitHold(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError(null);

    if (selectedRooms.length === 0) {
      setRequestError(new Error("Select at least one room to continue."));
      return;
    }

    const hasIncompleteAge = selectedRooms.some((room) => room.childrenAges.some((age) => age === "" || !Number.isInteger(age) || age < 0 || age > 17));
    if (hasIncompleteAge) {
      setRequestError(new Error("Enter a whole-number age from 0 through 17 for every child."));
      return;
    }

    setSubmitting(true);
    try {
      const rooms: HotelRoomSelection[] = selectedRooms.map((room) => ({
        roomId: room._id,
        adults: room.adults,
        childrenAges: room.childrenAges as number[],
      }));
      const result = await api.post<HotelHold>("/hotel-bookings", { hotelId, checkIn, checkOut, rooms });
      setHold(result);
    } catch (error) {
      setRequestError(error);
    } finally {
      setSubmitting(false);
    }
  }

  if (availableRooms.length === 0) {
    return <EmptyState title="No rooms available" message="There are no rooms available for these dates. Return to the hotel page to choose different dates." icon="hotel" action={<Link href={availabilityHref} className="font-semibold text-primary">Back to hotel details</Link>} />;
  }

  if (hold) {
    return (
      <div className="space-y-5">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-success">Rooms held</p>
              <h2 className="mt-1 text-xl font-bold">Your rooms are reserved for checkout</h2>
            </div>
            <Badge tone="yellow">Pending payment</Badge>
          </div>
          <p className="text-sm text-muted">
            {hold.hotelName} · {formatDate(checkIn)} to {formatDate(checkOut)}
          </p>
          <ul className="divide-y divide-border">
            {hold.rooms.map((room) => (
              <li key={room.roomId} className="flex justify-between gap-3 py-3 text-sm">
                <span>
                  {room.roomName} · {room.adults} adult{room.adults === 1 ? "" : "s"}
                  {room.children.length > 0 && ` · ${room.children.length} child${room.children.length === 1 ? "" : "ren"}`}
                </span>
                <span className="shrink-0 font-semibold">{formatMoney(room.pricePerNight * hold.nights)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-border pt-4 font-bold">
            <span>Total for {hold.nights} night{hold.nights === 1 ? "" : "s"}</span>
            <span>{formatMoney(hold.totalPrice)}</span>
          </div>
        </Card>
        <HoldTimer expiresAt={hold.holdExpiresAt} />
        {/* TODO: PolicyAcceptance + StripeCheckout from Member 4 */}
        <Card>
          <h2 className="font-bold">Next step</h2>
          <p className="mt-1 text-sm text-muted">Your rooms are held. Policy acceptance and payment will continue here.</p>
        </Card>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submitHold} className="space-y-6">
      {formError && <FormErrors error={formError} />}
      {isConflict && (
        <ErrorState title="Room availability changed" message="These rooms are no longer available for your dates. Please choose other rooms." action={<Link href={availabilityHref} className="font-semibold text-primary">Return to the hotel page</Link>} />
      )}

      <div className="space-y-4">
        {availableRooms.map((room) => {
          const roomIndexValue = selectedRooms.findIndex((selectedRoom) => selectedRoom._id === room._id);
          const selected = occupants.find((selection) => selection.roomId === room._id);
          const guestCount = selected ? selected.adults + selected.childrenAges.length : 0;
          const indexedRoomError = roomIndexValue >= 0 ? roomOtherError(requestError, roomIndexValue) : undefined;
          return (
            <Card key={room._id} className="p-4 sm:p-6">
              <div className="flex items-start gap-3">
                <input id={`room-${room._id}`} type="checkbox" checked={Boolean(selected)} onChange={(event) => toggleRoom(room._id, event.target.checked)} className="mt-1 h-5 w-5 rounded accent-primary" />
                <div className="min-w-0 flex-1">
                  <label htmlFor={`room-${room._id}`} className="cursor-pointer font-bold">{room.name}</label>
                  <p className="mt-1 text-sm text-muted">{room.type} · {room.beds} bed{room.beds === 1 ? "" : "s"} · Up to {room.maxOccupancy} guests</p>
                  <p className="mt-2 text-sm font-semibold text-primary">{formatMoney(room.pricePerNight * nights)} total · {formatMoney(room.pricePerNight)} per night</p>
                </div>
                {selected && <Badge tone="green">Selected</Badge>}
              </div>

              {selected && (
                <div className="mt-5 space-y-4 border-t border-border pt-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Adults in this room" htmlFor={`adults-${room._id}`} required error={roomFieldError(requestError, roomIndexValue, "adults")} hint="At least one adult is required across the reservation.">
                      <Input id={`adults-${room._id}`} type="number" min={0} max={room.maxOccupancy} step={1} required value={selected.adults} onChange={(event) => updateRoom(room._id, { adults: Number(event.target.value) })} />
                    </FormField>
                    <div className="flex items-end"><Button type="button" variant="secondary" disabled={guestCount >= room.maxOccupancy} onClick={() => updateRoom(room._id, { childrenAges: [...selected.childrenAges, ""] })}>Add child</Button></div>
                  </div>
                  {selected.childrenAges.map((age, index) => {
                    const firstRoomWithChildren = selectedRooms.findIndex((selectedRoom) => selectedRoom.childrenAges.length > 0);
                    const isFirstChildField = roomIndexValue === firstRoomWithChildren && index === 0;
                    const ageError = roomFieldError(requestError, roomIndexValue, "childrenAges") ?? (isFirstChildField ? childError : undefined);
                    return (
                      <div key={`${room._id}-child-${index}`} className="flex items-end gap-3">
                        <FormField
                          label={`Child ${index + 1} age`}
                          htmlFor={`child-${room._id}-${index}`}
                          required
                          error={ageError}
                          hint="Age must be from 0 through 17."
                          className="flex-1"
                        >
                          <Input
                            id={`child-${room._id}-${index}`}
                            type="number"
                            min={0}
                            max={17}
                            step={1}
                            required
                            value={age}
                            onChange={(event) => updateChildAge(room._id, index, event.target.value)}
                          />
                        </FormField>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => updateRoom(room._id, { childrenAges: selected.childrenAges.filter((_, childIndex) => childIndex !== index) })}
                        >
                          Remove
                        </Button>
                      </div>
                    );
                  })}
                  {indexedRoomError && <p className="text-sm text-danger">{indexedRoomError}</p>}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {(adultError || occupancyError) && (
        <div className="space-y-1" role="alert">
          {adultError && <p className="text-sm text-danger">{adultError}</p>}
          {occupancyError && <p className="text-sm text-danger">{occupancyError}</p>}
        </div>
      )}

      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted">{selectedRooms.length} room{selectedRooms.length === 1 ? "" : "s"} · {nights} night{nights === 1 ? "" : "s"}</p>
            <p className="mt-1 text-2xl font-extrabold">{formatMoney(totalPrice)}</p>
          </div>
          <Button type="submit" variant="accent" loading={submitting}>{submitting ? "Holding rooms..." : "Hold rooms"}</Button>
        </div>
      </Card>
      <p className="text-xs text-muted">Room prices are checked again when you request the hold. The backend is the final authority on availability and occupancy.</p>
    </form>
  );
}
