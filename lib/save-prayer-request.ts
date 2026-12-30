import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { parsePrayerRequestForm } from "@/lib/prayer-requests";

export type SavedPrayerRequest =
  | { error: string }
  | { id: string; token: string };

export async function savePrayerRequest(
  formData: FormData,
): Promise<SavedPrayerRequest> {
  const parsed = parsePrayerRequestForm(formData);
  if ("error" in parsed) {
    return parsed;
  }

  const supabase = await createClient();
  const id = crypto.randomUUID();
  const updateToken = crypto.randomUUID();

  const { error } = await supabase.from("prayer_requests").insert({
    id,
    update_token: updateToken,
    name: parsed.name,
    contact: parsed.contact,
    request_body: parsed.request_body,
    prayed_for: parsed.prayed_for,
    category: parsed.category,
    visibility: parsed.visibility,
    wants_follow_up: parsed.wants_follow_up,
    follow_up_method: parsed.follow_up_method,
    is_urgent: parsed.is_urgent,
    keep_name_private: parsed.keep_name_private,
  });

  if (error) {
    return {
      error:
        "This prayer request could not be saved. Please check the form and try again.",
    };
  }

  revalidatePath("/prayer");
  revalidatePath("/editor/prayer");
  return { id, token: updateToken };
}
