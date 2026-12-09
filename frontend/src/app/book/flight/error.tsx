"use client";

import { ErrorState } from "@/components/ui";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState title="The booking page could not be opened" message="Your flight selection is still in the address bar. Try loading the page again." action={<button className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white" onClick={reset}>Try again</button>} />;
}
