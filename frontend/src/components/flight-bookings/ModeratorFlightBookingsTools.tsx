"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api/client";
import { Button, ErrorState, FormField, Input, Select } from "@/components/ui";

export function ModeratorFlightBookingsFilters({
  status,
  query,
}: {
  status: string;
  query: string;
}) {
  return (
    <form
      method="get"
      noValidate
      className="mb-6 grid gap-4 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
    >
      <FormField label="Booking status" htmlFor="booking-status">
        <Select id="booking-status" name="status" defaultValue={status}>
          <option value="">All statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </Select>
      </FormField>
      <FormField label="Passenger name" htmlFor="passenger-search">
        <Input
          id="passenger-search"
          name="q"
          defaultValue={query}
          maxLength={100}
          placeholder="Search passengers"
        />
      </FormField>
      <Button type="submit">Apply filters</Button>
      <Link
        href="?"
        className="inline-flex h-11 items-center justify-center rounded-full border border-border px-5 text-sm font-semibold text-muted hover:text-primary"
      >
        Clear
      </Link>
    </form>
  );
}

export function ModeratorFlightBookingsExport({
  flightId,
  status,
  query,
}: {
  flightId: string;
  status?: string;
  query?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function downloadCsv() {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (query) params.set("q", query);
    const queryString = params.toString();
    const path = `/flights/${flightId}/passengers/export${queryString ? `?${queryString}` : ""}`;

    try {
      await api.download(path, `flight-${flightId}-passengers.csv`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The passenger list could not be exported.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button variant="secondary" onClick={() => void downloadCsv()} loading={loading}>
        Export CSV
      </Button>
      {error && <ErrorState title="CSV export failed" message={error} />}
    </div>
  );
}
