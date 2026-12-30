"use client";

import { FormEvent, useState } from "react";
import { parseContactRequestForm } from "@/lib/contact-requests";

const fieldClass =
  "rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950";

export function ContactForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = parseContactRequestForm(new FormData(form));
    if ("skip" in parsed) {
      form.reset();
      setSent(true);
      return;
    }
    if ("error" in parsed) {
      setError(parsed.error);
      setSent(false);
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "fetch",
        },
        body: new FormData(form),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok || payload.error) {
        setError(payload.error ?? "The contact request could not be sent.");
        setSent(false);
        return;
      }
      form.reset();
      setSent(true);
    } catch {
      setError("The contact request could not be sent.");
      setSent(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <label className="hidden" aria-hidden="true">
        Company
        <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
      <label className="grid gap-1 text-sm">
        Name
        <input
          name="name"
          required
          maxLength={120}
          autoComplete="name"
          className={fieldClass}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Email
        <input
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          className={fieldClass}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Phone
        <input
          name="phone"
          type="tel"
          maxLength={40}
          autoComplete="tel"
          className={fieldClass}
        />
        <span className="text-xs text-zinc-500">Optional.</span>
      </label>
      <label className="grid gap-1 text-sm">
        Message
        <textarea
          name="message"
          required
          rows={7}
          maxLength={4000}
          className={fieldClass}
        />
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {sent ? (
        <p className="text-sm text-green-700">
          Thank you. Your message has been sent.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-zinc-950 px-5 py-3 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-black"
      >
        {pending ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
