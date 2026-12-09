import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FlightBookingForm } from "@/components/flight-bookings/FlightBookingForm";
import { ErrorState, PageHeader } from "@/components/ui";
import { ApiError } from "@/lib/api/server";
import { getCurrentUser } from "@/lib/auth/server";
import { loginUrl } from "@/lib/auth/routes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book a flight | Wayfarer",
  description: "Enter passenger details and securely book your selected flight.",
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function queryString(values: Record<string, string | string[] | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else if (value !== undefined) query.set(key, value);
  }
  return query.toString();
}

export default async function FlightBookingPage({ searchParams }: PageProps) {
  const values = await searchParams;
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof ApiError) {
      return <div className="mx-auto max-w-6xl px-4 py-10"><ErrorState title="We could not check your session" message={error.messages.join(" ")} /></div>;
    }
    throw error;
  }
  if (!user) {
    const query = queryString(values);
    redirect(loginUrl(`/book/flight${query ? `?${query}` : ""}`));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <PageHeader eyebrow="Flights" title="Complete your booking" description="Add passenger details, review the fare and policies, then pay securely." backHref="/flights" backLabel="Back to flights" />
      <FlightBookingForm />
    </div>
  );
}
