"use server";

import { redirect } from "next/navigation";
import {
  createEventFromForm,
  deleteEventById,
  getEditorClient,
  updateEventFromForm,
} from "@/lib/save-event";
import type { EventFormState } from "@/lib/event-form-state";

export type { EventFormState };

export async function createEvent(
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const auth = await getEditorClient();
  if (auth.status === "unauthenticated") {
    redirect("/login");
  }

  return createEventFromForm(formData);
}

export async function updateEvent(
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const auth = await getEditorClient();
  if (auth.status === "unauthenticated") {
    redirect("/login");
  }

  return updateEventFromForm(formData);
}

export async function deleteEvent(formData: FormData) {
  const auth = await getEditorClient();
  if (auth.status !== "ok") {
    redirect("/editor?error=delete");
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect("/editor?error=delete");
  }

  const deleted = await deleteEventById(id);
  if (!deleted) {
    redirect("/editor?error=delete");
  }

  redirect("/editor?deleted=1");
}
