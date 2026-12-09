"use client";

import { useEffect, useState } from "react";
import { CitySelect, CurrencySelect } from "@/components/reference";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormErrors,
  FormField,
  Input,
  Select,
  Textarea,
  fieldError,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { api } from "@/lib/api/client";
import { formatDate, formatMoney } from "@/lib/format";
import type { Paginated } from "@/types/api";
import type { ReferenceOption } from "@/components/reference";
import type { Itinerary, ItineraryDay, BudgetEntry, TransportCost } from "./types";

let cityNameRequest: Promise<Record<string, string>> | null = null;

function loadCityNameMap(): Promise<Record<string, string>> {
  cityNameRequest ??= (async () => {
    const firstPage = await api.get<Paginated<ReferenceOption>>("/cities", {
      query: { page: 1 },
    });
    const pageNumbers = Array.from(
      { length: Math.max(0, firstPage.totalPages - 1) },
      (_, index) => index + 2,
    );
    const otherPages = await Promise.all(
      pageNumbers.map((page) =>
        api.get<Paginated<ReferenceOption>>("/cities", { query: { page } }),
      ),
    );
    const cities = [...firstPage.data, ...otherPages.flatMap((page) => page.data)];

    return Object.fromEntries(
      cities.flatMap((city) => [
        [city._id, city.name],
        ...(typeof city.cityId === "string" ? [[city.cityId, city.name] as const] : []),
      ]),
    );
  })();

  return cityNameRequest;
}

interface BudgetSummary {
  currency: string;
  rateDate: string;
  total: number;
  byCategory: Array<{ category: string; amount: number }>;
  byDay: Array<{ dayNumber: number; date: string; total: number }>;
  byGroup: Array<{
    cityId: { name?: string } | string;
    fromDay: number;
    toDay: number;
    dayCount: number;
    budgetSubtotal: number;
  }>;
}

type DeleteTarget = { kind: "budget" | "transport"; id: string } | null;

