import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { createClient } from "@/utils/supabase/server";
import { DeleteEventButton } from "./delete-event-button";
import { EventForm } from "./event-form";
import {
  defaultDeleteDateFromInstant,
  formatEventWhen,
  type EventRecord,
} from "@/lib/events";

async function EditorContent({
  searchParams,
}: {
  searchParams: Promise<{
    created?: string;
    updated?: string;
    deleted?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims?.sub) {
    return (
      <p>
        Sign in with the authorized Google account to manage events.{" "}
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

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("starts_at", { ascending: true });

  const events = (data ?? []) as EventRecord[];
  await io();
  const defaultDeleteDate = defaultDeleteDateFromInstant(
    new Date().toISOString(),
    "Europe/Tirane",
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-xl font-semibold">Create event</h2>
        {params.created === "1" ? (
          <p className="mt-2 text-sm text-green-700">Event created.</p>
        ) : null}
        {params.updated === "1" ? (
          <p className="mt-2 text-sm text-green-700">Event updated.</p>
        ) : null}
        {params.deleted === "1" ? (
          <p className="mt-2 text-sm text-green-700">Event deleted.</p>
        ) : null}
        {params.error === "delete" ? (
          <p className="mt-2 text-sm text-red-600">
            This event could not be deleted.
          </p>
        ) : null}
        <div className="mt-4">
          <EventForm defaultDeleteDate={defaultDeleteDate} />
        </div>
      </section>
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-xl font-semibold">Your events</h2>
        {error ? (
          <p className="mt-3 text-sm text-red-600">{error.message}</p>
        ) : events.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
            No events yet.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {events.map((event) => (
              <li
                key={event.id}
                className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{event.title}</p>
                  <span className="text-xs uppercase tracking-wide text-zinc-500">
                    {event.published ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {formatEventWhen(event.starts_at, event.timezone)}
                </p>
                {event.type || event.speaker_name ? (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {[event.type, event.speaker_name].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
                <div className="mt-3 flex items-center gap-4">
                  <Link
                    href={`/editor/${event.id}`}
                    className="inline-flex text-sm font-medium underline"
                  >
                    Edit
                  </Link>
                  <DeleteEventButton id={event.id} title={event.title} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function EditorPage({
  searchParams,
}: {
  searchParams: Promise<{
    created?: string;
    updated?: string;
    deleted?: string;
    error?: string;
  }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Event editor</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Create events here, edit a published event, or delete an event
          immediately. Published events appear on the public listing and API.
        </p>
        <p className="mt-2 text-sm">
          <Link href="/editor/prayer" className="underline">
            Review prayer requests
          </Link>
        </p>
      </div>
      <Suspense fallback={<p>Loading editor...</p>}>
        <EditorContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
