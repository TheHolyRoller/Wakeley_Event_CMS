import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type",
};

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

function getApiKey(request: Request) {
  const url = new URL(request.url);
  return (
    request.headers.get("apikey") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    url.searchParams.get("apikey")
  );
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

  const { data, error } = await supabase
    .from("upcoming_events")
    .select("*")
    .eq("published", true)
    .order("next_start", { ascending: true });

  if (error) {
    return json({ error: error.message }, 500);
  }

  return json({ events: data ?? [] });
}