export function BudgetPanel({
  itinerary,
  onUpdated,
}: {
  itinerary: Itinerary;
  onUpdated: (itinerary: Itinerary) => void;
}) {
  const [currency, setCurrency] = useState("");
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [summaryError, setSummaryError] = useState<unknown>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryRetry, setSummaryRetry] = useState(0);
  const [createForDay, setCreateForDay] = useState<string | null>(null);
  const [editingBudget, setEditingBudget] = useState<string | null>(null);
  const [editingTransport, setEditingTransport] = useState<string | null>(null);
  const [addingTransport, setAddingTransport] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deleteError, setDeleteError] = useState<unknown>(null);
  const [cityNames, setCityNames] = useState<Record<string, string>>({});
  const [cityNamesError, setCityNamesError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    loadCityNameMap()
      .then((names) => {
        if (active) setCityNames(names);
      })
      .catch((cause: unknown) => {
        if (active) setCityNamesError(cause);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get<BudgetSummary>(`/itineraries/${itinerary._id}/budget-summary`, {
        query: { currency: currency || undefined },
      })
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((cause: unknown) => {
        if (active) setSummaryError(cause);
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });

    return () => {
      active = false;
    };
    // Reload whenever the itinerary changes (activities, budget entries, transport costs).
  }, [itinerary, currency, summaryRetry]);

  async function saveBudget(dayId: string, body: BudgetEntryPayload, entryId?: string) {
    const updated = entryId
      ? await api.patch<Itinerary>(`/budgets/${entryId}`, body)
      : await api.post<Itinerary>(
          `/itineraries/${itinerary._id}/days/${dayId}/budgets`,
          body,
        );
    onUpdated(updated);
    setSummaryLoading(true);
    setSummaryError(null);
    setSummaryRetry((value) => value + 1);
    setCreateForDay(null);
    setEditingBudget(null);
  }

  async function saveTransport(body: TransportPayload, costId?: string) {
    const updated = costId
      ? await api.patch<Itinerary>(`/transport-costs/${costId}`, body)
      : await api.post<Itinerary>(`/itineraries/${itinerary._id}/transport-costs`, body);
    onUpdated(updated);
    setSummaryLoading(true);
    setSummaryError(null);
    setSummaryRetry((value) => value + 1);
    setAddingTransport(false);
    setEditingTransport(null);
  }

  async function deleteItem() {
    if (!deleteTarget) return;

    setDeleteError(null);
    try {
      const path = deleteTarget.kind === "budget" ? "budgets" : "transport-costs";
      const updated = await api.delete<Itinerary>(`/${path}/${deleteTarget.id}`);
      onUpdated(updated);
      setSummaryLoading(true);
      setSummaryError(null);
      setSummaryRetry((value) => value + 1);
      setDeleteTarget(null);
    } catch (cause) {
      setDeleteError(cause);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Budget summary</h2>
            <p className="text-sm text-muted">
              Activity costs and intercity transport are included in the totals.
            </p>
          </div>
          <div className="w-full sm:max-w-xs">
            <CurrencySelect
              name="summaryCurrency"
              label="Convert totals to"
              value={currency}
              onChange={(value) => {
                setSummaryLoading(true);
                setSummaryError(null);
                setCurrency(value);
              }}
            />
          </div>
        </div>
        {summaryLoading ? (
          <p role="status" className="mt-5 text-sm text-muted">Loading budget summary...</p>
        ) : summaryError ? (
          <ErrorState
            title="Budget summary could not be loaded"
            message={errorMessage(summaryError)}
            action={
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSummaryLoading(true);
                  setSummaryError(null);
                  setSummaryRetry((value) => value + 1);
                }}
              >
                Try again
              </Button>
            }
          />
        ) : summary ? (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-primary-soft p-4">
              <div>
                <p className="text-sm text-muted">Total estimated budget</p>
                <p className="text-3xl font-extrabold text-primary">
                  {formatMoney(summary.total, summary.currency)}
                </p>
              </div>
              <Badge tone="blue">Rates dated {formatDate(summary.rateDate)}</Badge>
            </div>
            <div>
              <h3 className="mb-3 font-bold">By category</h3>
              <dl className="grid gap-2 sm:grid-cols-2">
                {summary.byCategory.map((item) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"
                  >
                    <dt className="capitalize">{item.category}</dt>
                    <dd className="font-semibold">{formatMoney(item.amount, summary.currency)}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <h3 className="mb-3 font-bold">By day</h3>
                {summary.byDay.length ? (
                  <ul className="space-y-2">
                    {summary.byDay.map((day) => (
                      <li
                        key={day.dayNumber}
                        className="flex justify-between gap-3 rounded-xl bg-background p-3 text-sm"
                      >
                        <span>Day {day.dayNumber} · {formatDate(day.date)}</span>
                        <span className="font-semibold">{formatMoney(day.total, summary.currency)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">Add trip days to see daily totals.</p>
                )}
              </div>
              <div>
                <h3 className="mb-3 font-bold">By city group</h3>
                {summary.byGroup.length ? (
                  <ul className="space-y-2">
                    {summary.byGroup.map((group, index) => (
                      <li
                        key={`${group.fromDay}-${index}`}
                        className="flex justify-between gap-3 rounded-xl bg-background p-3 text-sm"
                      >
                        <span>
                          {typeof group.cityId === "string" ? group.cityId : group.cityId.name ?? "City"}
                          {" · "}{group.fromDay === group.toDay ? `Day ${group.fromDay}` : `Days ${group.fromDay}–${group.toDay}`}
                        </span>
                        <span className="font-semibold">
                          {formatMoney(group.budgetSubtotal, summary.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">City-group totals appear when days are added.</p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </Card>

      <Card>
        <h2 className="text-xl font-bold">Daily budget entries</h2>
        <p className="mb-5 text-sm text-muted">Record costs by day and category.</p>
        {itinerary.days.length === 0 ? (
          <EmptyState
            title="Add a day before entering costs"
            message="Budget entries are attached to a trip day."
            icon="currency"
          />
        ) : (
          <div className="space-y-4">
            {itinerary.days.map((day) => (
              <DayBudget
                key={day._id}
                day={day}
                createOpen={createForDay === day._id}
                editingId={editingBudget}
                onCreate={() => setCreateForDay(day._id)}
                onCancel={() => {
                  setCreateForDay(null);
                  setEditingBudget(null);
                }}
                onEdit={setEditingBudget}
                onDelete={(id) => setDeleteTarget({ kind: "budget", id })}
                onSave={(body, id) => saveBudget(day._id, body, id)}
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Intercity transport</h2>
            <p className="text-sm text-muted">Add transport costs between cities.</p>
          </div>
          {!addingTransport && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAddingTransport(true)}
              disabled={!itinerary.days.length}
            >
              Add transport cost
            </Button>
          )}
        </div>
        {cityNamesError ? (
          <p role="alert" className="mb-3 text-sm text-danger">
            City names could not be loaded: {errorMessage(cityNamesError)}
          </p>
        ) : null}
        {addingTransport && (
          <TransportForm
            days={itinerary.days}
            onSave={(body) => saveTransport(body)}
            onCancel={() => setAddingTransport(false)}
          />
        )}
        {itinerary.transportCosts.length ? (
          <div className="mt-4 space-y-3">
            {itinerary.transportCosts.map((cost) => (
              <div key={cost._id} className="rounded-xl border border-border p-4">
                {editingTransport === cost._id ? (
                  <TransportForm
                    days={itinerary.days}
                    cost={cost}
                    onSave={(body) => saveTransport(body, cost._id)}
                    onCancel={() => setEditingTransport(null)}
                  />
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{cost.mode}</p>
                      <p className="text-sm text-muted">
                        {cityLabel(cost.fromCityId, cityNames)} to {cityLabel(cost.toCityId, cityNames)} · Day {dayNumber(itinerary.days, cost.dayId)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{formatMoney(cost.amount, cost.currency)}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingTransport(cost._id)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        onClick={() => setDeleteTarget({ kind: "transport", id: cost._id })}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : !addingTransport ? (
          <p className="rounded-xl bg-background p-4 text-sm text-muted">
            No intercity transport costs yet.
          </p>
        ) : null}
      </Card>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title="Delete this cost?"
        message="This cost will be removed from your itinerary budget."
        confirmLabel="Delete cost"
        onConfirm={deleteItem}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
      />
      <FormErrors error={deleteError} />
    </div>
  );
}

type BudgetEntryPayload = {
  category: string;
  amount?: number;
  currency: string;
  note?: string;
};

type TransportPayload = {
  mode: string;
  fromCityId: string;
  toCityId: string;
  amount?: number;
  currency: string;
  dayId: string;
};

function DayBudget({
  day,
  createOpen,
  editingId,
  onCreate,
  onCancel,
  onEdit,
  onDelete,
  onSave,
}: {
  day: ItineraryDay;
  createOpen: boolean;
  editingId: string | null;
  onCreate: () => void;
  onCancel: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onSave: (body: BudgetEntryPayload, id?: string) => Promise<void>;
}) {
  return (
    <section className="rounded-xl border border-border p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Day {day.dayNumber} · {formatDate(day.date)}</h3>
        {!createOpen && (
          <Button type="button" size="sm" variant="secondary" onClick={onCreate}>
            Add entry
          </Button>
        )}
      </div>
      {day.budgetEntries.length ? (
        <ul className="mb-3 space-y-2">
          {day.budgetEntries.map((entry) => (
            <li key={entry._id} className="rounded-lg bg-background p-3">
              {editingId === entry._id ? (
                <BudgetEntryForm
                  entry={entry}
                  onSave={(body) => onSave(body, entry._id)}
                  onCancel={onCancel}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium capitalize">{entry.category}</p>
                    {entry.note && <p className="text-sm text-muted">{entry.note}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatMoney(entry.amount, entry.currency)}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => onEdit(entry._id)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      onClick={() => onDelete(entry._id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-sm text-muted">No budget entries for this day.</p>
      )}
      {createOpen && <BudgetEntryForm onSave={onSave} onCancel={onCancel} />}
    </section>
  );
}

function BudgetEntryForm({
  entry,
  onSave,
  onCancel,
}: {
  entry?: BudgetEntry;
  onSave: (body: BudgetEntryPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState(entry?.category ?? "food");
  const [amount, setAmount] = useState(entry ? String(entry.amount) : "");
  const [currency, setCurrency] = useState(entry?.currency ?? "");
  const [note, setNote] = useState(entry?.note ?? "");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      await onSave({
        category,
        amount: amount.trim() ? Number(amount) : undefined,
        currency,
        note: note || undefined,
      });
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="grid gap-3 rounded-xl bg-background p-3 sm:grid-cols-2">
      <FormField label="Category" htmlFor="budget-category" error={fieldError(error, "category")}>
        <Select
          id="budget-category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="food">Food</option>
          <option value="accommodation">Accommodation</option>
          <option value="in-city transport">In-city transport</option>
          <option value="activities">Activities</option>
        </Select>
      </FormField>
      <FormField label="Amount" htmlFor="budget-amount" required error={fieldError(error, "amount")}>
        <Input
          id="budget-amount"
          type="number"
          min="0"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
        />
      </FormField>
      <CurrencySelect
        name="budgetCurrency"
        label="Currency"
        value={currency}
        onChange={setCurrency}
        error={fieldError(error, "currency")}
      />
      <FormField label="Note" htmlFor="budget-note" error={fieldError(error, "note")}>
        <Textarea id="budget-note" value={note} onChange={(event) => setNote(event.target.value)} />
      </FormField>
      <div className="sm:col-span-2">
        <FormErrors error={error} fields={["category", "amount", "currency", "note"]} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="submit" size="sm" variant="accent" loading={busy}>
            {entry ? "Save entry" : "Add entry"}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}

function TransportForm({
  days,
  cost,
  onSave,
  onCancel,
}: {
  days: ItineraryDay[];
  cost?: TransportCost;
  onSave: (body: TransportPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState(cost?.mode ?? "");
  const [fromCityId, setFromCityId] = useState(referenceId(cost?.fromCityId));
  const [toCityId, setToCityId] = useState(referenceId(cost?.toCityId));
  const [dayId, setDayId] = useState(cost?.dayId ?? days[0]?._id ?? "");
  const [amount, setAmount] = useState(cost ? String(cost.amount) : "");
  const [currency, setCurrency] = useState(cost?.currency ?? "");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      await onSave({
        mode,
        fromCityId,
        toCityId,
        dayId,
        amount: amount.trim() ? Number(amount) : undefined,
        currency,
      });
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="grid gap-3 rounded-xl bg-background p-4 sm:grid-cols-2">
      <FormField label="Transport mode" htmlFor="transport-mode" required error={fieldError(error, "mode")}>
        <Input id="transport-mode" value={mode} onChange={(event) => setMode(event.target.value)} required />
      </FormField>
      <FormField label="Trip day" htmlFor="transport-day" required error={fieldError(error, "dayId")}>
        <Select id="transport-day" value={dayId} onChange={(event) => setDayId(event.target.value)}>
          {days.map((day) => (
            <option key={day._id} value={day._id}>
              Day {day.dayNumber} · {formatDate(day.date)}
            </option>
          ))}
        </Select>
      </FormField>
      <CitySelect
        name="fromCityId"
        label="From city"
        value={fromCityId}
        onChange={setFromCityId}
        error={fieldError(error, "fromCityId")}
      />
      <CitySelect
        name="toCityId"
        label="To city"
        value={toCityId}
        onChange={setToCityId}
        error={fieldError(error, "toCityId")}
      />
      <FormField label="Amount" htmlFor="transport-amount" required error={fieldError(error, "amount")}>
        <Input
          id="transport-amount"
          type="number"
          min="0"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
        />
      </FormField>
      <CurrencySelect
        name="transportCurrency"
        label="Currency"
        value={currency}
        onChange={setCurrency}
        error={fieldError(error, "currency")}
      />
      <div className="sm:col-span-2">
        <FormErrors
          error={error}
          fields={["mode", "dayId", "fromCityId", "toCityId", "amount", "currency"]}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="submit" size="sm" variant="accent" loading={busy}>
            {cost ? "Save transport cost" : "Add transport cost"}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}

function referenceId(value: TransportCost["fromCityId"] | undefined): string {
  if (!value) return "";
  return typeof value === "string" ? value : value._id ?? "";
}

function cityLabel(value: TransportCost["fromCityId"], names: Record<string, string>): string {
  const id = referenceId(value);
  if (typeof value !== "string" && value.name) return value.name;
  return names[id] ?? id;
}

function dayNumber(days: ItineraryDay[], dayId: string): number | string {
  return days.find((day) => day._id === dayId)?.dayNumber ?? "—";
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Please try again.";
}
