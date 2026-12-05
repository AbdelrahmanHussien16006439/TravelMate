"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api/client";
import { Button, FormErrors, FormField, Input, fieldError } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";

export function AirlineCreateForm() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const normalizedCode = code.trim().toUpperCase();
    if (!/^[A-Z]{2,3}$/.test(normalizedCode)) {
      setError(new Error("code must be 2 or 3 letters"));
      return;
    }
    setBusy(true);
    try {
      await api.post("/airlines", { name: name.trim(), code: normalizedCode });
      setName("");
      setCode("");
      toast.success("Airline created");
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormErrors error={error} fields={["name", "code"]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Airline name" htmlFor="airline-name" required error={fieldError(error, "name")}>
          <Input id="airline-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required autoComplete="organization" />
        </FormField>
        <FormField label="Airline code" htmlFor="airline-code" required hint="Two or three letters. The code must be unique." error={fieldError(error, "code")}>
          <Input
            id="airline-code"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase())}
            minLength={2}
            maxLength={3}
            pattern="[A-Za-z]{2,3}"
            required
            autoCapitalize="characters"
            autoComplete="off"
          />
        </FormField>
      </div>
      <div className="flex justify-end">
        <Button type="submit" variant="accent" loading={busy}>Create airline</Button>
      </div>
    </form>
  );
}
