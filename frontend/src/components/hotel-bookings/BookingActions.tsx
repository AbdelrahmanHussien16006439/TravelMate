"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api/client";
import { Button, ErrorState, FormErrors, FormField, Select, Textarea, fieldError } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { formatMoney } from "@/lib/format";
import type { BookingReview, HotelBookingDetail, RefundPreview } from "./types";

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.messages.join(" ") : "The request could not be completed.";
}

function CancelBookingAction({ booking }: { booking: HotelBookingDetail }) {
  const [preview, setPreview] = useState<RefundPreview | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function loadPreview() {
    setLoadingPreview(true);
    setPreviewError("");
    try {
      const result = await api.get<RefundPreview>(`/hotel-bookings/${booking._id}/refund-preview`);
      setPreview(result);
      setConfirmOpen(true);
    } catch (error) {
      setPreviewError(errorMessage(error));
    } finally {
      setLoadingPreview(false);
    }
  }

  async function cancelBooking() {
    await api.post(`/hotel-bookings/${booking._id}/cancel`, { confirm: true });
    setConfirmOpen(false);
    toast.success("Your hotel reservation has been cancelled.");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <Button variant="danger" onClick={() => void loadPreview()} loading={loadingPreview}>Preview cancellation</Button>
      {previewError && <ErrorState title="Refund preview unavailable" message={previewError} />}
      <ConfirmDialog
        open={confirmOpen}
        danger
        title="Cancel this reservation?"
        message={preview ? `This cancels the entire reservation. The estimated refund is ${formatMoney(preview.refundAmount, preview.currency)} (${preview.refundPercent}%).` : "This cancels the entire reservation."}
        confirmLabel="Cancel reservation"
        onConfirm={cancelBooking}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function ReviewEditor({ bookingId, initialReview }: { bookingId: string; initialReview: BookingReview | null }) {
  const [review, setReview] = useState(initialReview);
  const [rating, setRating] = useState(String(initialReview?.rating ?? 5));
  const [text, setText] = useState(initialReview?.text ?? "");
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const body = { rating: Number(rating), text };
      const updated = review
        ? await api.patch<BookingReview>(`/reviews/${review.id}`, body)
        : await api.post<BookingReview>(`/hotel-bookings/${bookingId}/review`, body);
      setReview(updated);
      toast.success(review ? "Your review has been updated." : "Your review has been added.");
      router.refresh();
    } catch (requestError) {
      setError(requestError);
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteReview() {
    if (!review) return;
    await api.delete(`/reviews/${review.id}`);
    setReview(null);
    setRating("5");
    setText("");
    setDeleteOpen(false);
    toast.success("Your review has been deleted.");
    router.refresh();
  }

  return (
    <section className="space-y-4 border-t border-border pt-6">
      <div>
        <h2 className="text-xl font-bold">{review ? "Your review" : "Review your stay"}</h2>
        <p className="mt-1 text-sm text-muted">Share feedback about your completed stay. You can edit or remove your review later.</p>
      </div>
      <form noValidate onSubmit={submitReview} className="space-y-4">
        <FormErrors error={error} fields={["rating", "text"]} />
        <FormField label="Rating" htmlFor="review-rating" required error={fieldError(error, "rating")}>
          <Select id="review-rating" value={rating} onChange={(event) => setRating(event.target.value)}>
            {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
          </Select>
        </FormField>
        <FormField label="Review" htmlFor="review-text" error={fieldError(error, "text")} hint="Optional, up to 1,000 characters.">
          <Textarea id="review-text" value={text} maxLength={1000} onChange={(event) => setText(event.target.value)} placeholder="What did you think of your stay?" />
        </FormField>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="accent" loading={submitting}>{review ? "Save changes" : "Submit review"}</Button>
          {review && <Button type="button" variant="danger" onClick={() => setDeleteOpen(true)}>Delete review</Button>}
        </div>
      </form>
      <ConfirmDialog
        open={deleteOpen}
        danger
        title="Delete your review?"
        message="This permanently removes your review and updates the hotel's average rating."
        confirmLabel="Delete review"
        onConfirm={deleteReview}
        onCancel={() => setDeleteOpen(false)}
      />
    </section>
  );
}

export function BookingActions({ booking }: { booking: HotelBookingDetail }) {
  return (
    <div className="space-y-8">
      {booking.status === "confirmed" && <CancelBookingAction booking={booking} />}
      {booking.status === "completed" && <ReviewEditor bookingId={booking._id} initialReview={booking.review} />}
    </div>
  );
}
