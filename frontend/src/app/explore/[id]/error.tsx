"use client";

import { Button, ErrorState } from "@/components/ui";

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Public itinerary could not be loaded"
      message={error.message}
      action={
        <Button type="button" variant="secondary" onClick={reset}>
          Try again
        </Button>
      }
    />
  );
}
