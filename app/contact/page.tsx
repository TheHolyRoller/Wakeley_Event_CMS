import { ContactForm } from "./contact-form";

export default function ContactPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Send a message to the church. Each request is stored in the contact
          spreadsheet.
        </p>
      </div>
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <ContactForm />
      </section>
    </main>
  );
}
