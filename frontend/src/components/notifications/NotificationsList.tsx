"use client";

import { useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { Button, Card, EmptyState, ErrorState, Icon } from "@/components/ui";
import type { NotificationItem } from "./types";
import { notificationHref } from "./notificationHref";

function notificationId(notification: NotificationItem): string {
  return notification.id ?? notification._id ?? "";
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.messages.join(" ") : "The notification could not be updated.";
}

export function NotificationsList({ initialItems, initialUnreadCount }: { initialItems: NotificationItem[]; initialUnreadCount: number }) {
  const [items, setItems] = useState(initialItems);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function markOneRead(notification: NotificationItem) {
    if (notification.isRead) return;
    setBusy(true);
    setError("");
    try {
      await api.patch(`/notifications/${notificationId(notification)}/read`);
      setItems((current) => current.map((item) => notificationId(item) === notificationId(notification) ? { ...item, isRead: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    if (unreadCount === 0) return;
    setBusy(true);
    setError("");
    try {
      await api.patch("/notifications/read-all");
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  if (items.length === 0) return <EmptyState title="You are all caught up" message="New booking and account updates will appear here." icon="inbox" />;

  return (
    <div className="space-y-4">
      {error && <ErrorState title="Could not update notifications" message={error} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{unreadCount} unread notification{unreadCount === 1 ? "" : "s"}</p>
        <Button variant="secondary" disabled={busy || unreadCount === 0} onClick={() => void markAllRead()}>Mark all as read</Button>
      </div>
      <ul className="space-y-3">
        {items.map((item) => {
          const href = notificationHref(item.link);
          return (
            <li key={notificationId(item)}>
              <Card className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className={`mt-1 rounded-xl p-2 ${item.isRead ? "bg-background text-muted" : "bg-primary-soft text-primary"}`}><Icon name={item.isRead ? "inbox" : "info"} className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    {href ? <Link href={href} className="font-semibold hover:text-primary">{item.message}</Link> : <p className="font-semibold">{item.message}</p>}
                    <p className="mt-1 text-sm text-muted">{formatDateTime(item.createdAt)}</p>
                  </div>
                  {!item.isRead && <Button size="sm" variant="ghost" disabled={busy} onClick={() => void markOneRead(item)}>Mark read</Button>}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
