"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ReportButton } from "@/components/reports";
import { Button, FormErrors } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/lib/auth/AuthProvider";
import { loginUrl } from "@/lib/auth/routes";
import { api } from "@/lib/api/client";

export function PublicItineraryActions({ itineraryId }: { itineraryId: string }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  function requireLogin() {
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    window.location.assign(loginUrl(currentUrl));
  }

  async function cloneItinerary() {
    if (!user) {
      requireLogin();
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const cloned = await api.post<{ _id?: string; id?: string }>(
        `/itineraries/${itineraryId}/clone`,
      );
      toast.success("Itinerary cloned to your private plans.");
      const clonedId = cloned.id ?? cloned._id;
      if (clonedId) router.push(`/itineraries/${clonedId}`);
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p role="status" className="text-sm text-muted">Checking your account...</p>;
  }

  return (
    <div className="flex flex-col gap-3 sm:items-end">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="accent"
          loading={busy}
          onClick={() => void cloneItinerary()}
        >
          Clone itinerary
        </Button>
        {user ? (
          <ReportButton targetType="itinerary" targetId={itineraryId} />
        ) : (
          <Button type="button" variant="ghost" onClick={requireLogin}>
            Report
          </Button>
        )}
      </div>
      <FormErrors error={error} />
    </div>
  );
}
