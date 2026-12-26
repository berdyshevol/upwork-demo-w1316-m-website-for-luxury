import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";
import { sharedWriter } from "@/lib/shared-writer";

/** For the owner, not for shoppers: no page links here unless a key is already saved in this browser. */
export const metadata: Metadata = { title: "Styling notes, for the owner", robots: { index: false } };
export const dynamic = "force-dynamic"; // says what this deployment does now, not what it did when it was built

export default function SettingsPage() {
  const live = sharedWriter() !== null;
  return (
    <section className="mx-auto max-w-shop px-gutter pb-8 pt-8 lg:pt-14 [&>*]:max-w-2xl">
      <h1 className="lg:text-[4.5rem]">Styling notes</h1>
      <p className="mt-5 text-lg">This page is for the owner of the shop. Shoppers never need it.</p>
      <p data-testid="writer" className="mt-4 text-soft">
        {live
          ? "The stack builder offers a short note on how to wear a stack. On this site the notes are written live by AI, in a queue that can take a minute or more. When it is busy, the shopper gets a prepared note."
          : "The stack builder offers a short note on how to wear a stack. On this site the notes are prepared: sentences of our own, put together for the pieces and the occasion. They need no key and cost nothing."}
      </p>
      <p className="mt-4 text-soft">
        To see notes written live by an AI model, paste a key of your own below. It is saved only in this browser and is sent
        straight from the browser to the provider, never to our server. The provider may charge your account for each note.
      </p>
      <SettingsForm live={live} />
    </section>
  );
}
