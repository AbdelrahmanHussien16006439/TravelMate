"use client";

import { ErrorState } from "@/components/ui";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorState
      title="Your flight bookings could not be loaded"
      message="Try again in a moment."
      action={(
        <button
          type="button"
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white"
          onClick={reset}
        >
          Try again
        </button>
      )}
    />
  );
}
