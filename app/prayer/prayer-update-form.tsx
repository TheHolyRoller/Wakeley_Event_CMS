"use client";

import { FormEvent, useState } from "react";
import { useActionState } from "react";
import {
  submitEditorPrayerUpdate,
  submitPrayerUpdate,
  type PrayerFormState,
} from "@/app/actions/prayer-requests";
import { UPDATE_KINDS, validatePrayerUpdate } from "@/lib/prayer-requests";

const initialState: PrayerFormState = {};
const fieldClass =
  "rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950";

export function PrayerUpdateForm({
  id,
  token,
  editor = false,
}: {
  id: string;
  token?: string;
  editor?: boolean;
}) {
  const actionFn = editor ? submitEditorPrayerUpdate : submitPrayerUpdate;
  const [state, action, pending] = useActionState(actionFn, initialState);
  const [clientError, setClientError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const error = validatePrayerUpdate(
      String(formData.get("kind") ?? ""),
      String(formData.get("body") ?? "").trim(),
    );
    if (error) {
      event.preventDefault();
      setClientError(error);
      return;
    }
    setClientError(null);
  }

  return (
    <form action={action} onSubmit={handleSubmit} className="grid gap-4">
      <input type="hidden" name="id" value={id} />
      {token ? <input type="hidden" name="token" value={token} /> : null}
      <fieldset className="grid gap-2">
        <legend className="text-sm">Update type</legend>
        <div className="grid gap-2 text-sm">
          {UPDATE_KINDS.map((option) => (
            <label key={option.value} className="flex items-center gap-2">
              <input
                type="radio"
                name="kind"
                value={option.value}
                required
                defaultChecked={option.value === "progress"}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1 text-sm">
        Update
        <textarea
          name="body"
          required
          rows={5}
          maxLength={2000}
          className={fieldClass}
        />
      </label>
      {clientError || state.error ? (
        <p className="text-sm text-red-600">{clientError ?? state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-zinc-950 px-5 py-3 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-black"
      >
        {pending ? "Sending..." : "Send update"}
      </button>
    </form>
  );
}
