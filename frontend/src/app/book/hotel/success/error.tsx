"use client";

import { useEffect } from "react";
import { Button, ErrorState } from "@/components/ui";

export default function HotelBookingSuccessError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <ErrorState title="Booking confirmation could not be loaded" message={error.message} action={<Button onClick={reset}>Try again</Button>} />;
}
