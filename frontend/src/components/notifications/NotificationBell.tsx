"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { Button, ErrorState, Icon, LoadingState } from "@/components/ui";
import type { NotificationItem, NotificationPage } from "./types";

function notificationId(notification: NotificationItem): string {
  return notification.id ?? notification._id ?? "";
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.messages.join(" ") : "Notifications could not be loaded.";
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get<NotificationPage>("/notifications", { query: { page: 1 } })
      .then((result) => {
        if (!active) return;
        setItems(result.data.slice(0, 5));
        setUnreadCount(result.unreadCount);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (active) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function markRead(notification: NotificationItem) {
    const id = notificationId(notification);
    if (!id || notification.isRead) return;
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((current) => current.map((item) => notificationId(item) === id ? { ...item, isRead: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        className="relative h-10 w-10 rounded-full p-0"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="inbox" className="h-5 w-5" />
        {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </Button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-3 shadow-xl">
          <div className="flex items-center justify-between gap-3 border-b border-border px-2 pb-3">
            <h2 className="font-bold">Notifications</h2>
            {unreadCount > 0 && <span className="text-xs font-semibold text-primary">{unreadCount} unread</span>}
          </div>
          {loading ? <div className="py-5"><LoadingState label="Loading notifications..." /></div> : null}
          {!loading && error ? <div className="py-3"><ErrorState title="Notifications unavailable" message={error} /></div> : null}
          {!loading && !error && items.length === 0 ? <p className="px-2 py-5 text-center text-sm text-muted">You are all caught up.</p> : null}
          {!loading && !error && items.length > 0 ? (
            <ul className="max-h-80 divide-y divide-border overflow-y-auto">
              {items.map((item) => {
                const id = notificationId(item);
                const content = (
                  <span className="block min-w-0 px-2 py-3">
                    <span className="flex items-start gap-2">
                      {!item.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm leading-5">{item.message}</span>
                        <span className="mt-1 block text-xs text-muted">{formatDateTime(item.createdAt)}</span>
                      </span>
                      {!item.isRead && <span className="text-xs font-semibold text-primary">Mark read</span>}
                    </span>
                  </span>
                );
                return (
                  <li key={id}>
                    {item.link ? (
                      <Link href={item.link} onClick={() => void markRead(item)} className="block rounded-xl hover:bg-background">{content}</Link>
                    ) : (
                      <button type="button" onClick={() => void markRead(item)} className="block w-full rounded-xl text-left hover:bg-background">{content}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : null}
          <Link href="/notifications" onClick={() => setOpen(false)} className="mt-2 flex min-h-10 items-center justify-center rounded-xl bg-primary-soft px-3 text-sm font-semibold text-primary hover:bg-primary/10">View all notifications</Link>
        </div>
      )}
    </div>
  );
}
