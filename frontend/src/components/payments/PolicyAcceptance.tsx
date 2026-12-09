"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api/client";
import { Button, Card, Checkbox, ErrorState, FormErrors, LoadingState } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import type { BookingPolicies, BookingType } from "./types";

const policyLabels: Record<string, string> = {
  checkInTime: "Check-in time",
  checkOutTime: "Check-out time",
};

function policyLabel(key: string): string {
  const knownLabel = policyLabels[key];
  if (knownLabel) return knownLabel;

  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function PolicyRows({ policies }: { policies: BookingPolicies }) {
  const cancellationTiers = policies.cancellationTiers ?? [];
  const baggage = policies.baggagePolicy;
  const additional = Object.entries(policies).filter(([key]) => {
    return !["cancellationTiers", "baggagePolicy", "bookingType"].includes(key);
  });

  return (
    <div className="space-y-4 text-sm">
      <div>
        <h3 className="font-bold">Cancellation policy</h3>
        {cancellationTiers.length ? (
          <ul className="mt-2 space-y-1 text-muted">
            {cancellationTiers.map((tier) => (
              <li key={`${tier.daysBefore}-${tier.refundPercent}`}>
                {tier.daysBefore} or more days before: {tier.refundPercent}% refund
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-muted">No cancellation refund is available.</p>
        )}
      </div>
      {baggage && (
        <div>
          <h3 className="font-bold">Baggage policy</h3>
          <p className="mt-1 text-muted">
            Up to {baggage.maxExtraBagsPerPassenger ?? 0} extra bags per passenger
            {baggage.extraBagPrice !== undefined ? ` at ${formatMoney(baggage.extraBagPrice)} per bag` : ""}.
          </p>
        </div>
      )}
      {additional.map(([key, value]) => (
        <p key={key} className="text-muted">
          <span className="font-semibold text-foreground">
            {policyLabel(key)}:
          </span>{" "}
          {String(value)}
        </p>
      ))}
    </div>
  );
}

interface PolicyAcceptanceProps {
  bookingType: BookingType;
  bookingId: string;
  onAccepted: () => void;
}

export function PolicyAcceptance({ bookingType, bookingId, onAccepted }: PolicyAcceptanceProps) {
  const [policies, setPolicies] = useState<BookingPolicies | null>(null);
  const [consented, setConsented] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    api.get<BookingPolicies>(`/bookings/${bookingType}/${bookingId}/policies`)
      .then((result) => { if (active) setPolicies(result); })
      .catch((reason: unknown) => { if (active) setError(reason); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [bookingId, bookingType]);

  async function accept() {
    setSaving(true);
    setError(null);
    try {
      await api.post(`/bookings/${bookingType}/${bookingId}/accept-policies`, { accepted: true });
      setAccepted(true);
      onAccepted();
    } catch (reason) {
      setError(reason);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading booking policies…" />;
  if (error && !policies) {
    const message = error instanceof ApiError ? error.messages.join(" ") : "Please try again.";
    return <ErrorState title="Policies could not be loaded" message={message} />;
  }
  if (!policies) return <ErrorState title="Policies are unavailable" />;

  return (
    <Card className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-accent">Before payment</p>
        <h2 className="mt-1 text-xl font-bold">Review the booking policies</h2>
      </div>
      <PolicyRows policies={policies} />
      <FormErrors error={error} />
      <Checkbox
        id={`accept-${bookingId}`}
        checked={accepted || consented}
        disabled={saving || accepted}
        onChange={(event) => setConsented(event.target.checked)}
        label="I have read and accept these booking policies."
      />
      {saving && <p className="text-sm text-muted">Saving your acceptance…</p>}
      {accepted && <p className="text-sm font-semibold text-success">Policies accepted.</p>}
      {!accepted && <Button onClick={accept} loading={saving} disabled={!consented}>Accept policies</Button>}
    </Card>
  );
}
