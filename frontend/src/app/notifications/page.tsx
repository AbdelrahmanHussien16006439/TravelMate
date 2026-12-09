import { EmptyState, ErrorState, PageHeader, Pagination } from "@/components/ui";
import { NotificationsList } from "@/components/notifications/NotificationsList";
import type { NotificationPage } from "@/components/notifications/types";
import { ApiError, serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Notifications",
  description: "View updates about your bookings and account.",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const parsedPage = Number.parseInt(first(params.page) ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  let result: NotificationPage;

  try {
    result = await serverApi.get<NotificationPage>("/notifications", { query: { page } });
  } catch (error) {
    const message = error instanceof ApiError ? error.messages.join(" ") : "Your notifications could not be loaded.";
    return (
      <div>
        <PageHeader title="Notifications" description="Updates about your bookings and account." eyebrow="Your account" />
        <ErrorState title="Notifications unavailable" message={message} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Notifications" description="Updates about your bookings and account." eyebrow="Your account" />
      {result.data.length === 0 && result.total === 0 ? (
        <EmptyState title="No notifications yet" message="New booking and account updates will appear here." icon="inbox" />
      ) : (
        <>
          <NotificationsList key={page} initialItems={result.data} initialUnreadCount={result.unreadCount} />
          <Pagination page={result.page} totalPages={result.totalPages} basePath="/notifications" />
        </>
      )}
    </div>
  );
}
