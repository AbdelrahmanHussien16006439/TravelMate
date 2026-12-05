"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ImageUploader, type UploadedImage } from "@/components/uploads/ImageUploader";
import { Button, Card, FormErrors, FormField, Input, fieldError } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";
import type { AirlineProfile } from "../types";

export function AirlineProfileForm({ airline }: { airline: AirlineProfile }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(airline.name);
  const [code, setCode] = useState(airline.code);
  const [images, setImages] = useState<UploadedImage[]>(airline.logoUrl ? [{ id: airline.logoUrl, url: airline.logoUrl }] : []);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.patch(`/airlines/${airline._id}`, { name: name.trim(), code: code.trim().toUpperCase() });
      toast.success("Airline profile saved");
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  async function uploadLogo(file: File): Promise<UploadedImage> {
    const formData = new FormData();
    formData.append("file", file);
    const updated = await api.upload<AirlineProfile>(`/airlines/${airline._id}/logo`, formData);
    if (!updated.logoUrl) throw new Error("The server did not return the uploaded logo.");
    toast.success("Airline logo updated");
    return { id: updated.logoUrl, url: updated.logoUrl };
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-bold">Profile details</h2>
        <p className="mt-1 text-sm text-muted">The airline name and code are shown to travellers.</p>
        <form onSubmit={saveProfile} noValidate className="mt-5 space-y-4">
          <FormErrors error={error} fields={["name", "code"]} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Airline name" htmlFor="airline-profile-name" required error={fieldError(error, "name")}>
              <Input id="airline-profile-name" value={name} maxLength={100} required onChange={(event) => setName(event.target.value)} />
            </FormField>
            <FormField label="Airline code" htmlFor="airline-profile-code" required hint="Two or three letters." error={fieldError(error, "code")}>
              <Input id="airline-profile-code" value={code} minLength={2} maxLength={3} required onChange={(event) => setCode(event.target.value.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase())} />
            </FormField>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="accent" loading={busy}>Save profile</Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="text-xl font-bold">Airline logo</h2>
        <p className="mb-5 mt-1 text-sm text-muted">Upload one JPG or PNG image up to 5 MB. To replace the current logo, remove its preview first, then upload the new image.</p>
        <ImageUploader
          value={images}
          onChange={setImages}
          onUpload={uploadLogo}
          maxCount={1}
        />
      </Card>
    </div>
  );
}
