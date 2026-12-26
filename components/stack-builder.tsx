"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { itemsOf, totalOf } from "@/lib/bundles";
import { formatPrice, isAvailable, makeRef, materialOf, MAX_STACK, priceOf, productHref, STACKABLE, withOptions } from "@/lib/catalog";
import { SIZE_CHART } from "@/lib/options";
import { ProductArt, StackArt } from "./bead-art";
import { OptionSelects } from "./option-picker";
import { useShop } from "./shop-provider";
import { Button } from "@/components/ui/button";
import { StylingPanel } from "./styling-panel";

function same(a: string[], b: string[]) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

export function StackBuilder({ shared }: { shared: string[] | null }) {
  const { stack: mine, setStack, addToCart, announce } = useShop();
  // A shared stack is only looked at until the visitor changes it or takes it over.
  const [viewing, setViewing] = useState<string[] | null>(shared?.length ? shared : null);
  const viewingShared = viewing !== null && mine.length > 0 && !same(viewing, mine);
  const items = viewing ?? mine;
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);

  useEffect(() => setOrigin(window.location.origin), []);
  // A shared link opened by someone with no stack of their own becomes their stack,
  // unless a very quick visitor has already changed it: this effect can run after a first click.
  const changed = useRef(false);
  useEffect(() => {
    if (viewing && !changed.current && (mine.length === 0 || same(viewing, mine))) commit(viewing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function commit(next: string[]) {
    changed.current = true;
    setStack(next);
    setViewing(null);
    setCopied(false);
    // The old items in the address would win over later edits on reload.
    if (window.location.search) window.history.replaceState(null, "", "/stack");
  }
  function move(i: number, by: -1 | 1) {
    const next = [...items];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    commit(next);
    announce(`${list[i].product.name} moved to position ${i + by + 1}`);
  }

  const list = itemsOf(items);
  const total = totalOf(items);
  const shareLink = origin ? `${origin}/stack?items=${items.join(",")}` : "";
  const sizes = new Set(list.map((i) => i.sel.size));
  const size = sizes.size === 1 ? [...sizes][0]! : "";
  const allOk = list.every((i) => i.available);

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
            <Button size="sm" variant="outline" onClick={() => { setViewing(null); window.history.replaceState(null, "", "/stack"); }}>Back to mine</Button>
          </div>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div className="min-w-0 lg:sticky lg:top-28 lg:h-fit">
          <div className="relative aspect-square bg-linen">
            {list.length ? (
              <StackArt items={list} className="h-full w-full" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                <p className="font-serif text-3xl">Your stack is waiting</p>
                <p className="mt-3 max-w-xs text-sm text-taupe">Add a bracelet from the collection. Aurelia is a good one to begin with.</p>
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

          <Button size="lg" className="mt-6 w-full" disabled={!list.length || !allOk} onClick={() => addToCart(items)}>
            {allOk ? "Add the stack to cart" : "One bracelet is sold out"}
          </Button>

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
              {copied ? "Link copied. Anyone who opens it sees this exact stack." : "The link carries your stack, so it opens the same on any device."}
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
          <label className="mt-3 flex items-center gap-3 text-sm">
            Your wrist
            <select value={size} disabled={!list.length} onChange={(e) => commit(items.map((r) => withOptions(r, { size: e.target.value })))} className="h-11 min-w-0 border border-espresso/30 bg-transparent px-3">
              {!size && <option value="" disabled>{list.length ? "Mixed sizes" : "Add a bracelet first"}</option>}
              {SIZE_CHART.map((s) => <option key={s.id} value={s.id}>{s.wristFrom} to {s.wristTo} in, {s.label}</option>)}
            </select>
          </label>
          <ol className="mt-5 divide-y divide-sand/70 border-y border-sand/70">
            {list.map((it, i) => (
              <li key={i} data-testid="stack-item" className="flex items-center gap-3 py-4 sm:gap-4">
                <div className="flex flex-col">
                  <button className="flex h-8 w-8 items-center justify-center disabled:opacity-25" disabled={i === 0} aria-label={`Move ${it.product.name} up, position ${i + 1}`} onClick={() => move(i, -1)}>↑</button>
                  <button className="flex h-8 w-8 items-center justify-center disabled:opacity-25" disabled={i === list.length - 1} aria-label={`Move ${it.product.name} down, position ${i + 1}`} onClick={() => move(i, 1)}>↓</button>
                </div>
                <div className="hidden h-16 w-16 shrink-0 bg-linen sm:block"><ProductArt product={it.product} sel={it.sel} decorative className="h-full w-full p-1" /></div>
                <div className="min-w-0 flex-1">
                  <Link href={productHref(it.product, it.sel)} className="font-serif text-xl hover:underline hover:underline-offset-4">{it.product.name}</Link>
                  <p className="text-sm text-taupe">{materialOf(it.product, it.sel)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <OptionSelects product={it.product} sel={it.sel} label={`${it.product.name}, position ${i + 1}`} onChange={(sel) => commit(items.map((r, k) => (k === i ? makeRef(it.product, sel) : r)))} />
                  </div>
                </div>
                <span className="text-sm">{it.available ? formatPrice(it.price) : "Sold out"}</span>
                <button
                  aria-label={`Remove ${it.product.name} from stack`}
                  onClick={() => commit(items.filter((_, k) => k !== i))}
                  className="h-11 w-9 text-xl leading-none text-taupe hover:text-espresso"
                >
                  ×
                </button>
              </li>
            ))}
            {!list.length && <li className="py-6 text-sm text-taupe">Nothing yet. Choose from the collection below, or start from a <Link href="/stacks" className="underline underline-offset-4">ready-made stack</Link>.</li>}
          </ol>

          <h3 className="mt-10 text-2xl">Add from the collection</h3>
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {STACKABLE.map((p) => {
              const sel = { size: size || undefined };
              const out = !isAvailable(p, sel);
              return (
                <button
                  key={p.slug}
                  aria-label={out ? `${p.name}, sold out` : `Add ${p.name} to stack`}
                  disabled={out || items.length >= MAX_STACK}
                  onClick={() => { commit([...items, makeRef(p, sel)]); announce(`${p.name} added`); }}
                  className="border border-transparent bg-linen/70 p-2 text-left hover:border-sand hover:bg-linen disabled:opacity-40"
                >
                  <ProductArt product={p} decorative className="aspect-square w-full" />
                  <span className="mt-1 block font-serif text-base leading-tight">{p.name}</span>
                  <span className="block text-xs text-taupe">{out ? "Sold out" : `+ ${formatPrice(priceOf(p, sel))}`}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <StylingPanel items={items} />
    </div>
  );
}
