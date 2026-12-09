"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Card, FormErrors, FormField, Input, fieldError } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";
import type { FlightDetails, FlightCabin } from "../types";

interface CabinDraft extends FlightCabin {
  priceInput: string;
  seatsInput: string;
}

function localInput(value: string): string {
  return value.slice(0, 16);
}

export function FlightEditForm({ flight }: { flight: FlightDetails }) {
  const router = useRouter();
  const toast = useToast();
  const [departureTime, setDepartureTime] = useState(localInput(flight.departureTimeLocal));
  const [arrivalTime, setArrivalTime] = useState(localInput(flight.arrivalTimeLocal));
  const [scheduleError, setScheduleError] = useState<unknown>(null);
  const [scheduleBusy, setScheduleBusy] = useState(false);
  const [cabinError, setCabinError] = useState<Record<string, unknown>>({});
  const [busyCabin, setBusyCabin] = useState<string | null>(null);
  const [cabins, setCabins] = useState<CabinDraft[]>(flight.cabins.map((cabin) => ({
    ...cabin,
    priceInput: String(cabin.price),
    seatsInput: "",
  })));

  async function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setScheduleError(null);
    setScheduleBusy(true);
    try {
      await api.patch(`/flights/${flight.id}`, { departureTime, arrivalTime });
      toast.success(`Schedule for ${flight.flightNumber} updated`);
      router.refresh();
    } catch (cause) {
      setScheduleError(cause);
    } finally {
      setScheduleBusy(false);
    }
  }

  async function saveCabin(cabin: CabinDraft) {
    setCabinError((current) => ({ ...current, [cabin.id]: null }));
    setBusyCabin(cabin.id);
    const body: { price: number; totalSeats?: number } = { price: Number(cabin.priceInput) };
    if (cabin.seatsInput.trim()) body.totalSeats = Number(cabin.seatsInput);
    try {
      await api.patch(`/flights/${flight.id}/cabins/${cabin.id}`, body);
      setCabins((current) => current.map((item) => item.id === cabin.id ? { ...item, seatsInput: "" } : item));
      const cabinName = cabin.cabinClass.replace(/_/g, " ");
      toast.success(`${cabinName.charAt(0).toUpperCase()}${cabinName.slice(1)} cabin updated`);
      router.refresh();
    } catch (cause) {
      setCabinError((current) => ({ ...current, [cabin.id]: cause }));
    } finally {
      setBusyCabin(null);
    }
  }

  function updateCabin(id: string, field: "priceInput" | "seatsInput", value: string) {
    setCabins((current) => current.map((cabin) => cabin.id === id ? { ...cabin, [field]: value } : cabin));
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-bold">Schedule</h2>
        <p className="mt-1 text-sm text-muted">Times are entered in each airport&apos;s local time. Airport changes are managed separately and may be locked after bookings.</p>
        <form onSubmit={saveSchedule} noValidate className="mt-5 space-y-4">
          <FormErrors error={scheduleError} fields={["departureTime", "arrivalTime"]} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={`Departure · ${flight.departureAirport.iataCode}`} htmlFor="edit-flight-departure-time" required error={fieldError(scheduleError, "departureTime")}>
              <Input id="edit-flight-departure-time" type="datetime-local" value={departureTime} required onChange={(event) => setDepartureTime(event.target.value)} />
            </FormField>
            <FormField label={`Arrival · ${flight.arrivalAirport.iataCode}`} htmlFor="edit-flight-arrival-time" required error={fieldError(scheduleError, "arrivalTime")}>
              <Input id="edit-flight-arrival-time" type="datetime-local" value={arrivalTime} required onChange={(event) => setArrivalTime(event.target.value)} />
            </FormField>
          </div>
          <div className="flex justify-end"><Button type="submit" variant="accent" loading={scheduleBusy}>Save schedule</Button></div>
        </form>
      </Card>

      <section aria-label="Cabin fares" className="space-y-4">
        <div><p className="text-xs font-bold uppercase tracking-wider text-accent">Cabins</p><h2 className="mt-1 text-2xl font-extrabold">Price and seat availability</h2></div>
        {cabins.length ? cabins.map((cabin) => {
          const error = cabinError[cabin.id];
          return (
            <Card key={cabin.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h3 className="text-lg font-bold">{cabin.cabinClass.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}</h3><p className="mt-1 text-sm text-muted">Currently {cabin.seatsRemaining} seat{cabin.seatsRemaining === 1 ? "" : "s"} left · {cabin.freeBags} free bag{cabin.freeBags === 1 ? "" : "s"} · {cabin.maxBagWeightKg} kg max per bag</p></div>
              </div>
              <form onSubmit={(event) => { event.preventDefault(); void saveCabin(cabin); }} noValidate className="mt-5 space-y-4">
                <FormErrors error={error} fields={["price", "totalSeats"]} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Price" htmlFor={`edit-cabin-${cabin.id}-price`} required error={fieldError(error, "price")}>
                    <Input id={`edit-cabin-${cabin.id}-price`} type="number" min="0.01" step="0.01" value={cabin.priceInput} onChange={(event) => updateCabin(cabin.id, "priceInput", event.target.value)} />
                    <p className="text-xs text-muted">Price changes do not affect existing bookings.</p>
                  </FormField>
                  <FormField label="New total seat count" htmlFor={`edit-cabin-${cabin.id}-seats`} hint="Leave blank to keep the current total seats." error={fieldError(error, "totalSeats")}>
                    <Input id={`edit-cabin-${cabin.id}-seats`} type="number" min="1" step="1" placeholder="No change" value={cabin.seatsInput} onChange={(event) => updateCabin(cabin.id, "seatsInput", event.target.value)} />
                    <p className="text-xs text-muted">The new count must be at least the seats already booked and held.</p>
                  </FormField>
                </div>
                <div className="flex justify-end"><Button type="submit" variant="secondary" loading={busyCabin === cabin.id}>Save cabin</Button></div>
              </form>
            </Card>
          );
        }) : <Card><p className="text-sm text-muted">This flight has no cabins.</p></Card>}
      </section>
    </div>
  );
}
