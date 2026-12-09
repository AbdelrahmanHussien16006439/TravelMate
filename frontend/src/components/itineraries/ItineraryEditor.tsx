"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CitySelect, CountrySelect, CurrencySelect } from "@/components/reference";
import { ImageUploader } from "@/components/uploads";
import {
  Badge,
  Button,
  Card,
  FormErrors,
  FormField,
  Input,
  Textarea,
  fieldError,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api/client";
import { formatDate, formatMoney } from "@/lib/format";
import { BudgetPanel } from "./BudgetPanel";
import { TravelPlanner } from "./TravelPlanner";
import type { Activity, ActivityImage, Itinerary } from "./types";

export function ItineraryEditor({ initialItinerary }: { initialItinerary: Itinerary }) {
  const [itinerary, setItinerary] = useState(initialItinerary);
  const [title, setTitle] = useState(initialItinerary.title);
  const [startDate, setStartDate] = useState(initialItinerary.startDate.slice(0, 10));
  const [countryIds, setCountryIds] = useState(
    initialItinerary.countryIds.map((country) =>
      typeof country === "string" ? country : country._id,
    ),
  );
  const [isPublic, setIsPublic] = useState(initialItinerary.isPublic);
  const [dayCity, setDayCity] = useState("");
  const [dayNotes, setDayNotes] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [dayError, setDayError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [deleteDay, setDeleteDay] = useState<string | null>(null);
  const [activityDay, setActivityDay] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();

  async function refresh() {
    const fresh = await api.get<Itinerary>(`/itineraries/${itinerary._id}`);
    setItinerary(fresh);
    router.refresh();
  }

  async function saveDetails(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const updated = await api.patch<Itinerary>(`/itineraries/${itinerary._id}`, {
        title,
        countryIds,
        startDate,
        isPublic,
      });
      setItinerary((old) => ({ ...old, ...updated }));
      toast.success("Itinerary details saved.");
      router.refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  async function addDay(event: React.FormEvent) {
    event.preventDefault();
    setDayError(null);
    setBusy(true);

    try {
      const updated = await api.post<Itinerary>(`/itineraries/${itinerary._id}/days`, {
        cityId: dayCity,
        notes: dayNotes,
      });
      setItinerary(updated);
      setDayCity("");
      setDayNotes("");
      toast.success("Day added.");
    } catch (cause) {
      setDayError(cause);
    } finally {
      setBusy(false);
    }
  }

  async function removeDay() {
    if (!deleteDay) return;

    const updated = await api.delete<Itinerary>(
      `/itineraries/${itinerary._id}/days/${deleteDay}`,
      { confirm: true },
    );
    setItinerary(updated);
    setDeleteDay(null);
    toast.success("Day deleted.");
  }

  async function moveDay(dayId: string, newPosition: number) {
    setError(null);

    try {
      const updated = await api.patch<Itinerary>(
        `/itineraries/${itinerary._id}/days/reorder`,
        { dayId, newPosition },
      );
      setItinerary(updated);
    } catch (cause) {
      setError(cause);
    }
  }

  async function saveDay(dayId: string, cityId: string, notes: string) {
    const updated = await api.patch<Itinerary>(
      `/itineraries/${itinerary._id}/days/${dayId}`,
      { cityId, notes },
    );
    setItinerary(updated);
    toast.success("Day updated.");
  }

  async function saveActivity(dayId: string, form: FormData, activity?: Activity) {
    const costValue = String(form.get("cost") ?? "");
    const currency = String(form.get("currency") ?? "");
    const body = {
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      time: String(form.get("time") ?? "") || undefined,
      cost: costValue === "" ? undefined : Number(costValue),
      currency: costValue === "" ? undefined : currency,
    };

    if (activity) {
      await api.patch(`/activities/${activity._id}`, body);
    } else {
      await api.post(`/itineraries/${itinerary._id}/days/${dayId}/activities`, body);
    }

    await refresh();
    toast.success(activity ? "Activity updated." : "Activity added.");
    setActivityDay(null);
  }

  async function deleteActivity(activityId: string) {
    await api.delete(`/activities/${activityId}`);
    await refresh();
    toast.success("Activity deleted.");
  }

  async function uploadImage(activityId: string, file: File): Promise<ActivityImage> {
    const formData = new FormData();
    formData.append("file", file);

    const updated = await api.upload<Itinerary>(
      `/activities/${activityId}/images`,
      formData,
    );
    setItinerary(updated);

    const activity = updated.days
      .flatMap((day) => day.activities)
      .find((item) => item._id === activityId);
    const newestImage = activity?.images.at(-1);

    if (!newestImage) {
      throw new Error("The uploaded image could not be found. Please reload and try again.");
    }

    return newestImage;
  }

  async function removeImage(activityId: string, image: ActivityImage) {
    const updated = await api.delete<Itinerary>(
      `/activities/${activityId}/images/${image.id}`,
    );
    setItinerary(updated);
  }

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={saveDetails} className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">Trip details</h2>
            <p className="text-sm text-muted">
              Your itinerary is {isPublic ? "visible in Explore" : "private"}.
            </p>
          </div>
          <FormErrors
            error={error}
            fields={["title", "countryIds", "startDate", "isPublic"]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Title"
              htmlFor="edit-title"
              error={fieldError(error, "title")}
            >
              <Input
                id="edit-title"
                maxLength={100}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            </FormField>
            <FormField
              label="Start date"
              htmlFor="edit-start-date"
              error={fieldError(error, "startDate")}
            >
              <Input
                id="edit-start-date"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </FormField>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold">Countries</p>
            {countryIds.map((countryId, index) => (
              <div key={index} className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <CountrySelect
                    name={`country-${index}`}
                    label={`Country ${index + 1}`}
                    value={countryId}
                    onChange={(value) =>
                      setCountryIds((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index ? value : item,
                        ),
                      )
                    }
                    error={index === 0 ? fieldError(error, "countryIds") : undefined}
                  />
                </div>
                {countryIds.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setCountryIds((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setCountryIds((current) => [...current, ""])}
            >
              Add country
            </Button>
          </div>
          <label className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
            <input
              type="checkbox"
              className="h-5 w-5 accent-primary"
              checked={isPublic}
              onChange={(event) => setIsPublic(event.target.checked)}
            />
            Make itinerary public
          </label>
          <Button type="submit" variant="accent" loading={busy}>
            Save details
          </Button>
        </form>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Days</h2>
            <p className="text-sm text-muted">{itinerary.days.length} of 60 days</p>
          </div>
          <Badge tone="blue">
            {itinerary.cityGroups.length} city {itinerary.cityGroups.length === 1 ? "group" : "groups"}
          </Badge>
        </div>
        <form
          onSubmit={addDay}
          className="mb-6 grid gap-4 border-b border-border pb-6 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <FormErrors error={dayError} fields={["cityId", "notes"]} />
          </div>
          <CitySelect
            name="cityId"
            label="City"
            value={dayCity}
            onChange={setDayCity}
            countryIds={countryIds}
            error={fieldError(dayError, "cityId")}
          />
          <FormField
            label="Notes"
            htmlFor="new-day-notes"
            error={fieldError(dayError, "notes")}
          >
            <Textarea
              id="new-day-notes"
              value={dayNotes}
              onChange={(event) => setDayNotes(event.target.value)}
              maxLength={1000}
            />
          </FormField>
          <Button
            type="submit"
            variant="secondary"
            loading={busy}
            disabled={itinerary.days.length >= 60}
          >
            Add day
          </Button>
        </form>
        {itinerary.days.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            No days yet. Add a city to start building your schedule.
          </p>
        ) : (
          <div className="space-y-4">
            {itinerary.days.map((day, index) => (
              <section
                key={day._id}
                className="min-w-0 rounded-2xl border border-border bg-background p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-accent">
                      Day {day.dayNumber} · {formatDate(day.date)}
                    </p>
                    <h3 className="mt-1 text-lg font-bold">Day plan</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={index === 0}
                      aria-label={`Move day ${day.dayNumber} earlier`}
                      onClick={() => moveDay(day._id, index)}
                    >
                      Move up
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={index === itinerary.days.length - 1}
                      aria-label={`Move day ${day.dayNumber} later`}
                      onClick={() => moveDay(day._id, index + 2)}
                    >
                      Move down
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setDeleteDay(day._id)}
                    >
                      Delete day
                    </Button>
                  </div>
                </div>
                <DayFields day={day} countryIds={countryIds} onSave={saveDay} />
                <div className="mt-4 space-y-3">
                  {day.activities.map((activity) => (
                    <ActivityCard
                      key={activity._id}
                      activity={activity}
                      onSave={(form) => saveActivity(day._id, form, activity)}
                      onDelete={() => deleteActivity(activity._id)}
                      onUpload={(file) => uploadImage(activity._id, file)}
                      onRemoveImage={(image) => removeImage(activity._id, image)}
                    />
                  ))}
                  {activityDay === day._id ? (
                    <ActivityForm
                      onSave={(form) => saveActivity(day._id, form)}
                      onCancel={() => setActivityDay(null)}
                    />
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setActivityDay(day._id)}
                    >
                      Add activity
                    </Button>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="text-xl font-bold">City groups</h2>
        <p className="mb-4 text-sm text-muted">
          Consecutive days in the same city are grouped together.
        </p>
        {itinerary.cityGroups.length ? (
          <div className="space-y-3">
            {itinerary.cityGroups.map((group, index) => (
              <div
                key={`${group.fromDay}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-background p-4"
              >
                <div>
                  <p className="font-semibold">
                    {typeof group.cityId === "string" ? group.cityId : group.cityId.name}
                  </p>
                  <p className="text-sm text-muted">
                    {group.fromDay === group.toDay ? `Day ${group.fromDay}` : `Days ${group.fromDay}–${group.toDay}`} · {group.dayCount}{" "}
                    {group.dayCount === 1 ? "day" : "days"}
                  </p>
                </div>
                <p className="text-sm">
                  {group.budgetSubtotal
                    .map((item) => formatMoney(item.amount, item.currency))
                    .join(" · ") || "No costs"}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">City groups appear after you add days.</p>
        )}
      </Card>
      <BudgetPanel itinerary={itinerary} onUpdated={setItinerary} />
      <TravelPlanner itinerary={itinerary} />
      <ConfirmDialog
        open={Boolean(deleteDay)}
        danger
        title="Delete this day?"
        message="This also removes the day's activities, budget entries, and transport costs. This cannot be undone."
        confirmLabel="Delete day"
        onConfirm={removeDay}
        onCancel={() => setDeleteDay(null)}
      />
    </div>
  );
}

function DayFields({
  day,
  countryIds,
  onSave,
}: {
  day: Itinerary["days"][number];
  countryIds: string[];
  onSave: (dayId: string, cityId: string, notes: string) => Promise<void>;
}) {
  const initialCityId = typeof day.cityId === "string" ? day.cityId : day.cityId._id;
  const [cityId, setCityId] = useState(initialCityId);
  const [notes, setNotes] = useState(day.notes ?? "");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await onSave(day._id, cityId, notes);
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 grid gap-3 border-b border-border pb-4 sm:grid-cols-2"
    >
      <div className="sm:col-span-2">
        <FormErrors error={error} fields={["cityId", "notes"]} />
      </div>
      <CitySelect
        name={`city-${day._id}`}
        label="City"
        value={cityId}
        onChange={setCityId}
        countryIds={countryIds}
        error={fieldError(error, "cityId")}
      />
      <FormField
        label="Notes"
        htmlFor={`notes-${day._id}`}
        error={fieldError(error, "notes")}
      >
        <Textarea
          id={`notes-${day._id}`}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </FormField>
      <Button type="submit" size="sm" variant="secondary" loading={busy}>
        Save day
      </Button>
    </form>
  );
}

function ActivityForm({
  activity,
  onSave,
  onCancel,
}: {
  activity?: Activity;
  onSave: (form: FormData) => Promise<void>;
  onCancel: () => void;
}) {
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      await onSave(new FormData(event.currentTarget));
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="space-y-3 rounded-xl border border-border bg-surface p-4"
    >
      <FormErrors
        error={error}
        fields={["name", "description", "time", "cost", "currency"]}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          label="Activity name"
          htmlFor="activity-name"
          required
          error={fieldError(error, "name")}
        >
          <Input
            id="activity-name"
            name="name"
            defaultValue={activity?.name}
            required
          />
        </FormField>
        <FormField
          label="Time"
          htmlFor="activity-time"
          error={fieldError(error, "time")}
        >
          <Input
            id="activity-time"
            name="time"
            type="time"
            defaultValue={activity?.time}
          />
        </FormField>
        <FormField
          label="Cost"
          htmlFor="activity-cost"
          error={fieldError(error, "cost")}
        >
          <Input
            id="activity-cost"
            name="cost"
            type="number"
            min="0"
            step="0.01"
            defaultValue={activity?.cost}
          />
        </FormField>
        <CurrencyInput activity={activity} error={fieldError(error, "currency")} />
      </div>
      <FormField
        label="Description"
        htmlFor="activity-description"
        required
        error={fieldError(error, "description")}
      >
        <Textarea
          id="activity-description"
          name="description"
          defaultValue={activity?.description}
          required
        />
      </FormField>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant="accent" loading={busy}>
          {activity ? "Save activity" : "Add activity"}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function CurrencyInput({ activity, error }: { activity?: Activity; error?: string }) {
  const [currency, setCurrency] = useState(activity?.currency ?? "");

  return (
    <div>
      <CurrencySelect
        name="currency"
        label="Currency"
        value={currency}
        onChange={setCurrency}
        error={error}
      />
    </div>
  );
}

function ActivityCard({
  activity,
  onSave,
  onDelete,
  onUpload,
  onRemoveImage,
}: {
  activity: Activity;
  onSave: (form: FormData) => Promise<void>;
  onDelete: () => Promise<void>;
  onUpload: (file: File) => Promise<ActivityImage>;
  onRemoveImage: (image: ActivityImage) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [images, setImages] = useState(activity.images ?? []);
  const toast = useToast();

  async function remove() {
    try {
      await onDelete();
      setConfirm(false);
    } catch (cause) {
      setError(cause);
    }
  }

  if (editing) {
    return (
      <ActivityForm
        activity={activity}
        onSave={async (form) => {
          await onSave(form);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-semibold">{activity.name}</h4>
          <p className="mt-1 whitespace-pre-wrap text-sm text-muted">
            {activity.description}
          </p>
          <p className="mt-2 text-xs text-muted">
            {activity.time || "Time not set"}
            {activity.cost !== undefined
              ? ` · ${formatMoney(activity.cost, activity.currency)}`
              : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setEditing(true)}
          >
            Edit
          </Button>
          <Button size="sm" variant="danger" onClick={() => setConfirm(true)}>
            Delete
          </Button>
        </div>
      </div>
      <FormErrors error={error} />
      <div className="mt-3">
        <ImageUploader
          value={images}
          onChange={setImages}
          onUpload={onUpload}
          onRemove={async (image) => {
            await onRemoveImage(image);
            toast.success("Image removed.");
          }}
          maxCount={5}
        />
      </div>
      <ConfirmDialog
        open={confirm}
        danger
        title="Delete activity?"
        message={`Delete “${activity.name}” and its images?`}
        confirmLabel="Delete activity"
        onConfirm={remove}
        onCancel={() => setConfirm(false)}
      />
    </article>
  );
}
