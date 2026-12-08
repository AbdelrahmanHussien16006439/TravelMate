"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Card, FormErrors, FormField, Input, fieldError } from "@/components/ui";
import { api } from "@/lib/api/client";
import { errorMessages } from "@/lib/api/errors";
import { useToast } from "@/components/ui/Toast";
import type { HotelProfile } from "./manager-types";

type Tier = { daysBefore: number; refundPercent: number };

function tierFieldError(error: unknown, index: number, field: keyof Tier): string | undefined {
  const prefix = `tiers.${index}.${field}`;
  const message = errorMessages(error).find((item) => item.toLowerCase().startsWith(prefix.toLowerCase()));
  if (!message) return undefined;
  const detail = message.slice(prefix.length).trim();
  if (field === "daysBefore") return `Days before check-in ${detail}`;
  if (/between 0 and 100|less than 0|greater than 100/i.test(detail)) return "Refund must be between 0 and 100 percent.";
  return `Refund ${detail}`;
}

export function HotelPoliciesForm({ hotel }: { hotel: HotelProfile }) {
  const router = useRouter();
  const toast = useToast();
  const [checkInTime, setCheckInTime] = useState(hotel.checkInTime ?? "14:00");
  const [checkOutTime, setCheckOutTime] = useState(hotel.checkOutTime ?? "11:00");
  const [tiers, setTiers] = useState<Tier[]>((hotel.cancellationTiers ?? []).map((tier) => ({ ...tier })));
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  function updateTier(index: number, key: keyof Tier, value: number) {
    setTiers((current) => current.map((tier, row) => row === index ? { ...tier, [key]: value } : tier));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    for (const [index, tier] of tiers.entries()) {
      if (!Number.isInteger(tier.daysBefore) || tier.daysBefore < 0) {
        setError(new Error(`tiers.${index}.daysBefore must be a whole number 0 or greater.`));
        return;
      }
      if (!Number.isFinite(tier.refundPercent) || tier.refundPercent < 0 || tier.refundPercent > 100) {
        setError(new Error(`tiers.${index}.refundPercent must be between 0 and 100.`));
        return;
      }
    }
    if (new Set(tiers.map((tier) => tier.daysBefore)).size !== tiers.length) {
      setError(new Error("Days before check-in must be unique across cancellation tiers."));
      return;
    }
    setBusy(true);
    try {
      await api.put(`/hotels/${hotel._id}/policies`, { checkInTime, checkOutTime, tiers });
      toast.success("Hotel policies saved");
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  function addTier() {
    const daysBefore = tiers.length ? Math.max(...tiers.map((tier) => tier.daysBefore)) + 1 : 30;
    setTiers((current) => [...current, { daysBefore, refundPercent: 0 }]);
  }

  const fieldPaths = ["checkInTime", "checkOutTime", ...tiers.flatMap((_, index) => [`tiers.${index}.daysBefore`, `tiers.${index}.refundPercent`])];

  return (
    <Card>
      <p className="text-xs font-bold uppercase tracking-wider text-accent">Stay rules</p>
      <h2 className="mt-1 text-xl font-bold">Check-in, check-out and refunds</h2>
      <p className="mt-1 text-sm text-muted">Set the local arrival and departure times and the cancellation refunds guests see before booking.</p>
      <form onSubmit={save} noValidate className="mt-5 space-y-5">
        <FormErrors error={error} fields={fieldPaths} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Check-in time" htmlFor="hotel-check-in-time" required error={fieldError(error, "checkInTime")}>
            <Input id="hotel-check-in-time" type="time" value={checkInTime} required onChange={(event) => setCheckInTime(event.target.value)} />
          </FormField>
          <FormField label="Check-out time" htmlFor="hotel-check-out-time" required error={fieldError(error, "checkOutTime")}>
            <Input id="hotel-check-out-time" type="time" value={checkOutTime} required onChange={(event) => setCheckOutTime(event.target.value)} />
          </FormField>
        </div>

        <div>
          <h3 className="font-bold">Cancellation tiers</h3>
          <p className="mt-1 text-sm text-muted">Each days-before value must be unique. Refunds range from 0 to 100 percent.</p>
          <div className="mt-4 space-y-3">
            {tiers.map((tier, index) => (
              <div key={index} className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <FormField label={`Tier ${index + 1} · days before`} htmlFor={`hotel-tier-days-${index}`} error={tierFieldError(error, index, "daysBefore")}>
                  <Input id={`hotel-tier-days-${index}`} type="number" min={0} step={1} value={tier.daysBefore} onChange={(event) => updateTier(index, "daysBefore", Number(event.target.value))} />
                </FormField>
                <FormField label="Refund percentage" htmlFor={`hotel-tier-refund-${index}`} error={tierFieldError(error, index, "refundPercent")}>
                  <Input id={`hotel-tier-refund-${index}`} type="number" min={0} max={100} step={1} value={tier.refundPercent} onChange={(event) => updateTier(index, "refundPercent", Number(event.target.value))} />
                </FormField>
                <Button type="button" variant="secondary" size="sm" onClick={() => setTiers((current) => current.filter((_, row) => row !== index))}>Remove</Button>
              </div>
            ))}
            {tiers.length === 0 && <p className="rounded-xl bg-background p-4 text-sm text-muted">No cancellation tiers are set.</p>}
          </div>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button type="button" variant="secondary" onClick={addTier}>Add tier</Button>
          <Button type="submit" variant="accent" loading={busy}>Save policies</Button>
        </div>
      </form>
    </Card>
  );
}
