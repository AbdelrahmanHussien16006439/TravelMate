"use client";

// Create an airline or hotel moderator (ACC-13). The backend checks the provider exists (404 otherwise).
// The airline / hotel is picked from the admin lists (GET /api/airlines, GET /api/hotels).
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { isValidPassword, PASSWORD_HINT } from "@/lib/labels";
import { Button, FormErrors, FormField, Input, Select, fieldError } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import type { Paginated } from "@/types/api";

type ModeratorRole = "airline_moderator" | "hotel_moderator";

interface Provider {
  _id: string;
  name: string;
  code?: string;
  cityId?: { name?: string } | string;
}

/** Loads every page of the admin airline or hotel list for the dropdown. */
function useProviders(kind: "airline" | "hotel") {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    const path = kind === "airline" ? "/airlines" : "/hotels";
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const first = await api.get<Paginated<Provider>>(path, { query: { page: 1 } });
        const rest = await Promise.all(
          Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) =>
            api.get<Paginated<Provider>>(path, { query: { page: i + 2 } }),
          ),
        );
        if (active) setProviders([...first.data, ...rest.flatMap((page) => page.data)]);
      } catch (err) {
        if (active) setError(err);
      } finally {
        if (active) setLoading(false);
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [kind]);

  return { providers, loading, error };
}

function providerLabel(provider: Provider): string {
  if (provider.code) return `${provider.name} (${provider.code})`;
  const city = typeof provider.cityId === "object" ? provider.cityId?.name : undefined;
  return city ? `${provider.name} · ${city}` : provider.name;
}

const EMPTY = { name: "", email: "", role: "airline_moderator" as ModeratorRole, providerId: "", temporaryPassword: "" };

export function CreateModeratorForm() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [created, setCreated] = useState<{ name: string; email: string } | null>(null);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = "name is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = "email must be a valid email address";
    if (!form.providerId) errors.providerId = `Choose the ${form.role === "airline_moderator" ? "airline" : "hotel"} this moderator manages`;
    if (!isValidPassword(form.temporaryPassword)) errors.temporaryPassword = `temporaryPassword: ${PASSWORD_HINT}`;
    setLocalErrors(errors);
    if (Object.keys(errors).length) return;

    setBusy(true);
    try {
      await api.post("/admin/moderators", { ...form, name: form.name.trim(), providerId: form.providerId.trim() });
      toast.success(`Moderator ${form.name} created`);
      setCreated({ name: form.name, email: form.email });
      setForm(EMPTY);
    } catch (err) {
      setError(err); // 404 provider not found, 409 email taken...
    } finally {
      setBusy(false);
    }
  }

  const errorFor = (field: string) => localErrors[field] ?? fieldError(error, field);
  const provider = form.role === "airline_moderator" ? "airline" : "hotel";
  const { providers, loading: providersLoading, error: providersError } = useProviders(provider);

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {created && (
        <p className="rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success">
          {created.name} ({created.email}) can now log in with the temporary password.{" "}
          <Link href="/admin/accounts" className="underline">See accounts</Link>
        </p>
      )}
      <FormErrors error={error} fields={["name", "email", "providerId", "temporaryPassword"]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Full name" htmlFor="name" required error={errorFor("name")}>
          <Input id="name" maxLength={100} value={form.name} onChange={set("name")} />
        </FormField>
        <FormField label="Email" htmlFor="email" required error={errorFor("email")}>
          <Input id="email" type="email" value={form.email} onChange={set("email")} autoComplete="off" />
        </FormField>
      </div>
      <FormField label="Moderates" htmlFor="role" required>
        <Select id="role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as ModeratorRole, providerId: "" }))}>
          <option value="airline_moderator">An airline</option>
          <option value="hotel_moderator">A hotel</option>
        </Select>
      </FormField>
      <FormField
        label={provider === "airline" ? "Airline" : "Hotel"}
        htmlFor="providerId"
        required
        hint={`The ${provider} this moderator will manage.`}
        error={errorFor("providerId")}
      >
        <Select id="providerId" value={form.providerId} onChange={set("providerId")} disabled={providersLoading || providers.length === 0}>
          <option value="">
            {providersLoading ? `Loading ${provider}s…` : providers.length === 0 ? `No ${provider}s yet` : `Choose a ${provider}`}
          </option>
          {providers.map((item) => (
            <option key={item._id} value={item._id}>{providerLabel(item)}</option>
          ))}
        </Select>
      </FormField>
      {providersError ? <FormErrors error={providersError} /> : null}
      <FormField label="Temporary password" htmlFor="temporaryPassword" required hint={PASSWORD_HINT} error={errorFor("temporaryPassword")}>
        <Input id="temporaryPassword" value={form.temporaryPassword} onChange={set("temporaryPassword")} autoComplete="off" />
      </FormField>
      <div className="flex justify-end">
        <Button type="submit" loading={busy}>Create moderator</Button>
      </div>
    </form>
  );
}
