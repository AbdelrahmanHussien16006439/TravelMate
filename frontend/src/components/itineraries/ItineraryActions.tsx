"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { api } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";
export function ItineraryActions({ itineraryId, title }: { itineraryId: string; title: string }) {
  const [open, setOpen] = useState(false); const router = useRouter(); const toast = useToast();
  async function remove() { await api.delete(`/itineraries/${itineraryId}`, { confirm: true }); toast.success("Itinerary deleted."); setOpen(false); router.refresh(); }
  return <><Button variant="danger" size="sm" onClick={() => setOpen(true)}>Delete</Button><ConfirmDialog open={open} danger title="Delete itinerary?" message={`Delete “${title}”? This cannot be undone.`} confirmLabel="Delete itinerary" onConfirm={remove} onCancel={() => setOpen(false)} /></>;
}
