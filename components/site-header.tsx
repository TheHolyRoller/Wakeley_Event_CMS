import Link from "next/link";
import { createClient } from "@/utils/supabase/server";

export async function SiteHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email =
    typeof data?.claims?.email === "string" ? data.claims.email : null;

  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-black">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Tirana City Events
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/editor" className="hover:underline">
            Editor
          </Link>
          {email ? (
            <form action="/auth/sign-out" method="post">
              <button type="submit" className="hover:underline">
                Sign out
              </button>
            </form>
          ) : (
            <Link href="/login" className="hover:underline">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
