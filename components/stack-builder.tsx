"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { itemsOf, totalOf } from "@/lib/bundles";
import { completeSelection, formatPrice, isAvailable, makeRef, materialOf, MAX_STACK, needsLetter, optionsOf, priceOf, productHref, STACKABLE, type Item, type Selection } from "@/lib/catalog";
import { strandOf } from "@/lib/strand";
import { beadCount, fitFor, inSize, refInSize, sizeOfWrist, WRIST, wristOfSize, wristText } from "@/lib/wrist";
import { Stage, type StageHandle, type StageMode } from "./mandrel/stage";
import { ProductPicture } from "./picture";
import { fieldClass, OptionSelects } from "./option-picker";
import { useShop } from "./shop-provider";
import { Button } from "@/components/ui/button";
import { StylingPanel } from "./styling-panel";
import { DrawnNote, OutsideRange, WristSlider } from "./wrist-slider";
import { cn } from "@/lib/utils";

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
/** A wrist that explains the sizes in a list: 6 in if it can, else the middle of their common size. */
function wristOf(refs: string[]): number {
  if (same(refs.map((r) => refInSize(r, WRIST.start)), refs)) return WRIST.start;
  const sizes = new Set(itemsOf(refs).map((i) => i.sel.size));
  return sizes.size === 1 ? wristOfSize([...sizes][0]!) : WRIST.start;
}
const Arrow = ({ up }: { up?: boolean }) => <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4" className={up ? "rotate-180" : undefined}><path d="M8 2v12M3.5 9.5 8 14l4.5-4.5" /></svg>;

