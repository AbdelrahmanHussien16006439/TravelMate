"use client";

import { ErrorState } from "@/components/ui";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState title="Confirmation could not be loaded" message="Check your flight bookings for the latest status." action={<button className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white" onClick={reset}>Try again</button>} />;
}
