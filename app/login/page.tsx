import { Suspense } from "react";

async function LoginError({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  if (params.error !== "auth") {
    return null;
  }

  return (
    <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      Google sign-in did not complete. Try again after the Google provider is
      enabled in Supabase.
    </p>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-16">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Editor sign in</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          Sign in here with an authorized Google account to open the event form.
          You do not need to create the event in the Supabase dashboard.
        </p>
      </div>
      <Suspense fallback={null}>
        <LoginError searchParams={searchParams} />
      </Suspense>
      <a
        href="/auth/google"
        className="rounded-full bg-zinc-950 px-5 py-3 text-center text-sm font-medium text-white dark:bg-white dark:text-black"
      >
        Continue with Google
      </a>
    </main>
  );
}
