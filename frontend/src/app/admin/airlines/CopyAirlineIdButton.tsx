"use client";

import { useState } from "react";
import { Button, Icon } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";

export function CopyAirlineIdButton({ id }: { id: string }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      toast.success("Airline ID copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy the airline ID. Select and copy it manually.");
    }
  }

  return (
    <Button type="button" size="sm" variant="secondary" onClick={copy} aria-label={`Copy airline ID ${id}`}>
      <Icon name={copied ? "check" : "file"} className="h-4 w-4" />{copied ? "Copied" : "Copy"}
    </Button>
  );
}
