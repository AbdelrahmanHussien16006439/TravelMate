"use client";

import { useState, type FormEvent } from "react";
import { Badge, Button, Card, FormErrors, FormField, Input } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import type { DateRange, HotelRoom } from "./manager-types";

type RangeKind = "availabilityRanges" | "blockedRanges";

function dateOnly(value: string): string {
  return value.slice(0, 10);
}

export function RoomAvailabilityManager({ hotelId, room }: { hotelId: string; room: HotelRoom }) {
  const [availability, setAvailability] = useState<DateRange[]>(room.availabilityRanges.map((range) => ({ startDate: dateOnly(range.startDate), endDate: dateOnly(range.endDate) })));
  const [blocked, setBlocked] = useState<DateRange[]>(room.blockedRanges.map((range) => ({ startDate: dateOnly(range.startDate), endDate: dateOnly(range.endDate) })));
  const [availableStart, setAvailableStart] = useState("");
  const [availableEnd, setAvailableEnd] = useState("");
  const [blockedStart, setBlockedStart] = useState("");
  const [blockedEnd, setBlockedEnd] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [confirmRange, setConfirmRange] = useState<{ kind: RangeKind; index: number } | null>(null);

  async function saveRange(kind: RangeKind, nextRanges: DateRange[]) {
    setError(null);
    setBusy(true);
    try {
      const updated = await api.patch<HotelRoom>(`/hotels/${hotelId}/rooms/${room._id}/availability`, { [kind]: nextRanges });
      const normalized = (kind === "availabilityRanges" ? updated.availabilityRanges : updated.blockedRanges).map((range) => ({ startDate: dateOnly(range.startDate), endDate: dateOnly(range.endDate) }));
      if (kind === "availabilityRanges") setAvailability(normalized);
      else setBlocked(normalized);
    } catch (cause) {
      setError(cause);
      throw cause;
    } finally {
      setBusy(false);
    }
  }

  async function addRange(event: FormEvent<HTMLFormElement>, kind: RangeKind) {
    event.preventDefault();
    const isAvailability = kind === "availabilityRanges";
    const startDate = isAvailability ? availableStart : blockedStart;
    const endDate = isAvailability ? availableEnd : blockedEnd;
    const current = isAvailability ? availability : blocked;
    if (!startDate || !endDate) {
      setError(new Error("Choose both a start date and an end date."));
      return;
    }
    if (endDate < startDate) {
      setError(new Error("End date must be the same as or after start date."));
      return;
    }
    try {
      await saveRange(kind, [...current, { startDate, endDate }]);
      if (isAvailability) { setAvailableStart(""); setAvailableEnd(""); }
      else { setBlockedStart(""); setBlockedEnd(""); }
    } catch {
      // The API error is shown in the form.
    }
  }

  async function removeRange() {
    if (!confirmRange) return;
    const current = confirmRange.kind === "availabilityRanges" ? availability : blocked;
    const next = current.filter((_, index) => index !== confirmRange.index);
    try {
      await saveRange(confirmRange.kind, next);
      setConfirmRange(null);
    } catch {
      // Keep the confirmation open so the backend error remains visible.
    }
  }

  function rangeSection(kind: RangeKind, title: string, data: DateRange[], start: string, end: string, setStart: (value: string) => void, setEnd: (value: string) => void) {
    const isAvailability = kind === "availabilityRanges";
    return (
      <Card>
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{isAvailability ? "Bookable dates" : "Unavailable dates"}</p>
        <h2 className="mt-1 text-xl font-bold">{title}</h2>
        <form onSubmit={(event) => void addRange(event, kind)} noValidate className="mt-4 space-y-4">
          <FormErrors error={error} />
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <FormField label="Start date" htmlFor={`${kind}-start`} required><Input id={`${kind}-start`} type="date" value={start} onChange={(event) => setStart(event.target.value)} /></FormField>
            <FormField label="End date" htmlFor={`${kind}-end`} required><Input id={`${kind}-end`} type="date" min={start || undefined} value={end} onChange={(event) => setEnd(event.target.value)} /></FormField>
            <Button type="submit" variant="secondary" loading={busy}>Add range</Button>
          </div>
        </form>
        {data.length ? (
          <ul className="mt-5 space-y-2">
            {data.map((range, index) => (
              <li key={`${range.startDate}-${range.endDate}-${index}`} className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm font-medium">{formatDate(range.startDate)} to {formatDate(range.endDate)}</span>
                <div className="flex items-center gap-2"><Badge tone={isAvailability ? "green" : "red"}>{isAvailability ? "Available" : "Blocked"}</Badge><Button type="button" variant="danger" size="sm" onClick={() => setConfirmRange({ kind, index })}>Remove</Button></div>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-sm text-muted">No ranges added.</p>}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {rangeSection("availabilityRanges", "Availability ranges", availability, availableStart, availableEnd, setAvailableStart, setAvailableEnd)}
      {rangeSection("blockedRanges", "Blocked dates", blocked, blockedStart, blockedEnd, setBlockedStart, setBlockedEnd)}
      <ConfirmDialog
        open={Boolean(confirmRange)}
        danger
        title="Remove date range?"
        message="Removing bookable or blocked dates can affect this room's availability. The backend will reject changes that overlap an active reservation."
        confirmLabel="Remove range"
        onConfirm={removeRange}
        onCancel={() => setConfirmRange(null)}
      />
    </div>
  );
}
