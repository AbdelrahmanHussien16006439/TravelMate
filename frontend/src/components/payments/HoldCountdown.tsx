"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui";

export function HoldCountdown({ expiresAt, onExpired }: { expiresAt: string; onExpired?: () => void }) {
  const [remaining, setRemaining] = useState(() => Math.max(0, new Date(expiresAt).getTime() - Date.now()));
  const expiredNotified = useRef(false);

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  useEffect(() => {
    if (remaining === 0 && !expiredNotified.current) {
      expiredNotified.current = true;
      onExpired?.();
    }
  }, [remaining, onExpired]);

  const minutes = Math.floor(remaining / 60000).toString().padStart(2, "0");
  const seconds = Math.floor((remaining % 60000) / 1000).toString().padStart(2, "0");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-warning-soft px-4 py-3">
      <span className="text-sm font-semibold">Your booking is held for 10 minutes</span>
      <Badge tone={remaining > 0 ? "yellow" : "red"}>{remaining > 0 ? `${minutes}:${seconds} remaining` : "Hold expired"}</Badge>
    </div>
  );
}
