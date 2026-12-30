import { NextResponse } from "next/server";
import {
  createEventFromForm,
  updateEventFromForm,
} from "@/lib/save-event";

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!origin || !host) {
    return false;
  }

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "The event could not be saved." },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "The event form could not be read." },
      { status: 400 },
    );
  }

  const id = String(formData.get("id") ?? "").trim();
  const result = id
    ? await updateEventFromForm(formData)
    : await createEventFromForm(formData);

  if (result.error === "Sign in with the authorized Google account to manage events.") {
    return NextResponse.json(result, { status: 401 });
  }

  if (result.error === "Only the authorized editor can manage events.") {
    return NextResponse.json(result, { status: 403 });
  }

  if (result.error) {
    return NextResponse.json(result, { status: 400 });
  }

  return NextResponse.json(result);
}
