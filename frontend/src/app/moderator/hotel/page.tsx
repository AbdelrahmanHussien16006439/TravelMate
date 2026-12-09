import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Card, EmptyState, ErrorState, Icon, PageHeader } from "@/components/ui";
import type { HotelRoom } from "@/components/hotels/manager-types";
import { getModeratorHotel } from "@/components/hotels/moderator-data";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel overview" };

const links = [
  { href: "/moderator/hotel/profile", icon: "hotel" as const, title: "Hotel profile", text: "Update the public profile, location, amenities, and photos." },
  { href: "/moderator/hotel/policies", icon: "refund" as const, title: "Policies", text: "Set check-in and check-out times and cancellation refunds." },
  { href: "/moderator/hotel/rooms", icon: "hotel" as const, title: "Rooms", text: "Create rooms, update prices and occupancy, and manage availability." },
  { href: "/moderator/hotel/availability", icon: "calendar" as const, title: "Availability calendar", text: "Review each room's daily status and reservation references." },
];

export default async function HotelModeratorPage() {
  const linked = await getModeratorHotel();
  if (!linked) return <ErrorState title="Hotel account not linked" message="Your moderator account is not connected to a hotel. Ask an administrator to update your account." />;

  let rooms: HotelRoom[];
  try {
    rooms = await serverApi.get<HotelRoom[]>(`/hotels/${linked.hotelId}/rooms`);
  } catch (cause) {
    return <ErrorState title="Hotel overview could not be loaded" message={cause instanceof Error ? cause.message : "Please try again."} />;
  }

  const activeRooms = rooms.filter((room) => room.isActive).length;
  const inactiveRooms = rooms.length - activeRooms;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Hotel operations" title="Overview" description={`Manage ${linked.hotel.name}'s profile, policies, rooms and availability.`} />
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary"><Icon name="hotel" className="h-8 w-8" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wider text-accent">Your hotel</p>
            <h2 className="mt-1 text-2xl font-extrabold">{linked.hotel.name}</h2>
            <p className="mt-1 text-sm text-muted">{linked.hotel.address}</p>
          </div>
          <Badge tone={linked.hotel.isActive ? "green" : "gray"}>{linked.hotel.isActive ? "Active" : "Inactive"}</Badge>
        </div>
      </Card>

      <section aria-label="Room summary" className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total rooms", value: rooms.length, icon: "hotel" as const, tone: "bg-primary-soft text-primary" },
          { label: "Active rooms", value: activeRooms, icon: "checkCircle" as const, tone: "bg-success-soft text-success" },
          { label: "Inactive rooms", value: inactiveRooms, icon: "alert" as const, tone: "bg-background text-muted" },
        ].map((stat) => (
          <Card key={stat.label} className="p-5">
            <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-muted">{stat.label}</p><p className="mt-1 text-3xl font-extrabold">{stat.value}</p></div><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.tone}`}><Icon name={stat.icon} /></span></div>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Hotel management links">
        {links.map((item) => (
          <Link key={item.href} href={item.href} className="group rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 sm:p-6">
            <div className="flex items-center gap-3"><Icon name={item.icon} className="text-primary" /><h2 className="font-bold">{item.title}</h2></div>
            <p className="mt-2 text-sm text-muted">{item.text}</p>
            <p className="mt-4 text-sm font-semibold text-primary group-hover:underline">Manage {item.title.toLowerCase()}</p>
          </Link>
        ))}
      </section>

      {rooms.length === 0 && <EmptyState icon="hotel" title="No rooms added yet" message="Create your first room to start setting its nightly price and bookable dates." />}
    </div>
  );
}
