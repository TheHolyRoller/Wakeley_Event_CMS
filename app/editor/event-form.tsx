"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { EventFormState } from "@/lib/event-form-state";
import { EVENT_IMAGE_ACCEPT, eventImageError } from "@/lib/event-image";
import {
  EVENT_TIMEZONES,
  defaultDeleteDateFromInstant,
  isoToZonedParts,
  type EventRecord,
} from "@/lib/events";

const fieldClass =
  "rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950";

function initialDeleteParts(
  event: EventRecord | undefined,
  defaultDeleteDate: string | undefined,
) {
  if (event?.delete_at) {
    return isoToZonedParts(event.delete_at, event.timezone);
  }

  if (event && event.recurrence === "none") {
    return {
      date: defaultDeleteDateFromInstant(event.created_at, event.timezone),
      time: "00:00",
    };
  }

  if (!event && defaultDeleteDate) {
    return { date: defaultDeleteDate, time: "00:00" };
  }

  return { date: "", time: "00:00" };
}

export function EventForm({
  event,
  defaultDeleteDate,
}: {
  event?: EventRecord;
  defaultDeleteDate?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<EventFormState>({});
  const starts = event
    ? isoToZonedParts(event.starts_at, event.timezone)
    : { date: "", time: "18:00" };
  const ends = event
    ? isoToZonedParts(event.ends_at, event.timezone)
    : { date: "", time: "20:00" };
  const recurrenceUntil = event?.recurrence_until
    ? isoToZonedParts(event.recurrence_until, event.timezone)
    : { date: "", time: "23:59" };
  const initialDelete = initialDeleteParts(event, defaultDeleteDate);
  const autoDeleteDate = event
    ? defaultDeleteDateFromInstant(event.created_at, event.timezone)
    : (defaultDeleteDate ?? "");
  const [recurrence, setRecurrence] = useState(event?.recurrence ?? "none");
  const [deleteDate, setDeleteDate] = useState(initialDelete.date);
  const [deleteTime, setDeleteTime] = useState(initialDelete.time);
  const [deleteDateTouched, setDeleteDateTouched] = useState(
    Boolean(event?.delete_at),
  );
  const [clientError, setClientError] = useState<string | null>(null);

  function resetCreateForm(form: HTMLFormElement) {
    form.reset();
    setRecurrence("none");
    setDeleteDate(defaultDeleteDate ?? "");
    setDeleteTime("00:00");
    setDeleteDateTouched(false);
  }

  function handleSubmit(submitEvent: React.FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    if (pending) {
      return;
    }

    const form = submitEvent.currentTarget;
    const formData = new FormData(form);
    const image = formData.get("image_file");
    if (image instanceof File && image.size > 0) {
      const imageError = eventImageError(image);
      if (imageError) {
        setClientError(imageError);
        setState({});
        return;
      }
    }

    setClientError(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/editor/events", {
          method: "POST",
          body: formData,
        });
        const result = (await response.json()) as EventFormState;
        setState(
          result.error || result.ok
            ? result
            : { error: "The event could not be saved." },
        );
        if (result.ok) {
          if (!event) {
            resetCreateForm(form);
          }
          router.refresh();
        }
      } catch {
        setState({ error: "The event could not be saved." });
      }
    });
  }

  const error = clientError ?? state.error ?? null;
  const saved = Boolean(state.ok) && !pending && !error;

  return (
    <form onSubmit={handleSubmit} className="relative grid gap-4">
      {pending ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/70 dark:bg-zinc-950/70">
          <div className="flex items-center gap-3 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-950 dark:border-zinc-600 dark:border-t-white" />
            {event ? "Saving event..." : "Creating event..."}
          </div>
        </div>
      ) : null}
      {event ? <input type="hidden" name="id" value={event.id} /> : null}
      <label className="grid gap-1 text-sm">
        Title
        <input
          name="title"
          required
          defaultValue={event?.title ?? ""}
          className={fieldClass}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Type
          <input
            name="type"
            defaultValue={event?.type ?? ""}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Badge text
          <input
            name="badge_text"
            maxLength={40}
            defaultValue={event?.badge_text ?? ""}
            className={fieldClass}
          />
        </label>
      </div>
      <label className="grid gap-1 text-sm">
        Description
        <textarea
          name="description"
          rows={4}
          defaultValue={event?.description ?? ""}
          className={fieldClass}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Start date
          <input
            type="date"
            name="starts_date"
            required
            defaultValue={starts.date}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Start time
          <input
            type="time"
            name="starts_time"
            required
            defaultValue={starts.time}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          End date
          <input
            type="date"
            name="ends_date"
            required
            defaultValue={ends.date}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          End time
          <input
            type="time"
            name="ends_time"
            required
            defaultValue={ends.time}
            className={fieldClass}
          />
        </label>
      </div>
      <label className="grid gap-1 text-sm">
        Timezone
        <select
          name="timezone"
          defaultValue={event?.timezone ?? "Europe/Tirane"}
          className={fieldClass}
        >
          {EVENT_TIMEZONES.map((timezone) => (
            <option key={timezone} value={timezone}>
              {timezone}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Location name
          <input
            name="location_name"
            defaultValue={event?.location_name ?? ""}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Location URL
          <input
            name="location_url"
            placeholder="https://maps.google.com/..."
            defaultValue={event?.location_url ?? ""}
            className={fieldClass}
          />
        </label>
      </div>
      <label className="grid gap-1 text-sm">
        Event image
        <input
          type="file"
          name="image_file"
          accept={EVENT_IMAGE_ACCEPT}
          className={fieldClass}
        />
      </label>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        JPEG, PNG, WebP, or GIF up to 4 MB.
      </p>
      {event?.image_url ? (
        <img
          src={event.image_url}
          alt=""
          className="max-h-40 rounded-lg object-cover"
        />
      ) : null}
      <label className="grid gap-1 text-sm">
        Or image URL
        <input
          name="image_url"
          placeholder="https://..."
          defaultValue={event?.image_url ?? ""}
          className={fieldClass}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Speaker name
          <input
            name="speaker_name"
            defaultValue={event?.speaker_name ?? ""}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Attendee count
          <input
            type="number"
            min={0}
            name="attendee_count"
            defaultValue={event?.attendee_count ?? 0}
            className={fieldClass}
          />
        </label>
      </div>
      <label className="grid gap-1 text-sm">
        Speaker description
        <textarea
          name="speaker_description"
          rows={3}
          defaultValue={event?.speaker_description ?? ""}
          className={fieldClass}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1 text-sm">
          Recurrence
          <select
            name="recurrence"
            value={recurrence}
            onChange={(changeEvent) => {
              const nextRecurrence = changeEvent.target.value as EventRecord["recurrence"];
              setRecurrence(nextRecurrence);
              if (deleteDateTouched) {
                return;
              }
              if (nextRecurrence === "none") {
                setDeleteDate(autoDeleteDate);
                setDeleteTime("00:00");
                return;
              }
              setDeleteDate("");
            }}
            className={fieldClass}
          >
            <option value="none">None</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Interval
          <input
            type="number"
            min={1}
            name="recurrence_interval"
            defaultValue={event?.recurrence_interval ?? 1}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Recurrence until date
          <input
            type="date"
            name="recurrence_until_date"
            defaultValue={recurrenceUntil.date}
            className={fieldClass}
          />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Recurrence until time
          <input
            type="time"
            name="recurrence_until_time"
            defaultValue={recurrenceUntil.time}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Delete date
          <input
            type="date"
            name="delete_date"
            value={deleteDate}
            onChange={(changeEvent) => {
              setDeleteDateTouched(true);
              setDeleteDate(changeEvent.target.value);
            }}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Delete time
          <input
            type="time"
            name="delete_time"
            value={deleteTime}
            onChange={(changeEvent) => {
              setDeleteDateTouched(true);
              setDeleteTime(changeEvent.target.value);
            }}
            className={fieldClass}
          />
        </label>
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        One-off events default to deletion 30 days after creation. You can
        change the delete date and time, or clear them to keep the event.
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="published"
          defaultChecked={event?.published ?? false}
        />
        {event ? "Published" : "Publish immediately"}
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {saved ? (
        <p className="text-sm text-green-700">
          {event ? "Event saved." : "Event created."}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 py-3 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-black"
      >
        {pending ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white dark:border-black/30 dark:border-t-black" />
        ) : null}
        {pending
          ? event
            ? "Saving..."
            : "Creating..."
          : event
            ? "Save changes"
            : "Create event"}
      </button>
    </form>
  );
}
