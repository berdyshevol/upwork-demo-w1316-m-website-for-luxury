"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice, getProduct, isAvailable, makeRef, MAX_STACK, materialOf, optionsOf, parseRef, priceOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { SIZE_CHART } from "@/lib/options";
import { stagePicture } from "@/lib/renders";
import { strandOf } from "@/lib/strand";
import { beadCount, fitFor, inSize, offeredSizes, startWrist, wristOfSize, wristText } from "@/lib/wrist";
import { Stage, type StageHandle, type StageMode } from "./mandrel/stage";
import { Button } from "./ui/button";
import { chipClass, OptionPicker } from "./option-picker";
import { ProductPicture } from "./picture";
import { ProductWords } from "./product-shared";
import { DrawnNote, OutsideRange, WristSlider } from "./wrist-slider";
import { WishButton } from "./wish-button";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

const tool = "min-h-11 rounded border border-edge bg-page px-2 text-sm hover:border-ink disabled:text-soft lg:px-4 lg:text-base";

/** A bracelet on the mandrel. The wrist chooses the size; everything else follows from the catalogue. */
export function BraceletView({ product: p, initial, asked }: { product: Product; initial: Selection; /** The size named in the address, if any. */ asked?: string }) {
  const { addToCart, addToStack, setWrist, wrist: saved } = useShop();
  const [wrist, setHere] = useState(() => startWrist(p, saved, asked));
  const [chosen, setChosen] = useState(initial);
  const [worn, setWorn] = useState<string[]>([]);
  const [near, setNear] = useState(false);
  const [mode, setMode] = useState<StageMode>("poster");
  const [note, setNote] = useState<"" | "added" | "full">("");
  const stage = useRef<StageHandle>(null);

  const fit = fitFor(p, wrist), sel = inSize(p, chosen, wrist), beads = beadCount(p, fit.inside);
  const ok = fit.size !== null && isAvailable(p, sel);
  const finish = sel.finish;

  // The pieces it is made to sit beside, in the same size and metal where they exist.
  const beside = p.pairsWith.flatMap((slug) => {
    const q = getProduct(slug);
    if (!q || q.category !== "bracelets") return [];
    const f = fitFor(q, wrist), s = parseRef(makeRef(q, inSize(q, { finish }, wrist)))!;
    const no = f.size === null || f.loose ? `Not made in ${f.wanted.label}` : s.available ? "" : "Sold out";
    return [{ ...s, no, on: !no && worn.includes(slug) }];
  });
  const extra = worn.flatMap((slug) => beside.find((b) => b.on && b.product.slug === slug) ?? []); // the latest goes on last
  const refs = [makeRef(p, sel), ...extra.map((b) => b.ref)];
  const total = priceOf(p, sel) + extra.reduce((n, b) => n + b.price, 0);
  const label = !ok ? (fit.size === null ? `Not made in ${fit.wanted.label}` : "Sold out") : refs.length > 1 ? `Add ${refs.length} to bag, ${formatPrice(total)}` : "Add to bag";

  const strandKey = [finish, sel.initial, ...extra.map((b) => b.ref)].join();
  const strands = useMemo(
    () => [...extra.map((b) => strandOf(b.product, b.sel)).reverse(), strandOf(p, sel)],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the counts for every wrist are in each strand
    [strandKey],
  );

  const show = (next: Selection, w: number) => window.history.replaceState(null, "", productHref(p, inSize(p, next, w)));
  const measure = (w: number) => { setHere(w); setWrist(w); setNote(""); show(chosen, w); };
  const choose = (next: Selection) => { setChosen(next); setNote(""); show(next, wrist); };
  const add = () => { if (ok) addToCart(refs, { after: () => stage.current?.leave() ?? Promise.resolve() }); };

  useEffect(() => {
    if (!near) return;
    const back = (e: KeyboardEvent) => e.key === "Escape" && setNear(false);
    document.addEventListener("keydown", back);
    return () => document.removeEventListener("keydown", back);
  }, [near]);

  // Phone: a slim bar with the size, the price and the button while the main button is off screen.
  const buy = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((seen) => { const e = seen.at(-1)!; setBar(!e.isIntersecting && e.boundingClientRect.top < 0); });
    io.observe(buy.current!);
    return () => io.disconnect();
  }, []);

  const reading = `${wristText(wrist)} in wrist: ${fit.label}, about ${beads} ${p.strand.shape === "disc" ? "discs" : "beads"}`;
  const others = optionsOf(p).some((o) => o.id !== "size");

  return (
    <>
      <section aria-label={p.name} className="relative">
        <div className={cn("flex items-start justify-between gap-4 px-gutter pb-3 pt-4 transition-opacity duration-100 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:mx-auto lg:max-w-shop lg:justify-start lg:pt-6 xl:pt-[min(5vh,3rem)]", near && "lg:opacity-0")}>
          <div>
            <h1 data-testid="name" className="lg:text-[clamp(3.5rem,6.4vw,5.75rem)]">{p.name}</h1>
            <p data-testid="product-material" className="mt-1 text-soft xl:mt-4 xl:text-lg">{materialOf(p, sel)}</p>
          </div>
          <WishButton slug={p.slug} name={p.name} className="-mr-3 shrink-0 lg:pointer-events-auto lg:mt-2 xl:mt-3" />
        </div>
        <Stage
          picture={stagePicture(p, sel)} alt={`${p.name}, ${materialOf(p, sel)}, on a lacquered sizing mandrel at 6 inches`}
          strands={strands} wrist={wrist} near={near} onWrist={measure} onMode={setMode} handle={stage}
        >
          <div className="absolute bottom-2 right-3 flex flex-col items-stretch gap-1 font-sans lg:bottom-6 lg:right-gutter lg:flex-row-reverse lg:gap-2">
            <button type="button" aria-pressed={near} onClick={() => setNear(!near)} disabled={mode === "poster"} className={tool}>{near ? "Step back" : "Look closer"}</button>
            {mode !== "still" && <button type="button" onClick={() => stage.current?.stretch()} disabled={mode === "poster"} className={cn(tool, "motion-reduce:hidden")}>Stretch it</button>}
          </div>
        </Stage>
      </section>

      <section className="mx-auto max-w-shop px-gutter">
        <div className="grid gap-x-12 gap-y-1 pt-3 lg:grid-cols-[1.25fr_1.1fr_auto] lg:items-center lg:pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 lg:block">
            <p data-testid="reading" className="text-[1.0625rem] font-medium sm:text-read lg:text-lg xl:text-read">{reading}</p>
            <p data-testid="product-price" className="text-read font-medium lg:mt-0.5">{formatPrice(priceOf(p, sel))}</p>
            {fit.note && <p data-testid="fit-note" className="w-full text-soft">{fit.note}</p>}
          </div>
          <WristSlider value={wrist} onChange={measure} label={saved === null ? "Wrist" : "Your wrist"} size={fit.label} />
          <div ref={buy} className="pt-3 lg:pt-0">
            <Button size="lg" className="w-full lg:min-w-60" disabled={!ok} onClick={add}>{label}</Button>
          </div>
        </div>
        <div className="mt-4 grid gap-x-12 gap-y-8 border-line lg:mt-8 lg:grid-cols-12 lg:border-t lg:pt-8">
          <div className="lg:col-span-4">
            {others && <div className="mb-4 lg:mb-6"><OptionPicker product={p} sel={sel} onChange={choose} idPrefix="pdp" skip={["size"]} /></div>}
            <DrawnNote still={mode === "still"} />
          </div>
          <fieldset className="lg:col-span-4">
            <legend className="flex w-full items-baseline justify-between gap-3"><span>Size: <span className="text-soft">{fit.label}, {fit.inside} in inside</span></span><Link href="/size-guide" className="link text-sm">How to measure</Link></legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {SIZE_CHART.map((s) => {
                const made = offeredSizes(p).includes(s), out = made && !isAvailable(p, { ...sel, size: s.id });
                return (
                  <button key={s.id} type="button" aria-pressed={fit.size === s.id} disabled={!made} onClick={() => measure(wristOfSize(s.id))} className={chipClass(fit.size === s.id, out || !made)}>
                    {s.label}{!made && <span className="sr-only">, not made in this design</span>}{out && <span className="sr-only">, sold out</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-3"><OutsideRange /></div>
          </fieldset>
          {beside.length > 0 && (
            <fieldset className="lg:col-span-4">
              <legend>Wear it with</legend>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {beside.map((b) => (
                  <li key={b.product.slug}>
                    <button type="button" aria-pressed={b.on} disabled={!!b.no} onClick={() => setWorn((w) => (w.includes(b.product.slug) ? w.filter((x) => x !== b.product.slug) : [...w, b.product.slug]))} className="flex min-h-14 w-full items-center gap-3 text-left disabled:text-soft">
                      <ProductPicture product={b.product} sel={b.sel} decorative sizes="64px" className={cn("w-16 shrink-0", b.no && "opacity-50")} />
                      <span className="min-w-0 flex-1"><span className="block font-serif text-lg leading-tight">{b.product.name}</span><span className="block text-sm text-soft">{b.no || formatPrice(b.price)}</span></span>
                      {!b.no && <span className={cn("rounded border px-3 py-2 text-sm", b.on ? "border-ink bg-raised" : "border-edge")}>{b.on ? "Take off" : "Put on"}</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {ok && <Button variant="outline" className="mt-3 w-full" onClick={() => setNote(addToStack(makeRef(p, sel)) ? "added" : "full")}>Add to stack</Button>}
              <p aria-live="polite" className="mt-2 text-soft">
                {note === "added" && <>Added to your stack. <Link href="/stack" className="link text-ink">See it with the others</Link></>}
                {note === "full" && <>Your stack already holds {MAX_STACK} bracelets. <Link href="/stack" className="link text-ink">Edit it</Link></>}
              </p>
            </fieldset>
          )}
        </div>

        <div className="mt-12 lg:max-w-3xl"><ProductWords p={p} sel={sel} /></div>
      </section>

      <div className={cn("fixed inset-x-0 bottom-0 z-30 border-t border-line bg-raised px-gutter pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 lg:hidden", !bar && "hidden")} data-testid="buy-bar">
        <div className="flex items-center gap-4">
          <p className="min-w-0 flex-1 leading-tight"><span className="block font-medium">{formatPrice(total)}</span><span className="block truncate text-sm text-soft">{p.name}, {fit.label}</span></p>
          <Button disabled={!ok} onClick={add} aria-label={ok ? `Add ${p.name} to bag` : undefined}>{ok ? "Add to bag" : "Sold out"}</Button>
        </div>
      </div>
    </>
  );
}
