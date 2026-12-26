import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";

export const metadata: Metadata = { title: "AI settings" };

export default function SettingsPage() {
  return (
    <section className="mx-auto max-w-shop px-gutter pb-8 pt-8 lg:pt-14 [&>*]:max-w-2xl">
      <h1 className="lg:text-[4.5rem]">Bring your own key</h1>
      <p className="mt-5 text-soft">
        Styling notes work without a key: they run on the author&apos;s shared key, which is queued and can take a minute or more.
        Paste your own key for instant replies. It is saved only in this browser&apos;s localStorage and sent straight from your
        browser to the provider, never to our server.
      </p>
      <SettingsForm />
    </section>
  );
}
