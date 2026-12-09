"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Icon, Input, Select } from "@/components/ui";
import { AirportField } from "./AirportField";
import type { FlightSearchValues } from "./types";

function todayIso(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateAfter(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateAfterDate(value: string, days: number): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function FlightSearchForm({ initialValues = {} }: { initialValues?: FlightSearchValues }) {
  const router = useRouter();
  const [from, setFrom] = useState(initialValues.from ?? "");
  const [to, setTo] = useState(initialValues.to ?? "");
  const [departDate, setDepartDate] = useState(initialValues.departDate ?? dateAfter(14));
  const initialReturnDate = initialValues.returnDate ?? dateAfter(21);
  const [returnDate, setReturnDate] = useState(
    initialValues.departDate && initialReturnDate < initialValues.departDate
      ? dateAfterDate(initialValues.departDate, 7)
      : initialReturnDate,
  );
  const [adults, setAdults] = useState(initialValues.adults ?? 1);
  const [children, setChildren] = useState(initialValues.children ?? 0);
  const [infants, setInfants] = useState(initialValues.infants ?? 0);
  const [cabinClass, setCabinClass] = useState(initialValues.cabinClass ?? "economy");
  const [error, setError] = useState<string | null>(null);
  const [oneWay, setOneWay] = useState(initialValues.returnDate === undefined && Boolean(initialValues.departDate));
  const today = todayIso();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!from || !to) return setError("Choose departure and arrival airports.");
    if (from === to) return setError("Departure and arrival airports must be different.");
    if (!departDate) return setError("Choose a departure date.");
    if (!oneWay && !returnDate) return setError("Choose a return date or select one way.");
    if (!oneWay && returnDate < departDate) return setError("Return date must be after the departure date.");

    const query = new URLSearchParams({
      from,
      to,
      departDate,
      adults: String(adults),
      children: String(children),
      infants: String(infants),
      cabinClass,
    });
    if (!oneWay) query.set("returnDate", returnDate);
    router.push(`/flights?${query.toString()}`);
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6" aria-labelledby="flight-search-heading">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-accent">Find your flight</p>
          <h2 id="flight-search-heading" className="mt-1 text-xl font-extrabold sm:text-2xl">Where would you like to go?</h2>
        </div>
        <div className="flex gap-2" role="radiogroup" aria-label="Trip type">
          {[{ value: false, label: "Round trip" }, { value: true, label: "One way" }].map((option) => (
            <button
              key={option.label}
              type="button"
              role="radio"
              aria-checked={oneWay === option.value}
              onClick={() => setOneWay(option.value)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${oneWay === option.value ? "border-primary bg-primary-soft text-primary" : "border-border text-muted hover:text-foreground"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AirportField id="flight-from" label="Leaving from" value={from} onChange={setFrom} excludeAirportId={to} required />
          <AirportField id="flight-to" label="Going to" value={to} onChange={setTo} excludeAirportId={from} required />
          <div className="space-y-1">
            <label htmlFor="depart-date" className="block text-sm font-semibold">Departure date <span className="text-danger">*</span></label>
            <Input
              id="depart-date"
              type="date"
              min={today}
              value={departDate}
              required
              onChange={(event) => {
                const nextDepartDate = event.target.value;
                setDepartDate(nextDepartDate);
                if (nextDepartDate && returnDate < nextDepartDate) {
                  setReturnDate(dateAfterDate(nextDepartDate, 7));
                }
              }}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="return-date" className="block text-sm font-semibold">Return date</label>
            <Input id="return-date" type="date" min={departDate || today} value={returnDate} disabled={oneWay} required={!oneWay} onChange={(event) => setReturnDate(event.target.value)} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label htmlFor="flight-adults" className="block text-sm font-semibold">Adults</label>
            <Input id="flight-adults" type="number" min={1} max={9} value={adults} onChange={(event) => setAdults(Math.min(9, Math.max(1, Number(event.target.value) || 1)))} />
          </div>
          <div className="space-y-1">
            <label htmlFor="flight-children" className="block text-sm font-semibold">Children</label>
            <Input id="flight-children" type="number" min={0} max={9} value={children} onChange={(event) => setChildren(Math.min(9, Math.max(0, Number(event.target.value) || 0)))} />
          </div>
          <div className="space-y-1">
            <label htmlFor="flight-infants" className="block text-sm font-semibold">Infants</label>
            <Input id="flight-infants" type="number" min={0} max={adults} value={infants} onChange={(event) => setInfants(Math.min(adults, Math.max(0, Number(event.target.value) || 0)))} />
            <p className="text-xs text-muted">Infants must not exceed the number of adults.</p>
          </div>
          <div className="space-y-1">
            <label htmlFor="flight-cabin" className="block text-sm font-semibold">Cabin class</label>
            <Select id="flight-cabin" value={cabinClass} onChange={(event) => setCabinClass(event.target.value)}>
              <option value="economy">Economy</option>
              <option value="premium_economy">Premium economy</option>
              <option value="business">Business</option>
              <option value="first">First</option>
            </Select>
          </div>
        </div>

        {error && <p role="alert" className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">{error}</p>}
        <div className="flex justify-end">
          <Button type="submit" variant="accent" size="lg"><Icon name="search" />Search flights</Button>
        </div>
      </form>
    </section>
  );
}
