"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api/client";
import { Button, ErrorState, FormErrors } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { formatMoney } from "@/lib/format";
import type { FlightRefundPreview } from "./types";

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.messages.join(" ");
  if (error instanceof Error) return error.message;
  return "The request could not be completed.";
}

export function FlightBookingActions({
  bookingId,
  bookingReference,
  status,
}: {
  bookingId: string;
  bookingReference: string | null;
  status: string;
}) {
  const [preview, setPreview] = useState<FlightRefundPreview | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [actionError, setActionError] = useState<unknown>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingTicket, setLoadingTicket] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function showRefundPreview() {
    setLoadingPreview(true);
    setPreviewError("");
    try {
      const result = await api.get<FlightRefundPreview>(
        `/flight-bookings/${bookingId}/refund-preview`,
      );
      setPreview(result);
      setConfirmOpen(true);
    } catch (error) {
      setPreviewError(getErrorMessage(error));
    } finally {
      setLoadingPreview(false);
    }
  }

  async function cancelBooking() {
    setActionError(null);
    await api.post(`/flight-bookings/${bookingId}/cancel`, { confirm: true });
    setConfirmOpen(false);
    toast.success("Your flight booking has been cancelled.");
    router.refresh();
  }

  async function downloadTicket() {
    setLoadingTicket(true);
    setActionError(null);
    try {
      const safeReference = bookingReference ?? bookingId;
      await api.download(
        `/flight-bookings/${bookingId}/e-ticket`,
        `e-ticket-${safeReference}.pdf`,
      );
    } catch (error) {
      setActionError(error);
    } finally {
      setLoadingTicket(false);
    }
  }

  if (status !== "confirmed") return null;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">Booking actions</h2>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button
          variant="secondary"
          onClick={() => void downloadTicket()}
          loading={loadingTicket}
        >
          Download e-ticket
        </Button>
        <Button
          variant="danger"
          onClick={() => void showRefundPreview()}
          loading={loadingPreview}
        >
          Preview cancellation
        </Button>
      </div>
      {previewError && (
        <ErrorState title="Refund preview unavailable" message={previewError} />
      )}
      <FormErrors error={actionError} />
      <ConfirmDialog
        open={confirmOpen}
        danger
        title="Cancel this flight booking?"
        message={preview ? (
          <span>
            This cancels the whole booking. The estimated refund is{" "}
            {formatMoney(preview.refundAmount, preview.currency)} ({preview.refundPercent}%).
          </span>
        ) : "This cancels the whole flight booking."}
        confirmLabel="Cancel booking"
        onConfirm={cancelBooking}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
