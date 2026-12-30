import Link from "next/link";
import { Suspense } from "react";
import { PrayerUpdateForm } from "../prayer-update-form";

async function UpdateContent({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; token?: string }>;
}) {
  const params = await searchParams;

  if (!params.id || !params.token) {
    return (
      <>
        <h1 className="text-3xl font-semibold tracking-tight">Prayer update</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          This update link is missing or incomplete. Use the private link from
          the confirmation page after sending a request.
        </p>
      </>
    );
  }

  return (
    <>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Prayer update</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Report progress or an answered prayer. This option stays available
          while the original request is within its 30-day lifetime.
        </p>
      </div>
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <PrayerUpdateForm id={params.id} token={params.token} />
      </section>
    </>
  );
}

export default function PrayerUpdatePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; token?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <Suspense fallback={<p>Loading update form...</p>}>
        <UpdateContent searchParams={searchParams} />
      </Suspense>
      <Link href="/prayer" className="text-sm underline">
        Back to prayer requests
      </Link>
    </main>
  );
}
