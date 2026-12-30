import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { zonedLocalToIso } from "@/lib/events";
import { uploadEventImage } from "@/lib/r2";
import type { EventFormState } from "@/lib/event-form-state";

type EventPayload = {
  title: string;
  type: string | null;
  description: string | null;
  starts_at: string;
  ends_at: string;
  timezone: string;
  location_name: string | null;
  location_url: string | null;
  image_url: string | null;
  badge_text: string | null;
  speaker_name: string | null;
  speaker_description: string | null;
  attendee_count: number;
  recurrence: string;
  recurrence_interval: number;
  recurrence_until: string | null;
  delete_at: string | null;
  published: boolean;
};

function optionalText(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value.length > 0 ? value : null;
}

function optionalUrl(formData: FormData, key: string) {
  const value = optionalText(formData, key);
  if (!value) {
    return null;
  }
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function combineDateAndTime(
  formData: FormData,
  dateKey: string,
  timeKey: string,
  fallbackTime: string,
) {
  const date = String(formData.get(dateKey) ?? "").trim();
  if (!date) {
    return "";
  }
  const time = String(formData.get(timeKey) ?? "").trim() || fallbackTime;
  return `${date}T${time}`;
}

export async function getEditorClient() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    return { supabase, status: "unauthenticated" as const };
  }

  const { data: isEditor, error: editorError } = await supabase.rpc("is_editor");
  if (editorError || !isEditor) {
    return { supabase, status: "forbidden" as const };
  }

  return { supabase, status: "ok" as const };
}

function parseEventForm(formData: FormData): EventPayload | { error: string } {
  const title = String(formData.get("title") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "UTC");
  const startsLocal = combineDateAndTime(
    formData,
    "starts_date",
    "starts_time",
    "18:00",
  );
  const endsLocal = combineDateAndTime(formData, "ends_date", "ends_time", "20:00");

  if (!title || !startsLocal || !endsLocal) {
    return { error: "Title, start date, and end date are required." };
  }

  let startsAt: string;
  let endsAt: string;

  try {
    startsAt = zonedLocalToIso(startsLocal, timezone);
    endsAt = zonedLocalToIso(endsLocal, timezone);
  } catch {
    return { error: "Start and end times must be valid dates." };
  }

  if (new Date(endsAt) <= new Date(startsAt)) {
    return { error: "End time must be after the start time." };
  }

  const recurrenceUntilLocal = combineDateAndTime(
    formData,
    "recurrence_until_date",
    "recurrence_until_time",
    "23:59",
  );
  const deleteAtLocal = combineDateAndTime(
    formData,
    "delete_date",
    "delete_time",
    "00:00",
  );
  const attendeeCount = Number(formData.get("attendee_count") ?? 0);
  const recurrenceInterval = Number(formData.get("recurrence_interval") ?? 1);

  if (!Number.isInteger(attendeeCount) || attendeeCount < 0) {
    return { error: "Attendee count must be a whole number of 0 or more." };
  }

  if (!Number.isInteger(recurrenceInterval) || recurrenceInterval < 1) {
    return { error: "Recurrence interval must be a whole number of 1 or more." };
  }

  let recurrenceUntil: string | null = null;
  let deleteAt: string | null = null;

  try {
    recurrenceUntil = recurrenceUntilLocal
      ? zonedLocalToIso(recurrenceUntilLocal, timezone)
      : null;
    deleteAt = deleteAtLocal
      ? zonedLocalToIso(deleteAtLocal, timezone)
      : null;
  } catch {
    return { error: "Optional dates must be valid." };
  }

  return {
    title,
    type: optionalText(formData, "type"),
    description: optionalText(formData, "description"),
    starts_at: startsAt,
    ends_at: endsAt,
    timezone,
    location_name: optionalText(formData, "location_name"),
    location_url: optionalUrl(formData, "location_url"),
    image_url: optionalUrl(formData, "image_url"),
    badge_text: optionalText(formData, "badge_text"),
    speaker_name: optionalText(formData, "speaker_name"),
    speaker_description: optionalText(formData, "speaker_description"),
    attendee_count: attendeeCount,
    recurrence: String(formData.get("recurrence") ?? "none"),
    recurrence_interval: recurrenceInterval,
    recurrence_until: recurrenceUntilLocal ? recurrenceUntil : null,
    delete_at: deleteAtLocal ? deleteAt : null,
    published: formData.get("published") === "on",
  };
}

async function withUploadedImage(
  formData: FormData,
  payload: EventPayload,
): Promise<EventPayload | { error: string }> {
  const imageFile = formData.get("image_file");
  if (!(imageFile instanceof File) || imageFile.size === 0) {
    return payload;
  }

  try {
    const uploaded = await uploadEventImage(imageFile);
    if ("error" in uploaded) {
      return uploaded;
    }
    return { ...payload, image_url: uploaded.url };
  } catch {
    return { error: "The image could not be uploaded to storage." };
  }
}

function revalidateEventPaths(id?: string) {
  revalidatePath("/");
  revalidatePath("/editor");
  if (id) {
    revalidatePath(`/editor/${id}`);
  }
}

export async function createEventFromForm(
  formData: FormData,
): Promise<EventFormState> {
  const auth = await getEditorClient();
  if (auth.status === "unauthenticated") {
    return { error: "Sign in with the authorized Google account to manage events." };
  }
  if (auth.status === "forbidden") {
    return { error: "Only the authorized editor can manage events." };
  }

  const parsed = parseEventForm(formData);
  if ("error" in parsed) {
    return parsed;
  }

  const payload = await withUploadedImage(formData, parsed);
  if ("error" in payload) {
    return payload;
  }

  const { error } = await auth.supabase.from("events").insert(payload);

  if (error) {
    return { error: error.message };
  }

  revalidateEventPaths();
  return { ok: true };
}

export async function updateEventFromForm(
  formData: FormData,
): Promise<EventFormState> {
  const auth = await getEditorClient();
  if (auth.status === "unauthenticated") {
    return { error: "Sign in with the authorized Google account to manage events." };
  }
  if (auth.status === "forbidden") {
    return { error: "Only the authorized editor can manage events." };
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { error: "Missing event id." };
  }

  const parsed = parseEventForm(formData);
  if ("error" in parsed) {
    return parsed;
  }

  const payload = await withUploadedImage(formData, parsed);
  if ("error" in payload) {
    return payload;
  }

  const { data, error } = await auth.supabase
    .from("events")
    .update(payload)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { error: error.message };
  }

  if (!data) {
    return { error: "This event could not be updated." };
  }

  revalidateEventPaths(id);
  return { ok: true };
}

export async function deleteEventById(id: string) {
  const auth = await getEditorClient();
  if (auth.status !== "ok") {
    return false;
  }

  const { data, error } = await auth.supabase
    .from("events")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return false;
  }

  revalidateEventPaths(id);
  return true;
}
