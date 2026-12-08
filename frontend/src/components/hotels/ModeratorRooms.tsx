"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Badge, Button, ButtonLink, Card, EmptyState, FormErrors, FormField, Input, fieldError } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api/client";
import { formatMoney } from "@/lib/format";
import type { HotelRoom } from "./manager-types";

function NewRoomForm({ hotelId }: { hotelId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [beds, setBeds] = useState("1");
  const [maxOccupancy, setMaxOccupancy] = useState("2");
  const [pricePerNight, setPricePerNight] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.post(`/hotels/${hotelId}/rooms`, { name: name.trim(), type: type.trim(), beds: Number(beds), maxOccupancy: Number(maxOccupancy), pricePerNight: Number(pricePerNight) });
      toast.success("Room added");
      setName("");
      setType("");
      setBeds("1");
      setMaxOccupancy("2");
      setPricePerNight("");
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  const fields = ["name", "type", "beds", "maxOccupancy", "pricePerNight"];
  return (
    <Card>
      <h2 className="text-xl font-bold">Add a room</h2>
      <p className="mt-1 text-sm text-muted">Room names must be unique within this hotel.</p>
      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        <FormErrors error={error} fields={fields} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField label="Room name" htmlFor="room-name" required error={fieldError(error, "name")}><Input id="room-name" value={name} required onChange={(event) => setName(event.target.value)} /></FormField>
          <FormField label="Room type" htmlFor="room-type" required error={fieldError(error, "type")}><Input id="room-type" value={type} required onChange={(event) => setType(event.target.value)} placeholder="Deluxe" /></FormField>
          <FormField label="Beds" htmlFor="room-beds" required error={fieldError(error, "beds")}><Input id="room-beds" type="number" min={1} step={1} value={beds} required onChange={(event) => setBeds(event.target.value)} /></FormField>
          <FormField label="Maximum occupancy" htmlFor="room-occupancy" required error={fieldError(error, "maxOccupancy")}><Input id="room-occupancy" type="number" min={1} step={1} value={maxOccupancy} required onChange={(event) => setMaxOccupancy(event.target.value)} /></FormField>
          <FormField label="Price per night" htmlFor="room-price" required error={fieldError(error, "pricePerNight")}><Input id="room-price" type="number" min="0.01" step="0.01" value={pricePerNight} required onChange={(event) => setPricePerNight(event.target.value)} /></FormField>
        </div>
        <div className="flex justify-end"><Button type="submit" variant="accent" loading={busy}>Add room</Button></div>
      </form>
    </Card>
  );
}

function EditRoomForm({ room, hotelId, onDone }: { room: HotelRoom; hotelId: string; onDone: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [beds, setBeds] = useState(String(room.beds));
  const [maxOccupancy, setMaxOccupancy] = useState(String(room.maxOccupancy));
  const [pricePerNight, setPricePerNight] = useState(String(room.pricePerNight));
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.patch(`/hotels/${hotelId}/rooms/${room._id}`, { beds: Number(beds), maxOccupancy: Number(maxOccupancy), pricePerNight: Number(pricePerNight) });
      toast.success("Room updated");
      onDone();
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-5 space-y-4 border-t border-border pt-5">
      <FormErrors error={error} fields={["beds", "maxOccupancy", "pricePerNight"]} />
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Beds" htmlFor={`edit-beds-${room._id}`} error={fieldError(error, "beds")}><Input id={`edit-beds-${room._id}`} type="number" min={1} step={1} value={beds} onChange={(event) => setBeds(event.target.value)} /></FormField>
        <FormField label="Maximum occupancy" htmlFor={`edit-occupancy-${room._id}`} error={fieldError(error, "maxOccupancy")}><Input id={`edit-occupancy-${room._id}`} type="number" min={1} step={1} value={maxOccupancy} onChange={(event) => setMaxOccupancy(event.target.value)} /></FormField>
        <FormField label="Price per night" htmlFor={`edit-price-${room._id}`} error={fieldError(error, "pricePerNight")}><Input id={`edit-price-${room._id}`} type="number" min="0.01" step="0.01" value={pricePerNight} onChange={(event) => setPricePerNight(event.target.value)} /></FormField>
      </div>
      <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onDone}>Close</Button><Button type="submit" variant="accent" loading={busy}>Save changes</Button></div>
    </form>
  );
}

export function ModeratorRooms({ hotelId, rooms }: { hotelId: string; rooms: HotelRoom[] }) {
  const router = useRouter();
  const toast = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ room: HotelRoom; kind: "deactivate" | "delete" } | null>(null);
  const [error, setError] = useState<unknown>(null);

  async function confirmRoomAction() {
    if (!confirmAction) return;
    const { room, kind } = confirmAction;
    if (kind === "delete") await api.delete(`/hotels/${hotelId}/rooms/${room._id}`);
    else await api.patch(`/hotels/${hotelId}/rooms/${room._id}`, { isActive: false });
    toast.success(kind === "delete" ? "Room deleted" : "Room deactivated");
    setConfirmAction(null);
    router.refresh();
  }

  async function activate(room: HotelRoom) {
    setError(null);
    try {
      await api.patch(`/hotels/${hotelId}/rooms/${room._id}`, { isActive: true });
      toast.success("Room activated");
      router.refresh();
    } catch (cause) {
      setError(cause);
    }
  }

  return (
    <div className="space-y-6">
      <NewRoomForm hotelId={hotelId} />
      {error ? <FormErrors error={error} /> : null}
      {rooms.length === 0 ? (
        <EmptyState icon="hotel" title="No rooms yet" message="Add your first room above, then set the dates when it can be booked." />
      ) : (
        <section aria-label="Hotel rooms" className="space-y-3">
          {rooms.map((room) => (
            <Card key={room._id} className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">{room.name}</h2><Badge tone={room.isActive ? "green" : "gray"}>{room.isActive ? "Active" : "Inactive"}</Badge></div>
                  <p className="mt-1 text-sm text-muted">{room.type} · {room.beds} bed{room.beds === 1 ? "" : "s"} · Up to {room.maxOccupancy} guests</p>
                  <p className="mt-1 text-sm font-semibold">{formatMoney(room.pricePerNight)} <span className="font-normal text-muted">per night</span></p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setEditingId(editingId === room._id ? null : room._id)}>{editingId === room._id ? "Close editor" : "Edit"}</Button>
                  {room.isActive ? <Button type="button" variant="secondary" size="sm" onClick={() => setConfirmAction({ room, kind: "deactivate" })}>Deactivate</Button> : <Button type="button" variant="secondary" size="sm" onClick={() => void activate(room)}>Activate</Button>}
                  <Button type="button" variant="danger" size="sm" onClick={() => setConfirmAction({ room, kind: "delete" })}>Delete</Button>
                  <ButtonLink href={`/moderator/hotel/rooms/${room._id}/availability`} variant="ghost" size="sm">Availability</ButtonLink>
                </div>
              </div>
              {editingId === room._id && <EditRoomForm room={room} hotelId={hotelId} onDone={() => setEditingId(null)} />}
            </Card>
          ))}
        </section>
      )}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        danger={confirmAction?.kind === "delete"}
        title={confirmAction?.kind === "delete" ? "Delete room?" : "Deactivate room?"}
        message={confirmAction?.kind === "delete"
          ? `Delete ${confirmAction.room.name}? Rooms that have been reserved cannot be deleted.`
          : `Deactivate ${confirmAction?.room.name}? Guests will no longer see this room in search.`}
        confirmLabel={confirmAction?.kind === "delete" ? "Delete room" : "Deactivate room"}
        onConfirm={confirmRoomAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
