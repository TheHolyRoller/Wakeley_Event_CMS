import { metric } from "@vercel/functions";
import { parseContactRequestForm } from "@/lib/contact-requests";
import { appendContactRequest } from "@/lib/google-sheets";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "apikey, authorization, content-type, accept, x-requested-with",
};

const churchHosts = new Set([
  "localhost",
  "127.0.0.1",
  "tiranacitychurch.com",
  "www.tiranacitychurch.com",
  "tirana-city-church-website.vercel.app",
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
  return (
    accept.includes("application/json") ||
    request.headers.get("x-requested-with") === "fetch"
  );
}

function churchRedirect(request: Request, status: "sent" | "error") {
  const referer = request.headers.get("referer");
  if (!referer) return null;

  try {
    const url = new URL(referer);
    if (!churchHosts.has(url.hostname)) return null;
    url.searchParams.set("contact", status);
    url.hash = "contact-form";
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

export async function POST(request: Request) {
  const startedAt = performance.now();
  let outcome = "error";
  const expectedKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let formData: FormData;

  try {
    formData = await readFormData(request);
  } catch {
    metric("contact.submitted", 1, { outcome: "invalid" });
    metric("contact.duration_ms", performance.now() - startedAt, {
      outcome: "invalid",
    });
    return json({ error: "The contact request could not be read." }, 400);
  }

  const providedKey = getApiKey(request, formData);
  const sameOrigin = request.headers.get("origin") === new URL(request.url).origin;
  if (!sameOrigin && (!expectedKey || providedKey !== expectedKey)) {
    metric("contact.submitted", 1, { outcome: "unauthorized" });
    metric("contact.duration_ms", performance.now() - startedAt, {
      outcome: "unauthorized",
    });
    if (!wantsJson(request)) {
      const redirect = churchRedirect(request, "error");
      if (redirect) return redirect;
    }
    return json({ error: "Missing or invalid API key" }, 401);
  }

  const parsed = parseContactRequestForm(formData);
  if ("skip" in parsed) {
    metric("contact.submitted", 1, { outcome: "skipped" });
    metric("contact.duration_ms", performance.now() - startedAt, {
      outcome: "skipped",
    });
    if (!wantsJson(request)) {
      const redirect = churchRedirect(request, "sent");
      if (redirect) return redirect;
    }
    return json({ ok: true });
  }
  if ("error" in parsed) {
    outcome = "invalid";
    metric("contact.submitted", 1, { outcome });
    metric("contact.duration_ms", performance.now() - startedAt, { outcome });
    if (!wantsJson(request)) {
      const redirect = churchRedirect(request, "error");
      if (redirect) return redirect;
    }
    return json({ error: parsed.error }, 400);
  }

  try {
    await appendContactRequest(parsed);
    outcome = "success";
    metric("contact.submitted", 1, { outcome });
    metric("contact.duration_ms", performance.now() - startedAt, { outcome });
    if (!wantsJson(request)) {
      const redirect = churchRedirect(request, "sent");
      if (redirect) return redirect;
    }
    return json({ ok: true });
  } catch (error) {
    console.error("Contact request could not be saved to Google Sheets.", error);
    metric("contact.submitted", 1, { outcome: "sheets_error" });
    metric("contact.duration_ms", performance.now() - startedAt, {
      outcome: "sheets_error",
    });
    if (!wantsJson(request)) {
      const redirect = churchRedirect(request, "error");
      if (redirect) return redirect;
    }
    return json(
      { error: "The contact request could not be saved. Please try again." },
      500,
    );
  }
}