export function StackBuilder({ shared }: { shared: string[] | null }) {
  const { stack: mine, wrist: saved, setWrist, setStack, addToCart, announce } = useShop();
  // A shared stack is only looked at until the visitor changes it or takes it over.
  const [viewing, setViewing] = useState<string[] | null>(shared?.length ? shared : null);
  const [wrist, setHere] = useState(() => (shared?.length ? wristOf(shared) : saved ?? wristOf(mine)));
  const [measured, setMeasured] = useState(saved !== null);
  const viewingShared = viewing !== null && mine.length > 0 && !same(viewing, mine);
  // The wrist sizes every strand of the visitor's own stack; a shared one is shown as it was sent.
  const items = viewing ?? (measured ? mine.map((r) => refInSize(r, wrist)) : mine);
  const [ids, setIds] = useState<string[]>([]);
  const nextId = useRef(0);
  const keys = items.map((_, i) => ids[i] ?? `s${i}`);
  const [picked, setPicked] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ refs: string[]; keys: string[]; said: string } | null>(null);
  const [full, setFull] = useState(false);
  const [asking, setAsking] = useState<string | null>(null); // the strand whose letter is being chosen; it stays while the keyboard goes through the letters
  const [mode, setMode] = useState<StageMode>("poster");
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null), undoRef = useRef<HTMLButtonElement>(null), letterRef = useRef<HTMLSelectElement>(null), stage = useRef<StageHandle>(null);

  useEffect(() => setOrigin(window.location.origin), []);
  // A shared link opened by someone with no stack of their own becomes their stack,
  // unless a very quick visitor has already changed it: this effect can run after a first click.
  const changed = useRef(false);
  useEffect(() => {
    if (viewing && !changed.current && (mine.length === 0 || same(viewing, mine))) commit(viewing, keys, wristOf(viewing) === saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (undo) undoRef.current?.focus(); }, [undo]);

  function commit(next: string[], nextKeys: string[], fitted = measured) {
    changed.current = true;
    setStack(next);
    setIds(nextKeys);
    setViewing(null);
    setMeasured(fitted);
    setCopied(false);
    setUndo(null);
    setFull(false);
    // The old items in the address would win over later edits on reload.
    if (window.location.search) window.history.replaceState(null, "", "/stack");
  }
  function measure(w: number) {
    setHere(w);
    setWrist(w);
    if (viewing) commit(viewing.map((r) => refInSize(r, w)), keys, true);
    else setMeasured(true);
  }
  function move(i: number, by: -1 | 1) {
    const swap = <T,>(a: T[]) => { const b = [...a]; [b[i], b[i + by]] = [b[i + by], b[i]]; return b; };
    commit(swap(items), swap(keys));
    announce(`${list[i].product.name} moved to position ${i + by + 1}`);
  }
  function remove(i: number) {
    const before = { refs: items, keys, said: `${list[i].product.name} removed.` };
    commit(items.filter((_, k) => k !== i), keys.filter((_, k) => k !== i));
    setPicked(null);
    setUndo(before);
  }
  function add(slug: string) {
    const p = STACKABLE.find((x) => x.slug === slug)!;
    if (items.length >= MAX_STACK) { setFull(true); announce(FULL); return; }
    const key = `n${nextId.current++}`;
    commit([...items, makeRef(p, inSize(p, {}, wrist))], [...keys, key]);
    setAsking(null);
    if (p.options.initial) setPicked(null); // the question below takes the place of the strand's tools
    announce(`${p.name} added, ${items.length + 1} of ${MAX_STACK}${p.options.initial ? ". Choose its letter" : ""}`);
  }
  /** A letter only completes a piece: a shared stack that is being looked at stays apart from the visitor's own. */
  function engrave(i: number, sel: Selection) {
    const next = items.map((r, k) => (k === i ? makeRef(list[i].product, sel) : r));
    if (!viewingShared) return commit(next, keys);
    setViewing(next);
    window.history.replaceState(null, "", `/stack?items=${next.join(",")}`);
  }
  function askLetter() {
    setUndo(null);
    setPicked(null);
    setAsking(keys[blank]);
    setTimeout(() => { letterRef.current?.scrollIntoView({ block: "center" }); letterRef.current?.focus({ preventScroll: true }); }, 0);
  }

  const FULL = `The mandrel holds ${MAX_STACK} strands. Take one off to add another.`;
  const list = itemsOf(items), total = totalOf(items);
  const shareLink = origin ? `${origin}/stack?items=${items.join(",")}` : "";
  const unmade = measured && !viewing ? list.filter((i) => fitFor(i.product, wrist).size === null) : [];
  const size = sizeOfWrist(wrist), out = list.some((i) => !i.available), ok = list.length > 0 && !out && !unmade.length;
  const blank = list.findIndex(needsLetter), asked = asking && keys.includes(asking) ? keys.indexOf(asking) : blank;
  const label = !list.length ? "Choose a bracelet first" : unmade.length ? `${unmade[0].product.name} is not made in ${size.label}` : out ? "One bracelet is sold out" : blank >= 0 ? "Choose a letter" : list.length === 1 ? `Add this to bag, ${formatPrice(total)}` : `Add these ${list.length} to bag, ${formatPrice(total)}`;
  const beads = list.reduce((n, i) => n + beadCount(i.product, fitFor(i.product, wrist).inside), 0);
  const strandKey = list.map((i, k) => `${keys[k]}:${i.product.slug}:${i.sel.finish}:${i.sel.initial}`).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- size does not change a strand, the wrist does
  const strands = useMemo(() => list.map((i, k) => strandOf(i.product, i.sel, keys[k])), [strandKey]);
  const at = keys.indexOf(picked ?? "");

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
  const square = "flex h-11 w-11 items-center justify-center rounded border border-edge hover:border-ink disabled:border-line disabled:text-line";

  return (
    <>
      <section aria-label="Your stack" className="relative">
        <div className="px-gutter pb-3 pt-4 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:mx-auto lg:max-w-shop lg:pt-[min(5vh,3rem)]">
          <h1 className="lg:text-[clamp(3rem,5vw,5.25rem)]">Build <br className="hidden lg:block" />a stack</h1>
        </div>
        <Stage
          picture={{ id: "bare" }} fromBare alt={list.length ? `${list.map((i) => i.product.name).join(", ")} on a lacquered sizing mandrel` : "A lacquered sizing mandrel with an inlaid inch scale"}
          strands={strands} wrist={wrist} onWrist={measure} onTap={setPicked} onMode={setMode} handle={stage}
        >
          {mode === "still" && list.length > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-page px-gutter lg:pl-[40%]">
              {list.map((i, k) => <ProductPicture key={keys[k]} product={i.product} sel={i.sel} sizes="200px" className="-mx-[4%] w-[30%] max-w-[15rem] min-w-0" />)}
            </div>
          )}
        </Stage>
      </section>

      <div className="mx-auto max-w-shop px-gutter">
        <div className="grid gap-x-12 gap-y-1 pt-3 lg:grid-cols-[1.25fr_1.1fr_auto] lg:items-center lg:pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 lg:block">
            <p data-testid="reading" className="text-[1.0625rem] font-medium sm:text-read lg:text-lg xl:text-read">{list.length ? `${wristText(wrist)} in wrist: ${size.label}, about ${beads} beads` : "Your stack is waiting"}</p>
            <p className="lg:mt-0.5"><span data-testid="stack-total" className="text-read font-medium">{formatPrice(total)}</span> <span className="text-soft">for {list.length} of {MAX_STACK} bracelets</span></p>
          </div>
          <WristSlider value={wrist} onChange={measure} label={measured ? "Your wrist" : "Wrist"} />
          <div className="pt-3 lg:pt-0"><Button size="lg" className="w-full lg:min-w-64" disabled={!ok} onClick={() => { if (blank >= 0) askLetter(); else addToCart(items, { after: () => stage.current?.leave() ?? Promise.resolve() }); }}>{label}</Button></div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-1 text-pretty text-sm text-soft lg:mt-4 [&>:last-child]:lg:ml-auto"><p>Add bracelets in the order you would wear them. Three to five usually feels right.</p><DrawnNote still={mode === "still"} showing="each piece on its own" /><OutsideRange /></div>

        <div className="mt-3 min-h-11">
          {undo ? (
            <p role="status" className="flex items-center gap-4">{undo.said} <button ref={undoRef} className="link min-h-11 px-1" onClick={() => { commit(undo.refs, undo.keys); announce("Put back"); }}>Undo</button></p>
          ) : at >= 0 ? (
            <div role="group" aria-label={`${list[at].product.name}, strand ${at + 1}`} data-testid="strand-tools" className="flex flex-wrap items-center gap-x-5">
              <span>{list[at].product.name}</span>
              <button className="link min-h-11 disabled:text-soft disabled:no-underline" disabled={at === 0} onClick={() => move(at, -1)}>Move left</button>
              <button className="link min-h-11 disabled:text-soft disabled:no-underline" disabled={at === list.length - 1} onClick={() => move(at, 1)}>Move right</button>
              <button className="link min-h-11" onClick={() => remove(at)}>Remove</button>
            </div>
          ) : asked >= 0 ? (
            <div data-testid="letter-question" className="flex items-center gap-x-3 sm:gap-x-4">
              <label htmlFor="stack-letter">{asked === blank ? `Which letter for ${list[asked].product.name}?` : `Letter for ${list[asked].product.name}`}</label>
              <select ref={letterRef} id="stack-letter" value={list[asked].sel.initial ?? ""} onBlur={() => setAsking(null)} onChange={(e) => { setAsking(keys[asked]); engrave(asked, { ...list[asked].sel, initial: e.target.value }); }} className={fieldClass}>
                <option value="" disabled>Choose</option>
                {optionsOf(list[asked].product).find((o) => o.id === "initial")!.values.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
              </select>
              {asked === blank && <span className="text-sm text-soft max-sm:hidden">{shownWith(list[asked])}</span>}
            </div>
          ) : full ? <p className="text-error">{FULL}</p> : mode === "live" && list.length > 0 ? <p className="text-soft">Tap a strand to move it or take it off.</p> : null}
        </div>

        {viewingShared && (
          <div className="mt-4 flex flex-col gap-4 border-y border-line py-5 sm:flex-row sm:items-center sm:justify-between">
            <p><span className="font-medium">You&apos;re viewing a shared stack.</span> <span className="text-soft">Your own stack of {mine.length} is still saved.</span></p>
            <div className="flex gap-3">
              <Button onClick={() => commit(items, keys)}>Make this my stack</Button>
              <Button variant="outline" onClick={() => { setViewing(null); setHere(saved ?? wristOf(mine)); window.history.replaceState(null, "", "/stack"); }}>Back to mine</Button>
            </div>
          </div>
        )}

        <h2 className="mt-8 text-section">Add from the collection</h2>
        <ul className="-mx-gutter mt-4 flex snap-x gap-1 overflow-x-auto px-gutter pb-2 lg:mx-0 lg:grid lg:grid-cols-7 lg:gap-x-4 lg:gap-y-6 lg:overflow-visible lg:px-0">
          {STACKABLE.map((p) => {
            const f = fitFor(p, wrist), sel = inSize(p, {}, wrist);
            const no = f.size === null ? `Not made in ${f.wanted.label}` : !isAvailable(p, sel) ? "Sold out" : "";
            return (
              <li key={p.slug} className="w-32 shrink-0 snap-start lg:w-auto">
                <button aria-label={no ? `${p.name}, ${no.toLowerCase()}` : `Add ${p.name} to stack`} disabled={!!no} onClick={() => add(p.slug)} className="block w-full rounded text-left hover:bg-raised disabled:hover:bg-transparent">
                  <ProductPicture product={p} decorative sizes="(min-width: 1024px) 13vw, 128px" className={cn(no && "opacity-50")} />
                  <span className="block px-1 pb-2"><span className="block font-serif text-lg leading-tight">{p.name}</span><span className="block text-sm text-soft">{no || (f.loose ? `${formatPrice(priceOf(p, sel))}, a loose fit` : formatPrice(priceOf(p, sel)))}</span></span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2>In your stack</h2>
              {items.length > 0 && <button onClick={() => { const before = { refs: items, keys, said: "Stack cleared." }; commit([], []); setPicked(null); setUndo(before); }} className="link min-h-11">Clear stack</button>}
            </div>
            <ol className="mt-3 divide-y divide-line border-y border-line">
              {list.map((it, i) => {
                const f = fitFor(it.product, wrist);
                return (
                  <li key={keys[i]} data-testid="stack-item" className="flex items-center gap-3 py-3 sm:gap-4">
                    <div className="flex flex-col gap-1">
                      <button className={square} disabled={i === 0} aria-label={`Move ${it.product.name} up, position ${i + 1}`} onClick={() => move(i, -1)}><Arrow up /></button>
                      <button className={square} disabled={i === list.length - 1} aria-label={`Move ${it.product.name} down, position ${i + 1}`} onClick={() => move(i, 1)}><Arrow /></button>
                    </div>
                    <ProductPicture product={it.product} sel={it.sel} decorative sizes="96px" className="hidden w-24 shrink-0 sm:block" />
                    <div className="min-w-0 flex-1">
                      <Link href={productHref(it.product, it.sel)} className="font-serif text-name hover:underline hover:decoration-edge hover:underline-offset-4">{it.product.name}</Link>
                      <p className="text-sm text-soft">{materialOf(it.product, it.sel)}</p>
                      <p className="text-sm text-soft">{measured && !viewing ? f.note || f.label : sizeOfRef(it.sel.size)}</p>
                      {needsLetter(it) && <p className="text-sm text-soft">{shownWith(it)}, until you choose one</p>}
                      <div className="mt-2 flex flex-wrap gap-2">
                        <OptionSelects product={it.product} sel={it.sel} skip={["size"]} open={needsLetter(it) ? ["initial"] : []} label={`${it.product.name}, position ${i + 1}`} onChange={(sel, id) => (id === "initial" ? engrave(i, sel) : commit(items.map((r, k) => (k === i ? makeRef(it.product, sel) : r)), keys))} />
                      </div>
                    </div>
                    <span>{it.available ? formatPrice(it.price) : "Sold out"}</span>
                    <button aria-label={`Remove ${it.product.name} from stack`} onClick={() => remove(i)} className="flex h-11 w-11 items-center justify-center text-soft hover:text-ink"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden stroke="currentColor" strokeWidth="1.4"><path d="m3 3 10 10M13 3 3 13" /></svg></button>
                  </li>
                );
              })}
              {!list.length && <li className="py-6 text-soft">Nothing yet. Add a bracelet above, or start from a <Link href="/stacks" className="link text-ink">ready-made stack</Link>.</li>}
            </ol>
          </div>
          <div className="min-w-0 lg:col-span-5">
            <h2><label htmlFor="share-link">Share this stack</label></h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <input id="share-link" ref={linkRef} readOnly data-testid="share-link" value={shareLink} onFocus={(e) => e.currentTarget.select()} className="h-11 min-w-0 flex-1 basis-48 rounded border border-edge bg-raised px-3 text-sm text-soft" />
              <Button variant="outline" onClick={copy} disabled={!items.length || !shareLink}>Copy share link</Button>
            </div>
            <p className="mt-2 text-sm text-soft" aria-live="polite">{copied ? "Link copied. Anyone who opens it sees this exact stack." : "The link carries your stack, so it opens the same on any device."}</p>
          </div>
        </div>
        <StylingPanel items={items} />
      </div>
    </>
  );
}
const shownWith = ({ product, sel }: Item) => `Shown with the letter ${completeSelection(product, sel).initial}`;
const sizeOfRef = (id?: string) => (id ? id[0].toUpperCase() + id.slice(1) : "");
