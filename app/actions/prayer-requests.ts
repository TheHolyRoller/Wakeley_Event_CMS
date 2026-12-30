"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { savePrayerRequest } from "@/lib/save-prayer-request";
import { validatePrayerUpdate } from "@/lib/prayer-requests";

export type PrayerFormState = {
  error?: string;
};

export async function createPrayerRequest(
  _prev: PrayerFormState,
  formData: FormData,
): Promise<PrayerFormState> {
  const saved = await savePrayerRequest(formData);
  if ("error" in saved) {
    return saved;
  }

  redirect(`/prayer/submitted?id=${saved.id}&token=${saved.token}`);
}

export async function submitPrayerUpdate(
  _prev: PrayerFormState,
  formData: FormData,
): Promise<PrayerFormState> {
  const id = String(formData.get("id") ?? "").trim();
  const token = String(formData.get("token") ?? "").trim();
  const kind = String(formData.get("kind") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!id || !token) {
    return { error: "This update link is missing or incomplete." };
  }

  const validationError = validatePrayerUpdate(kind, body);
  if (validationError) {
    return { error: validationError };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("prayer_request_updates").insert({
    prayer_request_id: id,
    update_token: token,
    kind,
    body,
  });

  if (error) {
    return { error: "This update could not be saved. The request may have expired, or the link may be invalid." };
  }

  revalidatePath("/prayer");
  revalidatePath("/editor/prayer");
  redirect(`/prayer/submitted?updated=1`);
}

export async function submitEditorPrayerUpdate(
  _prev: PrayerFormState,
  formData: FormData,
): Promise<PrayerFormState> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) {
    redirect("/login");
  }

  const { data: isEditor, error: editorError } = await supabase.rpc("is_editor");
  if (editorError || !isEditor) {
    return { error: "Only the authorized editor can add updates here." };
  }

  const id = String(formData.get("id") ?? "").trim();
  const kind = String(formData.get("kind") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const validationError = validatePrayerUpdate(kind, body);
  if (!id) {
    return { error: "Missing prayer request id." };
  }
  if (validationError) {
    return { error: validationError };
  }

  const { error } = await supabase.from("prayer_request_updates").insert({
    prayer_request_id: id,
    kind,
    body,
  });

  if (error) {
    return { error: "This update could not be saved." };
  }

  revalidatePath("/prayer");
  revalidatePath("/editor/prayer");
  return {};
}

export async function updatePrayerRequestStatus(formData: FormData) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) {
    redirect("/login");
  }

  const { data: isEditor } = await supabase.rpc("is_editor");
  if (!isEditor) {
    redirect("/editor/prayer?error=status");
  }

  const id = String(formData.get("id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  if (!id || !["open", "in_progress", "answered"].includes(status)) {
    redirect("/editor/prayer?error=status");
  }

  const { data, error } = await supabase
    .from("prayer_requests")
    .update({ status })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    redirect("/editor/prayer?error=status");
  }

  revalidatePath("/prayer");
  revalidatePath("/editor/prayer");
  redirect("/editor/prayer?updated=1");
}
