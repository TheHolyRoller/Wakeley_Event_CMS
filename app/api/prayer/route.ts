import { createClient } from "@supabase/supabase-js";
import { savePrayerRequest } from "@/lib/save-prayer-request";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "apikey, authorization, content-type, accept, x-requested-with",
};

const churchHosts = new Set([
  "localhost",
  "127.0.0.1",
  "tiranacitychurch.com",
  "www.tiranacitychurch.com",
]);

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

function getApiKey(request: Request, formData?: FormData) {
  const url = new URL(request.url);
  const fromForm = formData?.get("apikey");
  return (
    request.headers.get("apikey") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    url.searchParams.get("apikey") ??
    (typeof fromForm === "string" ? fromForm : null)
  );
}

function wantsJson(request: Request) {
  const accept = request.headers.get("accept") ?? "";
  return accept.includes("application/json") || request.headers.get("x-requested-with") === "fetch";
}

function churchRedirect(request: Request, status: "sent" | "error") {
  const referer = request.headers.get("referer");
  if (!referer) return null;

  try {
    const url = new URL(referer);
    if (!churchHosts.has(url.hostname)) return null;
    url.searchParams.set("prayer", status);
    url.hash = "prayer";
    return Response.redirect(url, 303);
  } catch {
    return null;
  }
}

async function readFormData(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const payload = (await request.json()) as Record<string, unknown>;
    const formData = new FormData();
    for (const [key, value] of Object.entries(payload)) {
      if (typeof value === "boolean") {
        if (value) formData.set(key, "on");
        continue;
      }
      if (value == null) continue;
      formData.set(key, String(value));
    }
    return formData;
  }

  return request.formData();
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: Request) {
  const expectedKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const providedKey = getApiKey(request);

  if (!expectedKey || providedKey !== expectedKey) {
    return json({ error: "Missing or invalid API key" }, 401);
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    expectedKey,
  );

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
    return json({ error: error.message }, 500);
  }

  return json({
    requests: data ?? [],
    updates: updateError ? [] : (updateData ?? []),
  });
}

export async function POST(request: Request) {
  const expectedKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let formData: FormData;

  try {
    formData = await readFormData(request);
  } catch {
    return json({ error: "The prayer request could not be read." }, 400);
  }

  const providedKey = getApiKey(request, formData);
  if (!expectedKey || providedKey !== expectedKey) {
    if (!wantsJson(request)) {
      const redirect = churchRedirect(request, "error");
      if (redirect) return redirect;
    }
    return json({ error: "Missing or invalid API key" }, 401);
  }

  const saved = await savePrayerRequest(formData);
  if ("error" in saved) {
    if (!wantsJson(request)) {
      const redirect = churchRedirect(request, "error");
      if (redirect) return redirect;
    }
    return json({ error: saved.error }, 400);
  }

  if (!wantsJson(request)) {
    const redirect = churchRedirect(request, "sent");
    if (redirect) return redirect;
  }

  return json({ ok: true, id: saved.id, token: saved.token });
}
