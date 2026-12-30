export const PRAYED_FOR_OPTIONS = [
  { value: "myself", label: "Myself" },
  { value: "family", label: "Family" },
  { value: "friend", label: "Friend" },
  { value: "other", label: "Other" },
] as const;

export const CATEGORY_OPTIONS = [
  { value: "health", label: "Health" },
  { value: "family", label: "Family" },
  { value: "grief", label: "Grief" },
  { value: "finances", label: "Finances" },
  { value: "work_school", label: "Work/School" },
  { value: "guidance", label: "Guidance" },
  { value: "thanksgiving", label: "Thanksgiving" },
  { value: "other", label: "Other" },
] as const;

export const VISIBILITY_OPTIONS = [
  { value: "pastor", label: "Pastor only" },
  { value: "prayer_team", label: "Prayer team" },
  { value: "congregation", label: "Whole congregation" },
] as const;

export const FOLLOW_UP_METHODS = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
] as const;

export const UPDATE_KINDS = [
  { value: "progress", label: "Progress update" },
  { value: "answered", label: "Answered prayer" },
] as const;

export type PrayedFor = (typeof PRAYED_FOR_OPTIONS)[number]["value"];
export type PrayerCategory = (typeof CATEGORY_OPTIONS)[number]["value"];
export type PrayerVisibility = (typeof VISIBILITY_OPTIONS)[number]["value"];
export type FollowUpMethod = (typeof FOLLOW_UP_METHODS)[number]["value"];
export type PrayerUpdateKind = (typeof UPDATE_KINDS)[number]["value"];
export type PrayerStatus = "open" | "in_progress" | "answered";

export type PrayerRequestInput = {
  name: string | null;
  contact: string | null;
  request_body: string;
  prayed_for: PrayedFor | null;
  category: PrayerCategory | null;
  visibility: PrayerVisibility;
  wants_follow_up: boolean;
  follow_up_method: FollowUpMethod | null;
  is_urgent: boolean;
  keep_name_private: boolean;
};

export type CongregationPrayerRequest = {
  id: string;
  display_name: string | null;
  request_body: string;
  prayed_for: PrayedFor | null;
  category: PrayerCategory | null;
  is_urgent: boolean;
  status: PrayerStatus;
  created_at: string;
  expires_at: string;
};

export type CongregationPrayerUpdate = {
  id: string;
  prayer_request_id: string;
  kind: PrayerUpdateKind;
  body: string;
  created_at: string;
};

export type EditorPrayerRequest = {
  id: string;
  name: string | null;
  contact: string | null;
  request_body: string;
  prayed_for: PrayedFor | null;
  category: PrayerCategory | null;
  visibility: PrayerVisibility;
  wants_follow_up: boolean;
  follow_up_method: FollowUpMethod | null;
  is_urgent: boolean;
  keep_name_private: boolean;
  status: PrayerStatus;
  created_at: string;
  expires_at: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+0-9][0-9\s().-]{6,}$/;

function optionalValue(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text.length > 0 ? text : null;
}

function isPrayedFor(value: string): value is PrayedFor {
  return PRAYED_FOR_OPTIONS.some((option) => option.value === value);
}

function isCategory(value: string): value is PrayerCategory {
  return CATEGORY_OPTIONS.some((option) => option.value === value);
}

function isVisibility(value: string): value is PrayerVisibility {
  return VISIBILITY_OPTIONS.some((option) => option.value === value);
}

function isFollowUpMethod(value: string): value is FollowUpMethod {
  return FOLLOW_UP_METHODS.some((option) => option.value === value);
}

export function isPrayerUpdateKind(value: string): value is PrayerUpdateKind {
  return UPDATE_KINDS.some((option) => option.value === value);
}

export function labelFor(
  options: readonly { value: string; label: string }[],
  value: string | null,
) {
  return options.find((option) => option.value === value)?.label ?? null;
}

export function validatePrayerRequestInput(
  input: PrayerRequestInput,
): string | null {
  if (!input.request_body) {
    return "Please write your prayer request.";
  }
  if (input.request_body.length > 4000) {
    return "Prayer request must be 4000 characters or fewer.";
  }
  if (input.name && input.name.length > 120) {
    return "Name must be 120 characters or fewer.";
  }
  if (!isVisibility(input.visibility)) {
    return "Please choose who may see this request.";
  }
  if (input.prayed_for && !isPrayedFor(input.prayed_for)) {
    return "Please choose a valid option for who this is for.";
  }
  if (input.category && !isCategory(input.category)) {
    return "Please choose a valid category.";
  }
  if (input.wants_follow_up) {
    if (!input.contact) {
      return "Email or phone is required if you want follow-up.";
    }
    if (!input.follow_up_method) {
      return "Please choose a preferred contact method.";
    }
    if (input.follow_up_method === "email" && !EMAIL_PATTERN.test(input.contact)) {
      return "Please enter a valid email address for follow-up.";
    }
    if (input.follow_up_method === "phone" && !PHONE_PATTERN.test(input.contact)) {
      return "Please enter a valid phone number for follow-up.";
    }
  }
  return null;
}

export function parsePrayerRequestForm(
  formData: FormData,
): PrayerRequestInput | { error: string } {
  const prayedForRaw = optionalValue(formData.get("prayed_for"));
  const categoryRaw = optionalValue(formData.get("category"));
  const visibilityRaw = String(formData.get("visibility") ?? "pastor").trim();
  const followUpMethodRaw = optionalValue(formData.get("follow_up_method"));
  const wantsFollowUp = formData.get("wants_follow_up") === "on";

  const input: PrayerRequestInput = {
    name: optionalValue(formData.get("name")),
    contact: wantsFollowUp ? optionalValue(formData.get("contact")) : null,
    request_body: String(formData.get("request_body") ?? "").trim(),
    prayed_for: prayedForRaw && isPrayedFor(prayedForRaw) ? prayedForRaw : null,
    category: categoryRaw && isCategory(categoryRaw) ? categoryRaw : null,
    visibility: isVisibility(visibilityRaw) ? visibilityRaw : "pastor",
    wants_follow_up: wantsFollowUp,
    follow_up_method:
      wantsFollowUp && followUpMethodRaw && isFollowUpMethod(followUpMethodRaw)
        ? followUpMethodRaw
        : null,
    is_urgent: formData.get("is_urgent") === "on",
    keep_name_private: formData.get("keep_name_private") === "on",
  };

  if (prayedForRaw && !isPrayedFor(prayedForRaw)) {
    return { error: "Please choose a valid option for who this is for." };
  }
  if (categoryRaw && !isCategory(categoryRaw)) {
    return { error: "Please choose a valid category." };
  }
  if (!isVisibility(visibilityRaw)) {
    return { error: "Please choose who may see this request." };
  }
  if (wantsFollowUp && followUpMethodRaw && !isFollowUpMethod(followUpMethodRaw)) {
    return { error: "Please choose a preferred contact method." };
  }

  const error = validatePrayerRequestInput(input);
  if (error) {
    return { error };
  }
  return input;
}

export function validatePrayerUpdate(kind: string, body: string): string | null {
  if (!isPrayerUpdateKind(kind)) {
    return "Please choose whether this is a progress update or an answered prayer.";
  }
  if (!body) {
    return "Please write the update.";
  }
  if (body.length > 2000) {
    return "Update must be 2000 characters or fewer.";
  }
  return null;
}

export function formatPrayerDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}
