"use client";

// Searchable airport combobox for flight forms. Kept instead of the shared AirportSelect because flights
// need excludeAirportId (departure and arrival must differ) and a disabled state for locked flights.
import { useEffect, useId, useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessages } from "@/lib/api/errors";
import { Button, FormField, Input, Spinner } from "@/components/ui";
import type { Paginated } from "@/types/api";
import type { AirportSummary } from "./types";

interface AirportFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (airportId: string) => void;
  excludeAirportId?: string;
  required?: boolean;
  fieldErrorMessage?: string;
  disabled?: boolean;
}

function cityName(airport: AirportSummary): string {
  if (typeof airport.cityId === "object") return airport.cityId.name ?? airport.cityId.cityId ?? "";
  return airport.cityId;
}

function optionLabel(airport: AirportSummary): string {
  const city = cityName(airport);
  return `${city ? `${city} · ` : ""}${airport.name} (${airport.iataCode})`;
}

export function AirportField({ id, label, value, onChange, excludeAirportId, required, fieldErrorMessage, disabled }: AirportFieldProps) {
  const listId = useId();
  const [search, setSearch] = useState("");
  const [airports, setAirports] = useState<AirportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [requestNumber, setRequestNumber] = useState(0);
  const selected = airports.find((airport) => airport._id === value);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      api.get<Paginated<AirportSummary>>("/airports", {
        query: { search: search.trim() || undefined, page: 1 },
      })
        .then((result) => {
          if (active) setAirports(result.data);
        })
        .catch((cause: unknown) => {
          if (active) setError(errorMessages(cause).join(" "));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search ? 250 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [requestNumber, search]);

  const options = airports.filter((airport) => airport._id !== excludeAirportId);

  return (
    <FormField label={label} htmlFor={id} required={required} error={fieldErrorMessage}>
      <div className="relative">
        <Input
          id={id}
          disabled={disabled}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open}
          autoComplete="off"
          placeholder="Search airport, city or IATA code"
          value={selected ? optionLabel(selected) : search}
          required={required && !value}
          onFocus={() => {
            setOpen(true);
            if (selected) setSearch("");
          }}
          onChange={(event) => {
            onChange("");
            setSearch(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        />
        {open && (
          <div className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-border bg-surface p-2 shadow-lg">
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-3 py-4 text-sm text-muted"><Spinner />Loading airports...</div>
            ) : error ? (
              <div className="space-y-3 px-3 py-3 text-center">
                <p role="alert" className="text-sm text-danger">{error}</p>
                <Button size="sm" variant="secondary" onMouseDown={(event) => event.preventDefault()} onClick={() => setRequestNumber((value) => value + 1)}>Try again</Button>
              </div>
            ) : options.length ? (
              <ul id={listId} role="listbox" aria-label={`${label} options`}>
                {options.map((airport) => (
                  <li key={airport._id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={airport._id === value}
                      className="w-full rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-primary-soft focus:bg-primary-soft focus:outline-none"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        onChange(airport._id);
                        setSearch("");
                        setOpen(false);
                      }}
                    >
                      <span className="block font-semibold">{cityName(airport) || airport.name}</span>
                      <span className="block text-xs text-muted">{airport.name} · {airport.iataCode}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-4 text-center text-sm text-muted">No airports found. Try a city or IATA code.</p>
            )}
          </div>
        )}
      </div>
      {selected && <p className="text-xs text-muted">{selected.name} · {selected.iataCode}</p>}
    </FormField>
  );
}
