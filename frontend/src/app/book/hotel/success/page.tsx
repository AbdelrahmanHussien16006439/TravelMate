import type { Metadata } from "next";
import { ButtonLink, Card, ErrorState, Icon, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: { absolute: "Hotel booking confirmed" } };

export default async function HotelBookingSuccessPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const referenceValue = params.reference;
  const reference = Array.isArray(referenceValue) ? referenceValue[0] : referenceValue;

  if (!reference?.trim()) {
    return (
      <div>
        <PageHeader title="Booking confirmation" eyebrow="Your stay" />
        <ErrorState title="Booking reference missing" message="We could not find a booking reference for this confirmation." action={<ButtonLink href="/my/hotel-bookings" variant="secondary">My hotel bookings</ButtonLink>} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Your hotel booking is confirmed" description="Your reservation is ready. You can find the full details in your hotel bookings." eyebrow="Booking complete" />
      <Card className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-soft text-success"><Icon name="checkCircle" className="h-7 w-7" /></span>
        <p className="mt-4 text-sm font-semibold text-muted">Booking reference</p>
        <p className="mt-1 break-all font-mono text-2xl font-extrabold">{reference}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/my/hotel-bookings" variant="accent">My hotel bookings</ButtonLink>
          <ButtonLink href="/hotels" variant="secondary">Find another stay</ButtonLink>
        </div>
      </Card>
    </div>
  );
}
