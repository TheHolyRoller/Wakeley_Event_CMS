"use client";

import { deleteEvent } from "@/app/actions/events";

export function DeleteEventButton({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  return (
    <form
      action={deleteEvent}
      onSubmit={(event) => {
        if (!confirm(`Delete "${title}" now? This cannot be undone.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="text-sm font-medium text-red-700 underline dark:text-red-400"
      >
        Delete
      </button>
    </form>
  );
}
