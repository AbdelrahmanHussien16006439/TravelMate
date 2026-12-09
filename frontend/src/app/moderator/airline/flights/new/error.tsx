"use client";

import { useEffect } from "react";
import { Button, ErrorState } from "@/components/ui";

export default function NewFlightError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <ErrorState title="Flight form could not be loaded" message={error.message} action={<Button onClick={reset}>Try again</Button>} />;
}
