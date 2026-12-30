import Link from "next/link";
import { Suspense } from "react";

async function SubmittedContent({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; token?: string; updated?: string }>;
}) {
  const params = await searchParams;
  const updateHref =
    params.id && params.token
      ? `/prayer/update?id=${encodeURIComponent(params.id)}&token=${encodeURIComponent(params.token)}`
      : null;

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">
        {params.updated === "1" ? "Update received" : "Prayer request received"}
      </h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        {params.updated === "1"
          ? "Thank you. Your update has been added to this prayer request."
          : "Thank you. This request will stay active for 30 days."}
      </p>
      {updateHref ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-lg font-semibold">Keep this private update link</h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Use it later to report progress or an answered prayer. Anyone with
            the link can send an update for this request.
          </p>
          <Link href={updateHref} className="mt-4 inline-flex text-sm font-medium underline">
            Send an update
          </Link>
        </div>
      ) : null}
    </>
  );
}

export default function PrayerSubmittedPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; token?: string; updated?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <Suspense fallback={<p>Loading confirmation...</p>}>
        <SubmittedContent searchParams={searchParams} />
      </Suspense>
      <Link href="/prayer" className="text-sm underline">
        Back to prayer requests
      </Link>
    </main>
  );
}
