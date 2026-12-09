"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CountrySelect } from "@/components/reference";
import { Button, Card, FormErrors, FormField, Input, fieldError } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";

export function ItineraryCreateForm() {
  const router = useRouter(); const toast = useToast();
  const [title, setTitle] = useState(""); const [countryIds, setCountryIds] = useState([""]);
  const [startDate, setStartDate] = useState(""); const [error, setError] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  const updateCountry = (index: number, value: string) => setCountryIds((items) => items.map((item, i) => i === index ? value : item));
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(null);
    try {
      const itinerary = await api.post<{ _id?: string; id?: string }>("/itineraries", { title, countryIds: countryIds.filter(Boolean), startDate });
      toast.success("Itinerary created."); router.push(`/itineraries/${itinerary.id ?? itinerary._id}`); router.refresh();
    } catch (cause) { setError(cause); } finally { setBusy(false); }
  }
  return <Card className="max-w-2xl"><form onSubmit={submit} className="space-y-5">
    <FormErrors error={error} fields={["title", "countryIds", "startDate"]} />
    <FormField label="Itinerary title" htmlFor="title" required error={fieldError(error, "title")}><Input id="title" name="title" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} required /></FormField>
    <div className="space-y-3"><p className="text-sm font-semibold">Countries <span className="text-danger">*</span></p>
      {countryIds.map((countryId, index) => <div key={index} className="flex items-end gap-2"><div className="min-w-0 flex-1"><CountrySelect name={`country-${index}`} label={`Country ${index + 1}`} value={countryId} onChange={(value) => updateCountry(index, value)} error={index === 0 ? fieldError(error, "countryIds") : undefined} /></div>{countryIds.length > 1 && <Button type="button" variant="secondary" size="sm" onClick={() => setCountryIds((items) => items.filter((_, i) => i !== index))}>Remove</Button>}</div>)}
      <Button type="button" variant="secondary" size="sm" onClick={() => setCountryIds((items) => [...items, ""])}>Add another country</Button>
      {countryIds.every((item) => !item) && fieldError(error, "countryIds") && <p className="text-sm text-danger">{fieldError(error, "countryIds")}</p>}
    </div>
    <FormField label="Start date" htmlFor="startDate" required error={fieldError(error, "startDate")}><Input id="startDate" name="startDate" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required /></FormField>
    <p className="text-sm text-muted">New itineraries are private. You can make this itinerary public in its editor.</p>
    <Button type="submit" variant="accent" loading={busy}>Create itinerary</Button>
  </form></Card>;
}
