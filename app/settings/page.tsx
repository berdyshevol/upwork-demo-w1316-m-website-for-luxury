import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";

export const metadata: Metadata = { title: "AI settings — Elevé" };

export default function SettingsPage() {
  return (
    <section className="mx-auto max-w-2xl px-5 py-14 sm:px-8 sm:py-20">
      <p className="eyebrow">AI settings</p>
      <h1 className="mt-4 text-5xl">Bring your own key</h1>
      <p className="mt-5 text-[15px] leading-relaxed text-taupe">
        Styling notes work without a key: they run on the author&apos;s shared key, which is queued and can take a minute or more.
        Paste your own key for instant replies. It is saved only in this browser&apos;s localStorage and sent straight from your
        browser to the provider — never to our server.
      </p>
      <SettingsForm />
    </section>
  );
}
