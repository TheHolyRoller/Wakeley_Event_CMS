import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/utils/supabase/server";
import { DeleteEventButton } from "../delete-event-button";
import { EventForm } from "../event-form";
import type { EventRecord } from "@/lib/events";

async function EditEventContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims?.sub) {
    return (
      <p>
        Sign in with the authorized Google account to edit events.{" "}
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
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return <p className="text-sm text-red-600">{error.message}</p>;
  }

  if (!data) {
    notFound();
  }

  const event = data as EventRecord;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Edit event</h2>
        <div className="flex items-center gap-4">
          <DeleteEventButton id={event.id} title={event.title} />
          <Link href="/editor" className="text-sm underline">
            Back to editor
          </Link>
        </div>
      </div>
      <EventForm event={event} />
    </section>
  );
}

export default function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Edit event</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Update a published event, or delete it immediately. Changes appear on
          the public listing and API after you save.
        </p>
      </div>
      <Suspense fallback={<p>Loading event...</p>}>
        <EditEventContent params={params} />
      </Suspense>
    </main>
  );
}
