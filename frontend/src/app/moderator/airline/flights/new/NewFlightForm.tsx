"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AirportField } from "@/components/flights/AirportField";
import { Button, Card, FormErrors, FormField, Input, Select, fieldError } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";

const CABIN_CLASSES = [
  { value: "economy", label: "Economy" },
  { value: "premium_economy", label: "Premium economy" },
  { value: "business", label: "Business" },
  { value: "first", label: "First" },
] as const;

interface CabinDraft {
  cabinClass: string;
  price: string;
  totalSeats: string;
  freeBags: string;
  maxBagWeightKg: string;
}

interface CreatedFlight {
  _id?: string;
  id?: string;
}

const blankCabin = (cabinClass = "economy"): CabinDraft => ({
  cabinClass,
  price: "",
  totalSeats: "",
  freeBags: "0",
  maxBagWeightKg: "",
});

export function NewFlightForm() {
  const router = useRouter();
  const toast = useToast();
  const [flightNumber, setFlightNumber] = useState("");
  const [departureAirportId, setDepartureAirportId] = useState("");
  const [arrivalAirportId, setArrivalAirportId] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [cabins, setCabins] = useState<CabinDraft[]>([blankCabin()]);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [createdFlightId, setCreatedFlightId] = useState<string | null>(null);
  const [completedCabins, setCompletedCabins] = useState(0);
  const locked = createdFlightId !== null;

  function updateCabin(index: number, field: keyof CabinDraft, value: string) {
    setCabins((current) => current.map((cabin, row) => row === index ? { ...cabin, [field]: value } : cabin));
  }

  function addCabin() {
    const used = new Set(cabins.map((cabin) => cabin.cabinClass));
    const next = CABIN_CLASSES.find((cabin) => !used.has(cabin.value));
    if (next) setCabins((current) => [...current, blankCabin(next.value)]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!cabins.length) {
      setError(new Error("Add at least one cabin before creating the flight."));
      return;
    }
    if (new Set(cabins.map((cabin) => cabin.cabinClass)).size !== cabins.length) {
      setError(new Error("Each cabin class can only be added once per flight."));
      return;
    }

    setBusy(true);
    try {
      let flightId = createdFlightId;
      if (!flightId) {
        const created = await api.post<CreatedFlight>("/flights", {
          flightNumber: flightNumber.trim().toUpperCase(),
          departureAirportId,
          departureTime,
          arrivalAirportId,
          arrivalTime,
        });
        flightId = created._id ?? created.id ?? null;
        if (!flightId) throw new Error("The flight was created but the server did not return its ID.");
        setCreatedFlightId(flightId);
      }

      for (let index = completedCabins; index < cabins.length; index += 1) {
        const cabin = cabins[index];
        await api.post(`/flights/${flightId}/cabins`, {
          cabinClass: cabin.cabinClass,
          price: Number(cabin.price),
          totalSeats: Number(cabin.totalSeats),
          freeBags: Number(cabin.freeBags),
          maxBagWeightKg: Number(cabin.maxBagWeightKg),
        });
        setCompletedCabins(index + 1);
      }

      toast.success(`Flight ${flightNumber.trim().toUpperCase()} created`);
      router.push("/moderator/airline/flights");
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  const fieldNames = ["flightNumber", "departureAirportId", "departureTime", "arrivalAirportId", "arrivalTime", "cabinClass", "price", "totalSeats", "freeBags", "maxBagWeightKg"];

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <Card>
        <h2 className="text-xl font-bold">Route and schedule</h2>
        {locked && <p className="mt-2 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">Flight {createdFlightId} already exists. Finish adding the remaining cabins below.</p>}
        <div className="mt-5 space-y-4">
          <FormErrors error={error} fields={fieldNames} />
          <FormField label="Flight number" htmlFor="new-flight-number" required hint="Letters, numbers and hyphens, up to 20 characters." error={fieldError(error, "flightNumber")}>
            <Input id="new-flight-number" value={flightNumber} maxLength={20} required disabled={locked} onChange={(event) => setFlightNumber(event.target.value.toUpperCase())} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <AirportField id="new-flight-departure-airport" label="Departure airport" value={departureAirportId} onChange={setDepartureAirportId} excludeAirportId={arrivalAirportId} required disabled={locked} fieldErrorMessage={fieldError(error, "departureAirportId")} />
            <AirportField id="new-flight-arrival-airport" label="Arrival airport" value={arrivalAirportId} onChange={setArrivalAirportId} excludeAirportId={departureAirportId} required disabled={locked} fieldErrorMessage={fieldError(error, "arrivalAirportId")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Departure date and time" htmlFor="new-flight-departure-time" required hint="Enter the local time at the departure airport." error={fieldError(error, "departureTime")}>
              <Input id="new-flight-departure-time" type="datetime-local" value={departureTime} required disabled={locked} onChange={(event) => setDepartureTime(event.target.value)} />
            </FormField>
            <FormField label="Arrival date and time" htmlFor="new-flight-arrival-time" required hint="Enter the local time at the arrival airport." error={fieldError(error, "arrivalTime")}>
              <Input id="new-flight-arrival-time" type="datetime-local" value={arrivalTime} required disabled={locked} onChange={(event) => setArrivalTime(event.target.value)} />
            </FormField>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-xl font-bold">Cabin fares</h2><p className="mt-1 text-sm text-muted">Each cabin class can be added once. The backend checks prices, seat counts and baggage values.</p></div>
          <Button type="button" variant="secondary" disabled={locked || cabins.length >= CABIN_CLASSES.length} onClick={addCabin}>Add cabin</Button>
        </div>
        <div className="mt-5 space-y-4">
          {cabins.map((cabin, index) => {
            const usedByOtherRows = new Set(cabins.filter((_, row) => row !== index).map((item) => item.cabinClass));
            return (
              <div key={index} className="rounded-2xl border border-border bg-background p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="font-bold">Cabin {index + 1}</h3>
                  {cabins.length > 1 && <Button type="button" variant="ghost" size="sm" disabled={locked} onClick={() => setCabins((current) => current.filter((_, row) => row !== index))}>Remove</Button>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField label="Cabin class" htmlFor={`new-cabin-${index}-class`} required error={fieldError(error, "cabinClass")}>
                    <Select id={`new-cabin-${index}-class`} value={cabin.cabinClass} disabled={locked} onChange={(event) => updateCabin(index, "cabinClass", event.target.value)}>
                      {CABIN_CLASSES.map((option) => <option key={option.value} value={option.value} disabled={usedByOtherRows.has(option.value)}>{option.label}</option>)}
                    </Select>
                  </FormField>
                  <FormField label="Price" htmlFor={`new-cabin-${index}-price`} required error={fieldError(error, "price")}>
                    <Input id={`new-cabin-${index}-price`} type="number" min="0.01" step="0.01" value={cabin.price} disabled={locked} onChange={(event) => updateCabin(index, "price", event.target.value)} />
                  </FormField>
                  <FormField label="Total seats" htmlFor={`new-cabin-${index}-seats`} required error={fieldError(error, "totalSeats")}>
                    <Input id={`new-cabin-${index}-seats`} type="number" min="1" step="1" value={cabin.totalSeats} disabled={locked} onChange={(event) => updateCabin(index, "totalSeats", event.target.value)} />
                  </FormField>
                  <FormField label="Free bags" htmlFor={`new-cabin-${index}-bags`} required error={fieldError(error, "freeBags")}>
                    <Input id={`new-cabin-${index}-bags`} type="number" min="0" step="1" value={cabin.freeBags} disabled={locked} onChange={(event) => updateCabin(index, "freeBags", event.target.value)} />
                  </FormField>
                  <FormField label="Maximum weight per bag (kg)" htmlFor={`new-cabin-${index}-weight`} required error={fieldError(error, "maxBagWeightKg")}>
                    <Input id={`new-cabin-${index}-weight`} type="number" min="0.01" step="0.1" value={cabin.maxBagWeightKg} disabled={locked} onChange={(event) => updateCabin(index, "maxBagWeightKg", event.target.value)} />
                  </FormField>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit" variant="accent" loading={busy}>{locked ? "Finish adding cabins" : "Create flight"}</Button>
        </div>
      </Card>
    </form>
  );
}
