"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Card, FormErrors, FormField, Input, Table, fieldError } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";
import type { AirlineProfile, CancellationTier } from "../types";

export function AirlinePoliciesForm({ airline }: { airline: AirlineProfile }) {
  const router = useRouter();
  const toast = useToast();
  const [extraBagPrice, setExtraBagPrice] = useState(airline.baggagePolicy.extraBagPrice);
  const [maxExtraBagsPerPassenger, setMaxExtraBagsPerPassenger] = useState(airline.baggagePolicy.maxExtraBagsPerPassenger);
  const [baggageError, setBaggageError] = useState<unknown>(null);
  const [cancellationError, setCancellationError] = useState<unknown>(null);
  const [baggageBusy, setBaggageBusy] = useState(false);
  const [cancellationBusy, setCancellationBusy] = useState(false);
  const [tiers, setTiers] = useState<CancellationTier[]>(airline.cancellationTiers.map((tier) => ({ ...tier })));

  async function saveBaggage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBaggageError(null);
    setBaggageBusy(true);
    try {
      await api.put(`/airlines/${airline._id}/baggage-policy`, { extraBagPrice, maxExtraBagsPerPassenger });
      toast.success("Baggage policy saved");
      router.refresh();
    } catch (cause) {
      setBaggageError(cause);
    } finally {
      setBaggageBusy(false);
    }
  }

  async function saveCancellation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCancellationError(null);
    setCancellationBusy(true);
    try {
      await api.put(`/airlines/${airline._id}/cancellation-policy`, { tiers });
      toast.success("Cancellation policy saved");
      router.refresh();
    } catch (cause) {
      setCancellationError(cause);
    } finally {
      setCancellationBusy(false);
    }
  }

  function updateTier(index: number, field: keyof CancellationTier, value: number) {
    setTiers((current) => current.map((tier, row) => row === index ? { ...tier, [field]: value } : tier));
  }

  function addTier() {
    const nextDay = tiers.length ? Math.max(...tiers.map((tier) => tier.daysBefore)) + 1 : 30;
    setTiers((current) => [...current, { daysBefore: nextDay, refundPercent: 0 }]);
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">FLT-08</p>
          <h2 className="mt-1 text-xl font-bold">Baggage policy</h2>
          <p className="mt-1 text-sm text-muted">Set the extra bag price and the maximum extra bags each passenger may add.</p>
        </div>
        <form onSubmit={saveBaggage} noValidate className="space-y-4">
          <FormErrors error={baggageError} fields={["extraBagPrice", "maxExtraBagsPerPassenger"]} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Extra bag price" htmlFor="extra-bag-price" required hint="Must be greater than zero." error={fieldError(baggageError, "extraBagPrice")}>
              <Input id="extra-bag-price" type="number" min="0.01" step="0.01" value={extraBagPrice} required onChange={(event) => setExtraBagPrice(Number(event.target.value))} />
            </FormField>
            <FormField label="Maximum extra bags per passenger" htmlFor="max-extra-bags" required hint="Enter zero to disallow extra bags." error={fieldError(baggageError, "maxExtraBagsPerPassenger")}>
              <Input id="max-extra-bags" type="number" min="0" step="1" value={maxExtraBagsPerPassenger} required onChange={(event) => setMaxExtraBagsPerPassenger(Number(event.target.value))} />
            </FormField>
          </div>
          <div className="flex justify-end"><Button type="submit" variant="accent" loading={baggageBusy}>Save baggage policy</Button></div>
        </form>
      </Card>

      <Card>
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">FLT-09</p>
          <h2 className="mt-1 text-xl font-bold">Cancellation tiers</h2>
          <p className="mt-1 text-sm text-muted">Add the number of days before departure and the refund percentage for each tier. Day values must be unique.</p>
        </div>
        <form onSubmit={saveCancellation} noValidate className="space-y-4">
          <FormErrors error={cancellationError} fields={["daysBefore", "refundPercent", "tiers"]} />
          <Table>
            <thead><tr><th>Days before departure</th><th>Refund percentage</th><th><span className="sr-only">Remove tier</span></th></tr></thead>
            <tbody>
              {tiers.map((tier, index) => (
                <tr key={index}>
                  <td className="min-w-44">
                    <FormField label={`Tier ${index + 1} · days`} htmlFor={`tier-${index}-days`} error={fieldError(cancellationError, "daysBefore")}>
                      <Input id={`tier-${index}-days`} type="number" min="0" step="1" value={tier.daysBefore} onChange={(event) => updateTier(index, "daysBefore", Number(event.target.value))} />
                    </FormField>
                  </td>
                  <td className="min-w-44">
                    <FormField label={`Tier ${index + 1} · refund percent`} htmlFor={`tier-${index}-refund`} error={fieldError(cancellationError, "refundPercent")}>
                      <Input id={`tier-${index}-refund`} type="number" min="0" max="100" step="1" value={tier.refundPercent} onChange={(event) => updateTier(index, "refundPercent", Number(event.target.value))} />
                    </FormField>
                  </td>
                  <td className="text-right">
                    <Button type="button" variant="secondary" size="sm" aria-label={`Remove cancellation tier ${index + 1}`} onClick={() => setTiers((current) => current.filter((_, row) => row !== index))}>Remove</Button>
                  </td>
                </tr>
              ))}
              {tiers.length === 0 && <tr><td colSpan={3} className="py-8 text-center text-sm text-muted">No cancellation tiers yet. Add a tier to define your refund policy.</td></tr>}
            </tbody>
          </Table>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <Button type="button" variant="secondary" onClick={addTier}>Add tier</Button>
            <Button type="submit" variant="accent" loading={cancellationBusy}>Save cancellation policy</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
