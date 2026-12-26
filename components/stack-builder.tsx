"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { writeStackCookieClient } from "@/lib/stack-cookie";
import { formatPrice, MAX_STACK, type Bracelet } from "@/lib/catalog";
import { BeadArt, StackArt } from "./bead-art";
import { Button } from "@/components/ui/button";
import { StylingPanel } from "./styling-panel";

function same(a: string[], b: string[]) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

export function StackBuilder({ mine, shared, catalog }: { mine: string[]; shared: string[] | null; catalog: Bracelet[] }) {
  const bySlug = useMemo(() => new Map(catalog.map((b) => [b.slug, b])), [catalog]);
  const conflict = shared !== null && mine.length > 0 && !same(shared, mine);
  const [items, setItems] = useState<string[]>(shared ?? mine);
  const [viewingShared, setViewingShared] = useState(conflict);
  const router = useRouter();
  const persist = (next: string[]) => {
    writeStackCookieClient(next);
    router.refresh(); // header count re-reads the cookie
  };
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);

  // A shared link opened by someone with no stack of their own becomes their stack.
  useEffect(() => {
    setOrigin(window.location.origin);
    if (shared !== null && !conflict && !same(shared, mine)) persist(shared);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commit = (next: string[]) => {
    setItems(next);
    setViewingShared(false);
    setCopied(false);
    persist(next);
  };

  const list = items.map((s) => bySlug.get(s)).filter(Boolean) as Bracelet[];
  const total = list.reduce((n, b) => n + b.price, 0);
  const shareLink = origin ? `${origin}/stack?items=${items.join(",")}` : "";

  async function copy() {
    if (!shareLink) return;
    try {
      await navigator.clipboard.writeText(shareLink);
    } catch {
      linkRef.current?.select();
      document.execCommand("copy");
    }
    setCopied(true);
  }

  return (
    <div className="mt-12">
      {viewingShared && (
        <div className="mb-8 flex flex-col gap-4 border border-gold/50 bg-linen px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            <span className="font-serif text-xl">You&apos;re viewing a shared stack.</span>{" "}
            <span className="text-taupe">Your own stack of {mine.length} is still saved.</span>
          </p>
          <div className="flex gap-3">
            <Button size="sm" onClick={() => commit(items)}>Make this my stack</Button>
            <Button size="sm" variant="outline" onClick={() => { setItems(mine); setViewingShared(false); }}>Back to mine</Button>
          </div>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div className="min-w-0">
          <div className="relative aspect-square bg-linen">
            {list.length ? (
              <StackArt items={list} className="h-full w-full" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                <p className="font-serif text-3xl">Your stack is waiting</p>
                <p className="mt-3 max-w-xs text-sm text-taupe">Add a bracelet below — we suggest beginning with Aurelia as your anchor.</p>
              </div>
            )}
          </div>
          <div className="mt-6 flex items-end justify-between border-b border-sand pb-5">
            <div>
              <p className="eyebrow">Stack total</p>
              <p className="mt-1 text-xs text-taupe">{list.length} of {MAX_STACK} bracelets</p>
            </div>
            <p data-testid="stack-total" className="font-serif text-4xl" aria-live="polite">{formatPrice(total)}</p>
          </div>

          <div className="mt-6">
            <label htmlFor="share-link" className="eyebrow">Share this stack</label>
            <div className="mt-3 flex gap-2">
              <input
                id="share-link"
                ref={linkRef}
                readOnly
                data-testid="share-link"
                value={shareLink}
                onFocus={(e) => e.currentTarget.select()}
                className="h-11 min-w-0 flex-1 border border-sand bg-white/60 px-3 text-xs text-taupe outline-none focus:border-espresso"
              />
              <Button size="md" variant="outline" onClick={copy} disabled={!items.length || !shareLink}>
                Copy share link
              </Button>
            </div>
            <p className="mt-2 min-h-5 text-xs text-taupe" aria-live="polite">
              {copied ? "Link copied — anyone who opens it sees this exact stack." : "The link carries your stack, so it opens the same on any device."}
            </p>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl">In your stack</h2>
            {items.length > 0 && (
              <button onClick={() => commit([])} className="text-[11px] uppercase tracking-[0.2em] text-taupe hover:text-espresso">
                Clear stack
              </button>
            )}
          </div>
          <ol className="mt-5 divide-y divide-sand/70 border-y border-sand/70">
            {list.map((b, i) => (
              <li key={`${b.slug}-${i}`} data-testid="stack-item" className="flex items-center gap-4 py-4">
                <span className="w-5 text-xs text-taupe">{i + 1}</span>
                <div className="h-16 w-16 shrink-0 bg-linen"><BeadArt b={b} view="ring" className="h-full w-full p-1" /></div>
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${b.slug}`} className="font-serif text-xl hover:text-gold">{b.name}</Link>
                  <p className="truncate text-[11px] uppercase tracking-[0.15em] text-taupe">{b.material}</p>
                </div>
                <span className="text-sm">{formatPrice(b.price)}</span>
                <button
                  aria-label={`Remove ${b.name} from stack`}
                  onClick={() => commit(items.filter((_, k) => k !== i))}
                  className="ml-1 text-lg leading-none text-taupe transition hover:text-espresso"
                >
                  ×
                </button>
              </li>
            ))}
            {!list.length && <li className="py-6 text-sm text-taupe">Nothing yet. Choose from the collection below.</li>}
          </ol>

          <h3 className="mt-10 eyebrow">Add from the collection</h3>
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-3">
            {catalog.map((b) => (
              <button
                key={b.slug}
                aria-label={`Add ${b.name} to stack`}
                disabled={items.length >= MAX_STACK}
                onClick={() => commit([...items, b.slug])}
                className="group border border-transparent bg-linen/70 p-2 text-left transition hover:border-sand hover:bg-linen disabled:opacity-40"
              >
                <BeadArt b={b} view="ring" className="aspect-square w-full transition-transform duration-500 group-hover:scale-105" />
                <span className="mt-1 block truncate font-serif text-base">{b.name}</span>
                <span className="block text-[11px] text-taupe">+ {formatPrice(b.price)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <StylingPanel items={items} />
    </div>
  );
}
