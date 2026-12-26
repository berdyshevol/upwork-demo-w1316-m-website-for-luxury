"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { generateStylingNote, loadByok, PROVIDERS, type Byok } from "@/lib/llm";
import { itemsOf } from "@/lib/bundles";
import { materialOf } from "@/lib/catalog";
import { OCCASIONS, seededNote } from "@/lib/styling";
import { Button } from "@/components/ui/button";

type Source = "byok" | "shared" | "seeded";
interface Result { text: string; source: Source; note?: string }
/** What a note is about: the pieces, their materials and their order. A new size is still the same stack. */
const about = (items: string[]) => itemsOf(items).map((i) => `${i.product.slug} ${materialOf(i.product, i.sel)}`).join();

const POLL_MS = 2000;
const MAX_WAIT_MS = 3 * 60 * 1000;

/** A prepared note for the stack, put together from our own sentences. It is written live only where the
 *  owner has set that up (README, "Styling note"), and then the page says so. Keys are never a shopper's business. */
export function StylingPanel({ items }: { items: string[] }) {
  const [byok, setByok] = useState<Byok | null>(null);
  const [shared, setShared] = useState<boolean | null>(null);
  const [occasion, setOccasion] = useState("");
  const [busy, setBusy] = useState<null | "byok" | "shared">(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<(Result & { about: string }) | null>(null);
  const cancelled = useRef(false);
  const empty = !items.length, note = result?.about === about(items) ? result : null;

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
      return seeded("The live writer is busy right now, so here is a prepared note. You can try again in a minute.");
    if (created.mode !== "queued" || !created.id) return seeded("The live writer could not take this one, so here is a prepared note.");
    const started = Date.now();
    while (Date.now() - started < MAX_WAIT_MS) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      if (cancelled.current) break;
      try {
        const job = (await (await fetch(`/api/styling?id=${encodeURIComponent(created.id)}`)).json()) as {
          status: string; response?: string; error?: string;
        };
        if (job.status === "done" && job.response) return { text: job.response, source: "shared" };
        if (job.status !== "running") return seeded("The live writer could not finish this one, so here is a prepared note.");
      } catch {
        /* transient: keep polling */
      }
    }
    return seeded("The live writer took longer than three minutes, so here is a prepared note.");
  }

  async function request() {
    if (empty) return;
    const show = (r: Result) => setResult({ ...r, about: about(items) });
    setResult(null);
    setElapsed(0);
    const cfg = loadByok();
    setByok(cfg);
    try {
      if (cfg) {
        setBusy("byok");
        try {
          show({ text: await generateStylingNote(cfg, items, occasion), source: "byok" });
        } catch {
          show(seeded(`${PROVIDERS.find((p) => p.id === cfg.provider)?.label ?? "The provider"} could not be reached with the saved key, so here is a prepared note.`));
        }
      } else {
        setBusy("shared");
        show(await viaShared());
      }
    } catch {
      show(seeded());
    } finally {
      setBusy(null);
    }
  }

  const providerLabel = byok ? PROVIDERS.find((p) => p.id === byok.provider)?.label ?? "mock" : "";
  const sourceLabel: Record<Source, string> = {
    byok: `Written live by AI, ${providerLabel} ${byok?.model ?? ""}`.trim(),
    shared: "Written live by AI",
    seeded: "Prepared note",
  };

  return (
    <section className="mt-14 grid gap-x-12 gap-y-8 border-t border-line pt-10 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-5">
        <h2>How should you wear it?</h2>
        <p className="mt-4 text-sm leading-relaxed text-soft">
          Name the occasion or the mood for a short note on wearing exactly the bracelets in your stack.
        </p>
        <form
          className="mt-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void request();
          }}
        >
          <label htmlFor="occasion" className="block">Occasion or vibe</label>
          <input
            id="occasion"
            value={occasion}
            maxLength={80}
            onChange={(e) => setOccasion(e.target.value)}
            placeholder="e.g. a summer wedding"
            className="mt-3 h-12 w-full border-b border-edge bg-transparent text-lg placeholder:text-soft focus:border-ink"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            {OCCASIONS.map((o) => (
              <button
                type="button"
                key={o.value}
                aria-label={`Use: ${o.label}`}
                onClick={() => setOccasion(o.value)}
                className="min-h-11 rounded border border-edge px-4 transition-colors duration-150 hover:border-ink"
              >
                {o.label}
              </button>
            ))}
          </div>
          <Button type="submit" size="lg" className="mt-8 w-full sm:w-auto" disabled={!!busy || empty}>
            {busy ? "One moment…" : "Show my styling note"}
          </Button>
        </form>
        <div className="mt-6 text-sm leading-relaxed text-soft">
          {byok ? (
            <p>Notes are written live by {providerLabel}, with the key saved in this browser. <Link href="/settings" className="text-ink link">Change</Link></p>
          ) : shared === false ? (
            <p data-testid="note-kind">These are prepared notes: our own sentences, put together for your pieces and your occasion.</p>
          ) : shared ? (
            <p data-testid="note-kind">Notes are written live by AI, which can take a minute or more. If it is busy, you get a prepared note.</p>
          ) : null}
        </div>
      </div>

      <div className="relative min-h-48 min-w-0 bg-raised p-6 sm:p-10 lg:col-span-7">
        {busy === "shared" && (
          <div role="status" className="text-sm leading-relaxed text-soft">
            <div className="mb-4 h-px w-full overflow-hidden bg-line"><div className="h-px w-1/3 animate-pulse bg-lacquer" /></div>
            <p>Your note is being written. This can take a minute or more.</p>
            <p className="mt-2 text-sm" aria-hidden>{elapsed} s</p>
          </div>
        )}
        {busy === "byok" && <p role="status" className="text-soft">Your note is being written…</p>}
        {!busy && note && (
          <article>
            <p className="text-sm text-soft" data-testid="styling-source">{sourceLabel[note.source]}</p>
            <p data-testid="styling-note" className="mt-5 whitespace-pre-line text-read">
              {note.text}
            </p>
            {note.note && <p className="mt-6 text-sm text-soft">{note.note}</p>}
          </article>
        )}
        {!busy && !note && (empty
          ? <p data-testid="note-empty" className="text-soft">Add a bracelet to your stack first. Your note will be about the pieces in it, and no others.</p>
          : <p className="text-soft">Your note will appear here, for your bracelets and your occasion.</p>
        )}
      </div>
    </section>
  );
}
