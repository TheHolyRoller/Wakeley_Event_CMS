"use client";

import { FormEvent, useState } from "react";
import { useActionState } from "react";
import {
  createPrayerRequest,
  type PrayerFormState,
} from "@/app/actions/prayer-requests";
import {
  CATEGORY_OPTIONS,
  FOLLOW_UP_METHODS,
  PRAYED_FOR_OPTIONS,
  VISIBILITY_OPTIONS,
  parsePrayerRequestForm,
} from "@/lib/prayer-requests";

const initialState: PrayerFormState = {};
const fieldClass =
  "rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950";

export function PrayerForm() {
  const [state, action, pending] = useActionState(
    createPrayerRequest,
    initialState,
  );
  const [clientError, setClientError] = useState<string | null>(null);
  const [wantsFollowUp, setWantsFollowUp] = useState(false);
  const [followUpMethod, setFollowUpMethod] = useState("email");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = parsePrayerRequestForm(new FormData(event.currentTarget));
    if ("error" in parsed) {
      event.preventDefault();
      setClientError(parsed.error);
      return;
    }
    setClientError(null);
  }

  return (
    <form action={action} onSubmit={handleSubmit} className="grid gap-5">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Each request stays active for 30 days. You can send it anonymously.
      </p>
      <label className="grid gap-1 text-sm">
        Name
        <input
          name="name"
          maxLength={120}
          autoComplete="name"
          className={fieldClass}
        />
        <span className="text-xs text-zinc-500">Optional. Leave blank to remain anonymous.</span>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="keep_name_private" />
        Keep my name private
      </label>
      <label className="grid gap-1 text-sm">
        Prayer request
        <textarea
          name="request_body"
          required
          rows={7}
          maxLength={4000}
          className={fieldClass}
        />
      </label>
      <fieldset className="grid gap-2">
        <legend className="text-sm">Who is it for?</legend>
        <div className="flex flex-wrap gap-3 text-sm">
          {PRAYED_FOR_OPTIONS.map((option) => (
            <label key={option.value} className="flex items-center gap-2">
              <input type="radio" name="prayed_for" value={option.value} />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1 text-sm">
        Category
        <select name="category" defaultValue="" className={fieldClass}>
          <option value="">Choose a category</option>
          {CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="grid gap-2">
        <legend className="text-sm">Who may see it?</legend>
        <div className="grid gap-2 text-sm">
          {VISIBILITY_OPTIONS.map((option) => (
            <label key={option.value} className="flex items-center gap-2">
              <input
                type="radio"
                name="visibility"
                value={option.value}
                required
                defaultChecked={option.value === "pastor"}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_urgent" />
        This is urgent
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="wants_follow_up"
          checked={wantsFollowUp}
          onChange={(event) => setWantsFollowUp(event.target.checked)}
        />
        Would you like follow-up?
      </label>
      {wantsFollowUp ? (
        <div className="grid gap-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <fieldset className="grid gap-2">
            <legend className="text-sm">Preferred contact method</legend>
            <div className="flex flex-wrap gap-3 text-sm">
              {FOLLOW_UP_METHODS.map((option) => (
                <label key={option.value} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="follow_up_method"
                    value={option.value}
                    required
                    checked={followUpMethod === option.value}
                    onChange={() => setFollowUpMethod(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-1 text-sm">
            Email or phone
            <input
              name="contact"
              type={followUpMethod === "phone" ? "tel" : "email"}
              required
              autoComplete={followUpMethod === "phone" ? "tel" : "email"}
              className={fieldClass}
            />
          </label>
        </div>
      ) : null}
      {clientError || state.error ? (
        <p className="text-sm text-red-600">{clientError ?? state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-zinc-950 px-5 py-3 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-black"
      >
        {pending ? "Sending..." : "Send prayer request"}
      </button>
    </form>
  );
}
