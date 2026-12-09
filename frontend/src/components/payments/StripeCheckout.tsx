"use client";

import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { Button, Card, FormErrors, LoadingState } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import type { BookingPaymentStatus, BookingType, PaymentIntentResponse } from "./types";

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

function PaymentForm({ bookingType, bookingId, onPaid, onRetry }: { bookingType: BookingType; bookingId: string; onPaid: (booking: BookingPaymentStatus) => void; onRetry: () => Promise<void> }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [failed, setFailed] = useState(false);
  const [polling, setPolling] = useState(false);

  const pollBooking = useCallback(async () => {
    setPolling(true);
    const deadline = Date.now() + 10 * 60 * 1000;
    while (Date.now() < deadline) {
      try {
        const booking = await api.get<BookingPaymentStatus>(`/${bookingType}-bookings/${bookingId}`);
        if (booking.status === "confirmed") {
          onPaid(booking);
          return;
        }
        if (["expired", "cancelled"].includes(booking.status)) {
          setError(new Error("The booking hold has expired. Please start again."));
          setPolling(false);
          return;
        }
      } catch (reason) {
        setError(reason);
        setPolling(false);
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 2500));
    }
    setError(new Error("We could not confirm the payment yet. Check your booking before trying again."));
    setPolling(false);
  }, [bookingId, bookingType, onPaid]);

  async function submitPayment() {
    if (!stripe || !elements) return;
    setBusy(true);
    setError(null);
    setFailed(false);
    let result;
    try {
      result = await stripe.confirmPayment({ elements, confirmParams: { return_url: window.location.href }, redirect: "if_required" });
    } catch (reason) {
      setBusy(false);
      setError(reason);
      setFailed(true);
      return;
    }
    setBusy(false);
    if (result.error) {
      setError(new Error(result.error.message ?? "Payment could not be completed."));
      setFailed(true);
      return;
    }
    await pollBooking();
  }

  async function retryPayment() {
    setBusy(true);
    setError(null);
    try {
      await onRetry();
    } catch (reason) {
      setError(reason);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-accent">Secure payment</p>
        <h2 className="mt-1 text-xl font-bold">Payment details</h2>
        <p className="mt-1 text-sm text-muted">Your card details are sent directly to Stripe.</p>
      </div>
      <PaymentElement />
      <FormErrors error={error} />
      {polling ? <LoadingState label="Payment received. Waiting for booking confirmation…" /> : (
        <div className="flex flex-wrap gap-3">
          <Button variant="accent" loading={busy} disabled={!stripe || !elements || failed} onClick={submitPayment}>Pay securely</Button>
          {failed && <Button variant="secondary" loading={busy} onClick={retryPayment}>Retry payment</Button>}
        </div>
      )}
    </Card>
  );
}

export function StripeCheckout({ bookingType, bookingId, amount, currency = "USD", onPaid }: { bookingType: BookingType; bookingId: string; amount: number; currency?: string; onPaid: (booking: BookingPaymentStatus) => void }) {
  const [intent, setIntent] = useState<PaymentIntentResponse | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.post<PaymentIntentResponse>("/payments", { bookingType, bookingId })
      .then((result) => { if (active) setIntent(result); })
      .catch((reason: unknown) => { if (active) setError(reason); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [bookingId, bookingType]);

  if (loading) return <LoadingState label="Preparing secure payment…" />;
  if (error) return <Card><FormErrors error={error} /><p className="mt-3 text-sm text-muted">The payment could not be prepared. Please review the booking and try again.</p></Card>;
  if (!intent) return <Card><p className="text-sm text-muted">Payment is not available for this booking.</p></Card>;
  if (!stripePromise) return <Card><p className="text-sm text-danger">Payments are not configured. Please contact support.</p></Card>;

  async function retryPayment() {
    const retried = await api.post<PaymentIntentResponse>(`/payments/${intent.paymentId}/retry`);
    setIntent(retried);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl bg-background px-4 py-3 text-sm">
        <span className="font-semibold">Amount due</span>
        <span className="text-lg font-extrabold">{formatMoney(amount, currency)}</span>
      </div>
      <Elements key={intent.clientSecret} stripe={stripePromise} options={{ clientSecret: intent.clientSecret }}>
        <PaymentForm bookingType={bookingType} bookingId={bookingId} onPaid={onPaid} onRetry={retryPayment} />
      </Elements>
    </div>
  );
}
