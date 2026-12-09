"use client";

// Loads every airline or hotel from the admin lists (GET /api/airlines, GET /api/hotels) for dropdowns.
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { Paginated } from "@/types/api";

export interface Provider {
  _id: string;
  name: string;
  code?: string;
  isActive?: boolean;
  cityId?: { name?: string } | string;
}

/** `reloadKey`: change it to load the list again (e.g. after a provider is deactivated). */
export function useProviders(kind: "airline" | "hotel", reloadKey = 0) {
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
        const all = [...first.data, ...rest.flatMap((page) => page.data)];
        if (active) setProviders(all.sort((a, b) => a.name.localeCompare(b.name)));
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
  }, [kind, reloadKey]);

  return { providers, loading, error };
}

export function providerLabel(provider: Provider): string {
  if (provider.code) return `${provider.name} (${provider.code})`;
  const city = typeof provider.cityId === "object" ? provider.cityId?.name : undefined;
  return city ? `${provider.name} · ${city}` : provider.name;
}
