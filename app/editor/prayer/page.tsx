import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/utils/supabase/server";
import { updatePrayerRequestStatus } from "@/app/actions/prayer-requests";
import { PrayerUpdateForm } from "@/app/prayer/prayer-update-form";
import {
  CATEGORY_OPTIONS,
  FOLLOW_UP_METHODS,
  PRAYED_FOR_OPTIONS,
  VISIBILITY_OPTIONS,
  formatPrayerDate,
  labelFor,
  type CongregationPrayerUpdate,
  type EditorPrayerRequest,
} from "@/lib/prayer-requests";

async function EditorPrayerContent({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims?.sub) {
    return (
      <p>
        Sign in with the authorized Google account to review prayer requests.{" "}
        <Link href="/login" className="underline">
          Go to sign in
        </Link>
      </p>
    );
  }

  const { data: isEditor } = await supabase.rpc("is_editor");
  if (!isEditor) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
        This Google account is signed in, but it is not the authorized editor.
      </p>
    );
  }

  const [{ data, error }, { data: updateData }] = await Promise.all([
    supabase
      .from("editor_prayer_requests")
      .select("*")
      .order("is_urgent", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("editor_prayer_request_updates")
      .select("*")
      .order("created_at", { ascending: true }),
  ]);

  const requests = (data ?? []) as EditorPrayerRequest[];
  const updates = (updateData ?? []) as CongregationPrayerUpdate[];

  return (
    <div className="grid gap-4">
      {params.updated === "1" ? (
        <p className="text-sm text-green-700">Prayer request updated.</p>
      ) : null}
      {params.error === "status" ? (
        <p className="text-sm text-red-600">
          This prayer request status could not be updated.
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-red-600">{error.message}</p>
      ) : requests.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
          No active prayer requests.
        </p>
      ) : (
        <ul className="grid gap-4">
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
                    {request.keep_name_private
                      ? "Name kept private"
                      : (request.name ?? "Anonymous")}
                  </h2>
                  {request.is_urgent ? (
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                      Urgent
                    </span>
                  ) : null}
                  <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs dark:bg-zinc-800">
                    {labelFor(VISIBILITY_OPTIONS, request.visibility)}
                  </span>
                </div>
                {request.keep_name_private && request.name ? (
                  <p className="mt-1 text-sm text-zinc-500">
                    Submitted as {request.name}
                  </p>
                ) : null}
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {[
                    labelFor(PRAYED_FOR_OPTIONS, request.prayed_for),
                    labelFor(CATEGORY_OPTIONS, request.category),
                    request.status.replace("_", " "),
                    `Expires ${formatPrayerDate(request.expires_at)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-3 text-sm leading-6">{request.request_body}</p>
                {request.wants_follow_up ? (
                  <p className="mt-3 text-sm">
                    Follow-up requested by{" "}
                    {labelFor(FOLLOW_UP_METHODS, request.follow_up_method)}:{" "}
                    {request.contact}
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-zinc-500">No follow-up requested.</p>
                )}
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
                        <p className="mt-1">{update.body}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <form
                  action={updatePrayerRequestStatus}
                  className="mt-4 flex flex-wrap items-end gap-3"
                >
                  <input type="hidden" name="id" value={request.id} />
                  <label className="grid gap-1 text-sm">
                    Status
                    <select
                      name="status"
                      defaultValue={request.status}
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In progress</option>
                      <option value="answered">Answered</option>
                    </select>
                  </label>
                  <button
                    type="submit"
                    className="rounded-full border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
                  >
                    Save status
                  </button>
                </form>
                <div className="mt-6 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                  <h3 className="text-sm font-semibold">Add an update</h3>
                  <div className="mt-3">
                    <PrayerUpdateForm id={request.id} editor />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function EditorPrayerPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; error?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Prayer requests</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Review every active request, including pastor-only and prayer team
          submissions. Urgent requests are listed first.
        </p>
        <p className="mt-2 text-sm">
          <Link href="/editor" className="underline">
            Back to event editor
          </Link>
        </p>
      </div>
      <Suspense fallback={<p>Loading prayer requests...</p>}>
        <EditorPrayerContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
