import { Suspense } from "react";
import { createClient } from "@/utils/supabase/server";
import { PrayerForm } from "./prayer-form";
import {
  CATEGORY_OPTIONS,
  PRAYED_FOR_OPTIONS,
  formatPrayerDate,
  labelFor,
  type CongregationPrayerRequest,
  type CongregationPrayerUpdate,
} from "@/lib/prayer-requests";

async function CongregationPrayerList() {
  const supabase = await createClient();
  const [{ data, error }, { data: updateData, error: updateError }] =
    await Promise.all([
      supabase
        .from("congregation_prayer_requests")
        .select("*")
        .order("is_urgent", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("congregation_prayer_request_updates")
        .select("*")
        .order("created_at", { ascending: true }),
    ]);

  if (error) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
        Could not load prayer requests: {error.message}
      </p>
    );
  }

  const requests = (data ?? []) as CongregationPrayerRequest[];
  const updates = (updateData ?? []) as CongregationPrayerUpdate[];

  if (requests.length === 0) {
    return (
      <p className="rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
        No congregation prayer requests are active right now.
      </p>
    );
  }

  return (
    <ul className="grid gap-4">
      {updateError ? (
        <li className="text-sm text-red-600">{updateError.message}</li>
      ) : null}
      {requests.map((request) => {
        const requestUpdates = updates.filter(
          (update) => update.prayer_request_id === request.id,
        );
        return (
          <li
            key={request.id}
            className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">
                {request.display_name ?? "Anonymous"}
              </h2>
              {request.is_urgent ? (
                <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                  Urgent
                </span>
              ) : null}
              {request.status === "answered" ? (
                <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-900">
                  Answered
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              {[
                labelFor(PRAYED_FOR_OPTIONS, request.prayed_for),
                labelFor(CATEGORY_OPTIONS, request.category),
                `Until ${formatPrayerDate(request.expires_at)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="mt-3 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
              {request.request_body}
            </p>
            {requestUpdates.length > 0 ? (
              <ul className="mt-4 grid gap-2">
                {requestUpdates.map((update) => (
                  <li
                    key={update.id}
                    className="rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-900"
                  >
                    <p className="font-medium">
                      {update.kind === "answered"
                        ? "Answered prayer"
                        : "Progress update"}
                    </p>
                    <p className="mt-1 text-zinc-700 dark:text-zinc-300">
                      {update.body}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export default function PrayerPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Prayer requests</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Share a prayer request with the church. Requests last 30 days and are
          separate from the events calendar.
        </p>
      </div>
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-xl font-semibold">Send a prayer request</h2>
        <div className="mt-4">
          <PrayerForm />
        </div>
      </section>
      <section className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold">Congregation requests</h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Only requests marked for the whole congregation appear here. Pastor
            and prayer team requests stay private.
          </p>
        </div>
        <Suspense fallback={<p>Loading prayer requests...</p>}>
          <CongregationPrayerList />
        </Suspense>
      </section>
    </main>
  );
}
