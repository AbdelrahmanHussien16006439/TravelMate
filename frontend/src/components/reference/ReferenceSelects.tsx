"use client";

import { useEffect, useId, useRef, useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessages } from "@/lib/api/errors";
import { Button, FormField, Input, Select, Spinner } from "@/components/ui";
import type { Paginated } from "@/types/api";
import type { ReferenceOption, ReferenceSelectProps } from "./types";

function useLookup(path: string, query?: Record<string, string>) {
  const [options, setOptions] = useState<ReferenceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const queryKey = JSON.stringify(query ?? {});

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      api.get<Paginated<ReferenceOption>>(path, { query: { ...query, page: 1 } })
        .then(async (firstPage) => {
          const remainingPages = Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) => index + 2);
          const pages = await Promise.all(remainingPages.map((page) =>
            api.get<Paginated<ReferenceOption>>(path, { query: { ...query, page } }),
          ));
          if (active) setOptions([...firstPage.data, ...pages.flatMap((page) => page.data)]);
        })
        .catch((cause: unknown) => { if (active) setError(errorMessages(cause).join(" ")); })
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
    // queryKey ensures the effect follows the serialised filter rather than object identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, queryKey, retry]);

  return { options, loading, error, retry: () => setRetry((current) => current + 1) };
}

function NativeLookup({
  props, path, query, placeholder, labelOf, optionValue, filter,
}: {
  props: ReferenceSelectProps;
  path: string;
  query?: Record<string, string>;
  placeholder: string;
  labelOf: (option: ReferenceOption) => string;
  optionValue?: (option: ReferenceOption) => string;
  /** Shows only the options this returns true for. */
  filter?: (option: ReferenceOption) => boolean;
}) {
  const id = useId();
  const getValue = optionValue ?? ((option: ReferenceOption): string => option._id);
  const lookup = useLookup(path, query);
  const { loading, error, retry } = lookup;
  const options = filter ? lookup.options.filter(filter) : lookup.options;
  return (
    <FormField label={props.label} htmlFor={id} error={props.error}>
      {error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-danger">{error}</p>
          <Button type="button" size="sm" variant="secondary" onClick={retry}>Try again</Button>
        </div>
      ) : (
        <div className="relative">
          <Select id={id} name={props.name} value={props.value} disabled={loading || options.length === 0}
            aria-invalid={Boolean(props.error)} onChange={(event) => props.onChange(event.target.value)}>
            <option value="">{loading ? `Loading ${props.label.toLowerCase()}...` : placeholder}</option>
            {options.map((option) => <option key={option._id} value={getValue(option)}>{labelOf(option)}</option>)}
          </Select>
          {loading && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"><Spinner /></span>}
          {!loading && options.length === 0 && <p className="mt-1 text-xs text-muted">No options available.</p>}
        </div>
      )}
    </FormField>
  );
}

export function CountrySelect(props: ReferenceSelectProps) {
  return <NativeLookup props={props} path="/countries" placeholder="Choose a country" labelOf={(item) => item.name} />;
}

/** countryIds: only list cities in these countries (e.g. the countries of an itinerary). */
export function CitySelect(props: ReferenceSelectProps & { countryId?: string; countryIds?: string[] }) {
  const query = props.countryId ? { countryId: props.countryId } : undefined;
  const allowed = props.countryIds?.filter(Boolean) ?? [];
  const filter = allowed.length
    ? (item: ReferenceOption) => {
        const country = typeof item.countryId === "object" ? item.countryId._id : item.countryId;
        return !country || allowed.includes(country);
      }
    : undefined;
  return <NativeLookup props={props} path="/cities" query={query} placeholder="Choose a city" labelOf={(item) => item.name} filter={filter} />;
}

export function CurrencySelect(props: ReferenceSelectProps) {
  return <NativeLookup
    props={props}
    path="/currencies"
    placeholder="Choose a currency"
    optionValue={(item) => item.code ?? item.name}
    labelOf={(item) => {
      const code = item.code ?? item.name;
      const currencyName = new Intl.DisplayNames(["en"], { type: "currency" }).of(code);
      const displayName = currencyName?.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
      return displayName && displayName !== code ? `${code} · ${displayName}` : code;
    }}
  />;
}

