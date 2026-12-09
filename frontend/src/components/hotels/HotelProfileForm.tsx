"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ImageUploader, type UploadedImage } from "@/components/uploads/ImageUploader";
import { CitySelect, CountrySelect } from "@/components/reference";
import { Button, Card, FormErrors, FormField, Input, Select, Textarea, fieldError } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";
import type { HotelProfile } from "./manager-types";

function referenceId(value: HotelProfile["cityId"] | HotelProfile["countryId"]): string {
  return typeof value === "string" ? value : value._id ?? "";
}

export function HotelProfileForm({ hotel }: { hotel: HotelProfile }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(hotel.name);
  const [address, setAddress] = useState(hotel.address);
  const [cityId, setCityId] = useState(referenceId(hotel.cityId));
  const [countryId, setCountryId] = useState(referenceId(hotel.countryId));
  const [description, setDescription] = useState(hotel.description);
  const [stars, setStars] = useState(String(hotel.stars));
  const [amenities, setAmenities] = useState(hotel.amenities.join(", "));
  const [images, setImages] = useState<UploadedImage[]>(hotel.photos ?? []);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.patch(`/hotels/${hotel._id}`, {
        name: name.trim(),
        address: address.trim(),
        cityId,
        countryId,
        description: description.trim(),
        stars: Number(stars),
        amenities: amenities.split(",").map((item) => item.trim()).filter(Boolean),
      });
      toast.success("Hotel profile saved");
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhoto(file: File): Promise<UploadedImage> {
    const formData = new FormData();
    formData.append("file", file);
    const updated = await api.upload<HotelProfile>(`/hotels/${hotel._id}/photos`, formData);
    const photo = updated.photos?.[updated.photos.length - 1];
    if (!photo) throw new Error("The server did not return the uploaded photo.");
    toast.success("Hotel photo uploaded");
    return photo;
  }

  async function removePhoto(photo: UploadedImage) {
    await api.delete(`/hotels/${hotel._id}/photos/${photo.id}`);
    toast.success("Hotel photo removed");
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-bold">Hotel profile</h2>
        <p className="mt-1 text-sm text-muted">These details appear on the public hotel page.</p>
        <form onSubmit={save} noValidate className="mt-5 space-y-4">
          <FormErrors error={error} fields={["name", "address", "cityId", "countryId", "description", "stars", "amenities"]} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Hotel name" htmlFor="hotel-name" required error={fieldError(error, "name")}>
              <Input id="hotel-name" value={name} required onChange={(event) => setName(event.target.value)} />
            </FormField>
            <FormField label="Star class" htmlFor="hotel-stars" required error={fieldError(error, "stars")}>
              <Select id="hotel-stars" value={stars} onChange={(event) => setStars(event.target.value)}>
                {[1, 2, 3, 4, 5].map((star) => <option key={star} value={star}>{star} star{star === 1 ? "" : "s"}</option>)}
              </Select>
            </FormField>
            <FormField label="Address" htmlFor="hotel-address" required error={fieldError(error, "address")}>
              <Input id="hotel-address" value={address} required onChange={(event) => setAddress(event.target.value)} />
            </FormField>
            <CountrySelect name="countryId" label="Country" value={countryId} error={fieldError(error, "countryId")} onChange={(value) => { setCountryId(value); setCityId(""); }} />
            <CitySelect name="cityId" label="City" countryId={countryId || undefined} value={cityId} error={fieldError(error, "cityId")} onChange={setCityId} />
            <FormField label="Amenities" htmlFor="hotel-amenities" hint="Separate amenities with commas." error={fieldError(error, "amenities")}>
              <Input id="hotel-amenities" value={amenities} placeholder="Wi-Fi, Pool, Restaurant" onChange={(event) => setAmenities(event.target.value)} />
            </FormField>
          </div>
          <FormField label="Description" htmlFor="hotel-description" required error={fieldError(error, "description")}>
            <Textarea id="hotel-description" value={description} required onChange={(event) => setDescription(event.target.value)} />
          </FormField>
          <div className="flex justify-end"><Button type="submit" variant="accent" loading={busy}>Save profile</Button></div>
        </form>
      </Card>

      <Card>
        <h2 className="text-xl font-bold">Hotel photos</h2>
        <p className="mb-5 mt-1 text-sm text-muted">Upload up to five JPG or PNG images, up to 5 MB each.</p>
        <ImageUploader value={images} onChange={setImages} onUpload={uploadPhoto} onRemove={removePhoto} maxCount={5} />
      </Card>
    </div>
  );
}
