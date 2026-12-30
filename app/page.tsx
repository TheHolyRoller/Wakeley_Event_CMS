import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/utils/supabase/server";
import { formatEventWhen, type UpcomingEvent } from "@/lib/events";

async function UpcomingEvents() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("upcoming_events")
    .select("*")
    .order("next_start", { ascending: true });

  if (error) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
        Could not load events: {error.message}
      </p>
    );
  }

  const events = (data ?? []) as UpcomingEvent[];

  if (events.length === 0) {
    return (
      <p className="rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
        No upcoming published events yet.
      </p>
    );
  }

  return (
    <ul className="grid gap-4">
      {events.map((event) => (
        <li
          key={event.id}
          className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
        >
          {event.image_url ? (
            <img
              src={event.image_url}
              alt=""
              className="mb-4 max-h-56 w-full rounded-xl object-cover"
            />
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">{event.title}</h2>
            {event.badge_text ? (
              <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs dark:bg-zinc-800">
                {event.badge_text}
              </span>
            ) : null}
            {event.type ? (
              <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs dark:bg-zinc-800">
                {event.type}
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {formatEventWhen(event.next_start, event.timezone)} –{" "}
            {formatEventWhen(event.next_end, event.timezone)} ({event.timezone})
          </p>
          {event.location_name ? (
            <p className="mt-2 text-sm">{event.location_name}</p>
          ) : null}
          {event.speaker_name ? (
            <p className="mt-2 text-sm font-medium">{event.speaker_name}</p>
          ) : null}
          {event.speaker_description ? (
            <p className="mt-1 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
              {event.speaker_description}
            </p>
          ) : null}
          {event.description ? (
            <p className="mt-3 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
              {event.description}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Upcoming events</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Published events are public. Drafts stay visible only to the editor.
          Prayer requests are handled separately on the{" "}
          <Link href="/prayer" className="underline">
            prayer page
          </Link>
          . Other apps can read the same list from{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs dark:bg-zinc-800">
            /api/events
          </code>{" "}
          with the publishable API key.
        </p>
      </div>
      <Suspense fallback={<p>Loading events...</p>}>
        <UpcomingEvents />
      </Suspense>
    </main>
  );
}
