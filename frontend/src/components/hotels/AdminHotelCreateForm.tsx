"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CitySelect, CountrySelect } from "@/components/reference";
import { Button, FormErrors, FormField, Input, Select, Textarea, fieldError } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";

export function AdminHotelCreateForm() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [cityId, setCityId] = useState("");
  const [countryId, setCountryId] = useState("");
  const [description, setDescription] = useState("");
  const [stars, setStars] = useState("3");
  const [amenitiesText, setAmenitiesText] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.post("/hotels", {
        name: name.trim(),
        address: address.trim(),
        cityId,
        countryId,
        description: description.trim(),
        stars: Number(stars),
        amenities: amenitiesText.split(",").map((amenity) => amenity.trim()).filter(Boolean),
      });
      toast.success("Hotel created");
      setName("");
      setAddress("");
      setCityId("");
      setCountryId("");
      setDescription("");
      setAmenitiesText("");
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormErrors error={error} fields={["name", "address", "cityId", "countryId", "description", "stars", "amenities"]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Hotel name" htmlFor="new-hotel-name" required error={fieldError(error, "name")}>
          <Input id="new-hotel-name" value={name} required onChange={(event) => setName(event.target.value)} />
        </FormField>
        <FormField label="Star class" htmlFor="new-hotel-stars" required error={fieldError(error, "stars")}>
          <Select id="new-hotel-stars" value={stars} onChange={(event) => setStars(event.target.value)}>
            {[1, 2, 3, 4, 5].map((star) => <option key={star} value={star}>{star} star{star === 1 ? "" : "s"}</option>)}
          </Select>
        </FormField>
        <FormField label="Address" htmlFor="new-hotel-address" required error={fieldError(error, "address")}>
          <Input id="new-hotel-address" value={address} required onChange={(event) => setAddress(event.target.value)} />
        </FormField>
        <CountrySelect name="countryId" label="Country" value={countryId} error={fieldError(error, "countryId")} onChange={(value) => { setCountryId(value); setCityId(""); }} />
        <CitySelect name="cityId" label="City" countryId={countryId || undefined} value={cityId} error={fieldError(error, "cityId")} onChange={setCityId} />
        <FormField label="Amenities" htmlFor="new-hotel-amenities" error={fieldError(error, "amenities")} hint="Separate amenities with commas.">
          <Input id="new-hotel-amenities" value={amenitiesText} placeholder="Wi-Fi, Pool, Restaurant" onChange={(event) => setAmenitiesText(event.target.value)} />
        </FormField>
      </div>
      <FormField label="Description" htmlFor="new-hotel-description" required error={fieldError(error, "description")}>
        <Textarea id="new-hotel-description" value={description} required onChange={(event) => setDescription(event.target.value)} />
      </FormField>
      <div className="flex justify-end"><Button type="submit" variant="accent" loading={busy}>Create hotel</Button></div>
    </form>
  );
}
