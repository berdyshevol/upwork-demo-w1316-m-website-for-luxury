"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { generateStylingNote, loadByok, PROVIDERS, type Byok } from "@/lib/llm";
import { OCCASIONS, seededNote } from "@/lib/styling";
import { Button } from "@/components/ui/button";

type Source = "byok" | "shared" | "seeded";
interface Result { text: string; source: Source; note?: string }

export const BYOK_HINT = "Choose a provider and paste your API key in Settings to enable live AI.";
const SHARED_PROGRESS = "Answering on the author's shared key, this takes a while. Add your own key in Settings for instant replies.";
const POLL_MS = 2000;
const MAX_WAIT_MS = 3 * 60 * 1000;

export function StylingPanel({ items }: { items: string[] }) {
  const [byok, setByok] = useState<Byok | null>(null);
  const [shared, setShared] = useState<boolean | null>(null);
  const [occasion, setOccasion] = useState("");
  const [busy, setBusy] = useState<null | "byok" | "shared">(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const cancelled = useRef(false);

  useEffect(() => {
    setByok(loadByok());
    fetch("/api/styling")
      .then((r) => r.json())
      .then((j: { shared?: boolean }) => setShared(!!j.shared))
      .catch(() => setShared(false));
    return () => {
      cancelled.current = true;
    };
  }, []);

  useEffect(() => {
    if (busy !== "shared") return;
    const t0 = Date.now();
    const iv = setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(iv);
  }, [busy]);

  const seeded = (note?: string): Result => ({ text: seededNote(items, occasion).text, source: "seeded", note });

  async function viaShared(): Promise<Result> {
    const res = await fetch("/api/styling", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ slugs: items, occasion }),
    });
    const created = (await res.json()) as { mode: string; id?: string; error?: string };
    if (created.mode === "off") {
      setShared(false);
      return seeded();
    }
    if (created.mode === "rate-limited")
      return seeded("The shared key is busy right now — please try again in a minute. Here are our atelier notes meanwhile.");
    if (created.mode !== "queued" || !created.id) return seeded("The shared key couldn't take the request, so here are our atelier notes.");
    const started = Date.now();
    while (Date.now() - started < MAX_WAIT_MS) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      if (cancelled.current) break;
      try {
        const job = (await (await fetch(`/api/styling?id=${encodeURIComponent(created.id)}`)).json()) as {
          status: string; response?: string; error?: string;
        };
        if (job.status === "done" && job.response) return { text: job.response, source: "shared" };
        if (job.status !== "running") return seeded("The shared key couldn't finish this one, so here are our atelier notes.");
      } catch {
        /* transient: keep polling */
      }
    }
    return seeded("The shared key took longer than 3 minutes, so here are our atelier notes. Add your own key for instant replies.");
  }

  async function request() {
    setResult(null);
    setElapsed(0);
    const cfg = loadByok();
    setByok(cfg);
    try {
      if (cfg) {
        setBusy("byok");
        try {
          setResult({ text: await generateStylingNote(cfg, items, occasion), source: "byok" });
        } catch {
          setResult(seeded("Your key couldn't reach the provider just now, so here are our atelier notes instead. Check the key in Settings."));
        }
      } else {
        setBusy("shared");
        setResult(await viaShared());
      }
    } catch {
      setResult(seeded());
    } finally {
      setBusy(null);
    }
  }

  const providerLabel = byok ? PROVIDERS.find((p) => p.id === byok.provider)?.label ?? "mock" : "";
  const sourceLabel: Record<Source, string> = {
    byok: `Your key · ${providerLabel} ${byok?.model ?? ""}`.trim(),
    shared: "Author's shared key",
    seeded: "Atelier notes · seeded copy",
  };

  return (
    <section className="mt-20 grid gap-10 border-t border-sand pt-14 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
      <div className="min-w-0">
        <p className="eyebrow">AI styling note</p>
        <h2 className="mt-3 text-4xl">How should you wear it?</h2>
        <p className="mt-4 text-sm leading-relaxed text-taupe">
          Name the occasion or the mood, and our stylist writes a note for exactly the bracelets in your stack.
        </p>
        <form
          className="mt-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void request();
          }}
        >
          <label htmlFor="occasion" className="eyebrow">Occasion or vibe</label>
          <input
            id="occasion"
            value={occasion}
            maxLength={80}
            onChange={(e) => setOccasion(e.target.value)}
            placeholder="e.g. a summer wedding"
            className="mt-3 h-12 w-full border-b border-espresso/40 bg-transparent font-serif text-2xl outline-none placeholder:text-sand focus:border-espresso"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            {OCCASIONS.map((o) => (
              <button
                type="button"
                key={o.value}
                aria-label={`Use: ${o.label}`}
                onClick={() => setOccasion(o.value)}
                className="border border-sand px-3 py-1.5 text-[11px] uppercase tracking-[0.15em] text-taupe transition hover:border-espresso hover:text-espresso"
              >
                {o.label}
              </button>
            ))}
          </div>
          <Button type="submit" size="lg" className="mt-8 w-full sm:w-auto" disabled={!!busy}>
            {busy ? "Writing…" : "Write my styling note"}
          </Button>
        </form>
        <div className="mt-6 text-xs leading-relaxed text-taupe">
          {byok ? (
            <p>Using your own {providerLabel} key — it stays in this browser and calls the provider directly. <Link href="/settings" className="underline underline-offset-4">Change</Link></p>
          ) : shared === false ? (
            <p data-testid="byok-hint">{BYOK_HINT} <Link href="/settings" className="text-espresso underline underline-offset-4">Open Settings</Link></p>
          ) : shared ? (
            <p>No key needed: notes are written on the author&apos;s shared key, which queues and can take a minute or more. <Link href="/settings" className="text-espresso underline underline-offset-4">Add your own key</Link> for instant replies.</p>
          ) : null}
        </div>
      </div>

      <div className="relative min-h-64 min-w-0 bg-linen p-8 sm:p-12">
        {busy === "shared" && (
          <div role="status" className="text-sm leading-relaxed text-taupe">
            <div className="mb-4 h-px w-full overflow-hidden bg-sand"><div className="h-px w-1/3 animate-pulse bg-gold" /></div>
            <p>{SHARED_PROGRESS}</p>
            <p className="mt-2 text-xs">Waiting {elapsed}s…</p>
          </div>
        )}
        {busy === "byok" && <p role="status" className="font-serif text-xl italic text-taupe">Our stylist is writing…</p>}
        {!busy && result && (
          <article>
            <p className="eyebrow" data-testid="styling-source">{sourceLabel[result.source]}</p>
            <p data-testid="styling-note" className="mt-5 whitespace-pre-line font-serif text-2xl leading-snug">
              {result.text}
            </p>
            {result.note && <p className="mt-6 text-xs text-taupe">{result.note}</p>}
          </article>
        )}
        {!busy && !result && (
          <div className="flex h-full flex-col justify-center">
            <p className="font-serif text-2xl italic text-taupe">&ldquo;Your note will appear here — written for your bracelets, your occasion.&rdquo;</p>
          </div>
        )}
      </div>
    </section>
  );
}
