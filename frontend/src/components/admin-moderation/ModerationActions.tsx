"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { Badge, Button, FormErrors, FormField, Input, Select } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { providerLabel, useProviders } from "./useProviders";

type ReportAction = "dismiss" | "hide" | "delete";
function useAdminAction() {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      const message = typeof result === "object" && result !== null && "message" in result && typeof result.message === "string" ? result.message : success;
      toast.success(message);
      router.refresh();
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, setError, run };
}

export function ReportActions({ reportId, targetType }: { reportId: string; targetType: string }) {
  const { busy, error, setError, run } = useAdminAction();
  const [dialog, setDialog] = useState<ReportAction | null>(null);

  const close = () => { if (!busy) { setDialog(null); setError(null); } };
  const resolve = () => run(() => api.patch(`/admin/reports/${reportId}`, { action: dialog }), `Report for ${targetType} resolved`).then(close);

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setDialog("dismiss")}>Dismiss</Button>
        <Button size="sm" variant="secondary" onClick={() => setDialog("hide")}>Hide</Button>
        <Button size="sm" variant="danger" onClick={() => setDialog("delete")}>Delete</Button>
      </div>
      <ConfirmDialog
        open={dialog !== null}
        danger={dialog === "delete"}
        title={dialog === "dismiss" ? "Dismiss this report?" : `${dialog === "hide" ? "Hide" : "Delete"} the reported ${targetType}?`}
        message={<>
          <p>
            {dialog === "dismiss"
              ? `The ${targetType} stays visible and the report is closed.`
              : dialog === "hide"
                ? `The ${targetType} is hidden from everyone and the report is closed. You can restore it from the Content page.`
                : `The ${targetType} is permanently deleted and the report is closed. This cannot be undone.`}
          </p>
          <FormErrors error={error} />
        </>}
        confirmLabel={dialog === "dismiss" ? "Dismiss" : dialog === "hide" ? "Hide" : "Delete"}
        onConfirm={resolve}
        onCancel={close}
      />
    </>
  );
}

/** Accepts a bare ID or a pasted link such as /blog/<id> and returns the ID (24 hex characters). */
function extractId(value: string): string {
  const matches = value.match(/[a-f0-9]{24}/gi);
  return matches ? matches[matches.length - 1] : value.trim();
}

const CONTENT_LABELS: Record<string, string> = { post: "post", comment: "comment", review: "review", itinerary: "itinerary" };

export function ContentActions() {
  const { busy, error, run } = useAdminAction();
  const [type, setType] = useState("post");
  const [input, setInput] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const id = extractId(input);

  const hide = () => run(() => api.patch(`/admin/content/${type}/${id}/hide`, { hidden: true }), "Content hidden").catch(() => undefined);
  const unhide = () => run(() => api.patch(`/admin/content/${type}/${id}/hide`, { hidden: false }), "Content restored").catch(() => undefined);
  const remove = () => run(() => api.delete(`/admin/content/${type}/${id}`), "Content deleted").then(() => setDialogOpen(false));
  const valid = /^[a-f0-9]{24}$/i.test(id);

  return (
    <div className="max-w-2xl space-y-5 rounded-3xl border border-border bg-surface p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <FormField label="Content type" htmlFor="contentType">
          <Select id="contentType" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="post">Post</option>
            <option value="comment">Comment</option>
            <option value="review">Review</option>
            <option value="itinerary">Itinerary</option>
          </Select>
        </FormField>
        <FormField
          label="Link or ID"
          htmlFor="contentId"
          hint="Paste the content's link (for example a story page) or its ID from a report."
          error={input.trim() && !valid ? "This does not look like a valid link or ID" : undefined}
        >
          <Input id="contentId" value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://…/blog/…" />
        </FormField>
      </div>
      <FormErrors error={error} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={!valid || busy} onClick={hide}>Hide</Button>
        <Button variant="secondary" disabled={!valid || busy} onClick={unhide}>Unhide</Button>
        <Button variant="danger" disabled={!valid || busy} onClick={() => setDialogOpen(true)}>Delete</Button>
      </div>
      <ConfirmDialog open={dialogOpen} danger title="Delete this content?" message={`This permanently deletes the selected ${CONTENT_LABELS[type] ?? type}.`} confirmLabel="Delete" onConfirm={remove} onCancel={() => setDialogOpen(false)} />
    </div>
  );
}

export function ProviderActions() {
  const { busy, error, setError, run } = useAdminAction();
  const [type, setType] = useState<"airline" | "hotel">("airline");
  const [id, setId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [action, setAction] = useState<"deactivate" | "reactivate" | null>(null);
  const { providers, loading, error: listError } = useProviders(type, reloadKey);
  const selected = providers.find((provider) => provider._id === id);
  const close = () => { if (!busy) { setAction(null); setError(null); } };
  const execute = () =>
    run(() => api.patch(`/admin/providers/${type}/${id}/${action}`), `${selected?.name ?? "Provider"} ${action === "deactivate" ? "deactivated" : "reactivated"}`)
      .then(() => { setReloadKey((key) => key + 1); close(); });

  return (
    <div className="max-w-2xl space-y-5 rounded-3xl border border-border bg-surface p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <FormField label="Provider type" htmlFor="providerType">
          <Select id="providerType" value={type} onChange={(e) => { setType(e.target.value as "airline" | "hotel"); setId(""); }}>
            <option value="airline">Airline</option>
            <option value="hotel">Hotel</option>
          </Select>
        </FormField>
        <FormField label={type === "airline" ? "Airline" : "Hotel"} htmlFor="providerId">
          <Select id="providerId" value={id} onChange={(e) => setId(e.target.value)} disabled={loading || providers.length === 0}>
            <option value="">{loading ? `Loading ${type}s…` : providers.length === 0 ? `No ${type}s yet` : `Choose ${type === "airline" ? "an" : "a"} ${type}`}</option>
            {providers.map((provider) => (
              <option key={provider._id} value={provider._id}>
                {providerLabel(provider)}{provider.isActive === false ? " — inactive" : ""}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      {selected && (
        <p className="flex items-center gap-2 text-sm text-muted">
          Current status:
          <Badge tone={selected.isActive === false ? "red" : "green"}>{selected.isActive === false ? "Inactive" : "Active"}</Badge>
        </p>
      )}
      <FormErrors error={listError ?? error} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={!selected || selected.isActive === false || busy} onClick={() => setAction("deactivate")}>Deactivate</Button>
        <Button variant="secondary" disabled={!selected || selected.isActive !== false || busy} onClick={() => setAction("reactivate")}>Reactivate</Button>
      </div>
      <ConfirmDialog
        open={action !== null}
        danger={action === "deactivate"}
        title={`${action === "deactivate" ? "Deactivate" : "Reactivate"} ${selected?.name ?? "this provider"}?`}
        message={action === "deactivate"
          ? `Travellers will no longer see this ${type} in search results or be able to book it. Existing bookings are kept.`
          : `This ${type} will appear in search results again and can be booked.`}
        confirmLabel={action === "deactivate" ? "Deactivate" : "Reactivate"}
        onConfirm={execute}
        onCancel={close}
      />
    </div>
  );
}
