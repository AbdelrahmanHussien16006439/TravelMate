import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Card, ErrorState, Icon, PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/server";
import { serverApi } from "@/lib/api/server";
import type { Paginated } from "@/types/api";
import type { AirlineProfile } from "./types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Airline overview" };

interface FlightListItem {
  status: "scheduled" | "cancelled" | "departed";
}

export default async function AirlineOverviewPage() {
  const user = await getCurrentUser();
  if (!user?.providerId) {
    return <ErrorState title="Airline account not linked" message="Your moderator account is not connected to an airline. Ask an administrator to update your account." />;
  }

  const [airline, scheduled, cancelled] = await Promise.all([
    serverApi.get<AirlineProfile>(`/airlines/${user.providerId}`),
    serverApi.get<Paginated<FlightListItem>>("/flights/mine", { query: { status: "scheduled", page: 1 } }),
    serverApi.get<Paginated<FlightListItem>>("/flights/mine", { query: { status: "cancelled", page: 1 } }),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Airline moderator" title="Overview" description={`Manage ${airline.name}'s profile, policies and scheduled flights.`} />

      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-primary-soft text-primary">
            {airline.logoUrl ? (
              <Image unoptimized src={airline.logoUrl} alt={`${airline.name} logo`} width={96} height={96} className="h-full w-full object-contain p-2" />
            ) : <Icon name="plane" className="h-10 w-10" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-accent">Your airline</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-extrabold">{airline.name}</h2>
              <Badge tone="blue">{airline.code}</Badge>
            </div>
          </div>
          <Link href="/moderator/airline/profile" className="rounded-full border border-border bg-surface px-5 py-2.5 text-center text-sm font-semibold transition hover:border-primary/40 hover:text-primary">Edit profile</Link>
        </div>
      </Card>

      <section aria-label="Flight statistics" className="grid gap-4 sm:grid-cols-2">
        <Link href="/moderator/airline/flights?status=scheduled" className="group rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-sm font-semibold text-muted">Scheduled flights</p><p className="mt-1 text-3xl font-extrabold">{scheduled.total}</p></div>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-success-soft text-success"><Icon name="calendar" /></span>
          </div>
          <p className="mt-4 text-sm font-semibold text-primary group-hover:underline">Manage flights</p>
        </Link>
        <Link href="/moderator/airline/flights?status=cancelled" className="group rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-sm font-semibold text-muted">Cancelled flights</p><p className="mt-1 text-3xl font-extrabold">{cancelled.total}</p></div>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft text-danger"><Icon name="ticket" /></span>
          </div>
          <p className="mt-4 text-sm font-semibold text-primary group-hover:underline">View flight list</p>
        </Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Airline management links">
        <Link href="/moderator/airline/profile" className="group rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 sm:p-6">
          <div className="flex items-center gap-3"><Icon name="user" className="text-primary" /><h2 className="font-bold">Airline profile</h2></div>
          <p className="mt-2 text-sm text-muted">Update the airline name, code and logo.</p>
          <p className="mt-4 text-sm font-semibold text-primary group-hover:underline">Edit profile</p>
        </Link>
        <Link href="/moderator/airline/policies" className="group rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 sm:p-6">
          <div className="flex items-center gap-3"><Icon name="refund" className="text-primary" /><h2 className="font-bold">Baggage & cancellation</h2></div>
          <p className="mt-2 text-sm text-muted">Set extra bag limits and refund tiers.</p>
          <p className="mt-4 text-sm font-semibold text-primary group-hover:underline">Manage policies</p>
        </Link>
      </section>
    </div>
  );
}
