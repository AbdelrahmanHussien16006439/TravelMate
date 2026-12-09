export function notificationHref(link: string | null | undefined): string | undefined {
  if (!link) return undefined;
  if (link.startsWith("/flight-bookings") || link.startsWith("/hotel-bookings")) {
    return `/my${link}`;
  }
  return link;
}
