"use client";

import { useActionState } from "react";
import {
  createEvent,
  updateEvent,
  type EventFormState,
} from "@/app/actions/events";
import {
  EVENT_TIMEZONES,
  isoToZonedParts,
  type EventRecord,
} from "@/lib/events";

const initialState: EventFormState = {};
const fieldClass =
  "rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950";

export function EventForm({ event }: { event?: EventRecord }) {
  const actionFn = event ? updateEvent : createEvent;
  const [state, action, pending] = useActionState(actionFn, initialState);
  const starts = event
    ? isoToZonedParts(event.starts_at, event.timezone)
    : { date: "", time: "18:00" };
  const ends = event
    ? isoToZonedParts(event.ends_at, event.timezone)
    : { date: "", time: "20:00" };
  const recurrenceUntil = event?.recurrence_until
    ? isoToZonedParts(event.recurrence_until, event.timezone)
    : { date: "", time: "23:59" };
  const deleteAt = event?.delete_at
    ? isoToZonedParts(event.delete_at, event.timezone)
    : { date: "", time: "00:00" };

  return (
    <form action={action} className="grid gap-4">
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
          accept="image/jpeg,image/png,image/webp,image/gif"
          className={fieldClass}
        />
      </label>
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
            defaultValue={event?.recurrence ?? "none"}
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
            defaultValue={deleteAt.date}
            className={fieldClass}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Delete time
          <input
            type="time"
            name="delete_time"
            defaultValue={deleteAt.time}
            className={fieldClass}
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="published"
          defaultChecked={event?.published ?? false}
        />
        {event ? "Published" : "Publish immediately"}
      </label>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-zinc-950 px-5 py-3 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-black"
      >
        {pending ? "Saving..." : event ? "Save changes" : "Create event"}
      </button>
    </form>
  );
}
