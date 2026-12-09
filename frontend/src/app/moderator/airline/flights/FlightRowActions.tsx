"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import type { FlightStatus } from "./types";

export function FlightRowActions({ id, flightNumber, status }: { id: string; flightNumber: string; status: FlightStatus }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);

  if (status !== "scheduled") return <Button disabled variant="danger" size="sm">Cancel</Button>;

  async function cancelFlight() {
    await api.post(`/flights/${id}/cancel`, { confirm: true });
    setOpen(false);
    toast.success(`Flight ${flightNumber} cancelled. Bookings will be refunded.`);
    router.refresh();
  }

  return (
    <>
      <Button variant="danger" size="sm" onClick={() => setOpen(true)}>Cancel</Button>
      <ConfirmDialog
        open={open}
        title={`Cancel flight ${flightNumber}?`}
        message="The flight will be removed from search. Confirmed bookings will be cancelled and fully refunded, pending seat holds will be released, and passengers will be notified."
        confirmLabel="Cancel flight"
        danger
        onConfirm={cancelFlight}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