export function AirportSelect(props: ReferenceSelectProps) {
  const listId = useId();
  const [search, setSearch] = useState("");
  const [airports, setAirports] = useState<ReferenceOption[]>([]);
  const [selected, setSelected] = useState<ReferenceOption | null>(null);
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const userTyping = useRef(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!props.value) {
        if (userTyping.current) {
          userTyping.current = false;
        } else {
          setSelected(null);
          setSearch("");
        }
        return;
      }

      if (selected?._id === props.value) return;
      const matchingOption = airports.find((airport) => airport._id === props.value);
      if (matchingOption) {
        setSelected(matchingOption);
        setSearch("");
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const firstPage = await api.get<Paginated<ReferenceOption>>("/airports", { query: { page: 1 } });
        const foundOnFirstPage = firstPage.data.find((airport) => airport._id === props.value);
        if (foundOnFirstPage) {
          if (active) setSelected(foundOnFirstPage);
          return;
        }

        for (let start = 2; start <= firstPage.totalPages; start += 10) {
          const pageNumbers = Array.from({ length: Math.min(10, firstPage.totalPages - start + 1) }, (_, index) => start + index);
          const pages = await Promise.all(pageNumbers.map((page) =>
            api.get<Paginated<ReferenceOption>>("/airports", { query: { page } }),
          ));
          const match = pages.flatMap((page) => page.data).find((airport) => airport._id === props.value);
          if (match) {
            if (active) setSelected(match);
            return;
          }
        }
        if (active) setError("Airport not found.");
      } catch (cause) {
        if (active) setError(errorMessages(cause).join(" "));
      } finally {
        if (active) setLoading(false);
      }
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
    // Airport results may change while typing; resolve a parent-provided ID only when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.value]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      api.get<Paginated<ReferenceOption>>("/airports", { query: { search: search.trim() || undefined, page: 1 } })
        .then((result) => { if (active) setAirports(result.data); })
        .catch((cause: unknown) => { if (active) setError(errorMessages(cause).join(" ")); })
        .finally(() => { if (active) setLoading(false); });
    }, search ? 250 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, retry]);

  const inputValue = selected && selected._id === props.value
    ? `${selected.name} (${selected.iataCode ?? selected.code ?? ""})`
    : props.value ? "" : search;
  const isOpen = focused && search.trim().length > 0;

  return (
    <FormField label={props.label} htmlFor={listId} error={props.error}>
      <div className="relative">
        <Input id={listId} name={props.name} role="combobox" aria-autocomplete="list" aria-controls={`${listId}-options`}
          aria-expanded={isOpen} autoComplete="off" placeholder="Search by code, airport, or city" value={inputValue}
          aria-invalid={Boolean(props.error)} onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => { if (event.key === "Escape") setFocused(false); }}
          onChange={(event) => {
            if (props.value) {
              userTyping.current = true;
              props.onChange("");
            }
            setSelected(null);
            setSearch(event.target.value);
          }} />
        {loading && focused && search.trim() && <span className="absolute right-3 top-1/2 -translate-y-1/2"><Spinner /></span>}
        {isOpen && <div className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-border bg-surface p-2 shadow-lg">
          {error ? <div className="space-y-2 p-2"><p role="alert" className="text-sm text-danger">{error}</p>
            <Button type="button" size="sm" variant="secondary" onClick={() => setRetry((value) => value + 1)}>Try again</Button></div>
            : loading ? <p className="px-3 py-3 text-sm text-muted">Loading airports...</p>
              : airports.length ? <ul id={`${listId}-options`} role="listbox" aria-label={`${props.label} options`}>
                {airports.map((airport) => <li key={airport._id}>
                  <button type="button" role="option" aria-selected={airport._id === props.value}
                    className="w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-primary-soft focus:bg-primary-soft focus:outline-none"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => { userTyping.current = false; props.onChange(airport._id); setSelected(airport); setSearch(""); setFocused(false); }}>
                    <span className="block font-semibold">{airport.name} ({airport.iataCode ?? airport.code})</span>
                    <span className="block text-xs text-muted">{typeof airport.cityId === "object" ? airport.cityId.name : airport.cityId}</span>
                  </button>
                </li>)}
              </ul> : <p className="px-3 py-3 text-sm text-muted">No airports found.</p>}
        </div>}
      </div>
    </FormField>
  );
}
