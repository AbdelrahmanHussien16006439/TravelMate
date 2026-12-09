import Link from "next/link";
import type { Metadata } from "next";
import { Badge, ButtonLink, Card, EmptyState, Icon, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking confirmed",
  description: "Your flight booking has been confirmed.",
};

interface PageProps {
  searchParams: Promise<{ reference?: string | string[] }>;
}

export default async function FlightBookingSuccessPage({ searchParams }: PageProps) {
  const values = await searchParams;
  const reference = Array.isArray(values.reference) ? values.reference[0] : values.reference;

  return (
    <div className="py-10 sm:py-16">
      <PageHeader eyebrow="Flights" title="Booking confirmed" description="Your payment was received and the booking has been confirmed." />
      {reference ? (
        <Card className="space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-soft text-success">
            <Icon name="checkCircle" className="h-7 w-7" />
          </div>
          <Badge tone="green">Confirmed</Badge>
          <div>
            <p className="text-sm text-muted">Booking reference</p>
            <p className="mt-1 break-all text-2xl font-extrabold tracking-wide">{reference}</p>
          </div>
          <p className="text-sm text-muted">
            Keep this reference for your trip. You can find your itinerary and download the e-ticket from your flight bookings.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/my/flight-bookings" variant="accent">
              View my bookings
            </ButtonLink>
            <ButtonLink href="/flights" variant="secondary">
              Find another flight
            </ButtonLink>
          </div>
        </Card>
      ) : (
        <EmptyState
          title="No booking reference found"
          message="Open My flight bookings to confirm the payment status."
          action={(
            <Link className="font-semibold text-primary" href="/my/flight-bookings">
              Go to my flight bookings
            </Link>
          )}
        />
      )}
    </div>
  );
}
