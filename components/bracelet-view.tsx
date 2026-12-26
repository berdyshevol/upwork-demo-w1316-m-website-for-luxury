"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice, getProduct, isAvailable, makeRef, MAX_STACK, materialOf, parseRef, priceOf, productHref, type Product, type Selection } from "@/lib/catalog";
import { SIZE_CHART } from "@/lib/options";
import { stagePicture } from "@/lib/renders";
import { strandOf } from "@/lib/strand";
import { beadCount, fitFor, inSize, offeredSizes, startWrist, wristOfSize, wristText } from "@/lib/wrist";
import { Stage, type StageHandle, type StageMode } from "./mandrel/stage";
import { BeadSizeChoice, BuyBar, BuyingRow, LetterChoice, MetalChoice, NameLine, useBuyBar } from "./buying-row";
import { EnlargedStrip } from "./enlarged-strip";
import { MeasureWrist } from "./measure-sheet";
import { PartnerStrands, type Partner } from "./partner-strands";
import { ProductWords } from "./product-words";
import { WishButton } from "./wish-button";
import { WornWith } from "./worn-with";
import { WristSlider } from "./wrist-slider";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

const tool = "flex min-h-11 items-end px-3 pb-[5px] text-sm underline decoration-1 underline-offset-[5px] disabled:text-soft lg:items-center lg:pb-0 lg:text-base";

/** A bracelet on the mandrel. The wrist chooses the size; everything else follows from the catalogue. */
export function BraceletView({ product: p, initial, asked, askedLetter }: { product: Product; initial: Selection; /** The size named in the address, if any. */ asked?: string; /** The address names a letter, so it was chosen. */ askedLetter: boolean }) {
  const { addToCart, addToStack, setWrist, settleWrist, stack, wrist: saved } = useShop();
  const [wrist, setHere] = useState(() => startWrist(p, saved, asked));
  const [chosen, setChosen] = useState(initial);
  const [lettered, setLettered] = useState(askedLetter || !p.options.initial);
  const [worn, setWorn] = useState<string[]>([]);
  const [near, setNear] = useState(false);
  const [mode, setMode] = useState<StageMode>("poster");
  const [note, setNote] = useState<"" | "added" | "full">("");
  const stage = useRef<StageHandle>(null), buy = useRef<HTMLDivElement>(null), held = useRef<HTMLDivElement>(null), letter = useRef<HTMLSelectElement>(null);
  const { hidden, stuck } = useBuyBar(buy, held);

  const fit = fitFor(p, wrist), sel = inSize(p, chosen, wrist);
  const ok = fit.size !== null && isAvailable(p, sel);
  const finish = sel.finish;

  // The pieces it is made to sit beside, in the same size and metal where they exist.
  const beside: Partner[] = p.pairsWith.flatMap((slug) => {
    const q = getProduct(slug);
    if (!q || q.category !== "bracelets") return [];
    const f = fitFor(q, wrist), s = parseRef(makeRef(q, inSize(q, { finish }, wrist)))!;
    const no = f.size === null || f.loose ? `Not made in ${f.wanted.label}` : s.available ? "" : "Sold out";
    return [{ ...s, no, on: !no && worn.includes(slug) }];
  });
  const extra = worn.flatMap((slug) => beside.find((b) => b.on && b.product.slug === slug) ?? []); // the latest goes on last
  // One list and one total: the price, the button, the slim bar and the bag all read these two.
  const refs = [makeRef(p, sel), ...extra.map((b) => b.ref)], total = priceOf(p, sel) + extra.reduce((n, b) => n + b.price, 0), many = refs.length > 1;
  const stop = fit.size === null ? `Not made in ${fit.wanted.label}` : !ok ? "Sold out" : !lettered ? "Choose a letter" : "";
  const label = stop || (many ? `Add ${refs.length} to bag, ${formatPrice(total)}` : "Add to bag");

  const strandKey = [finish, sel.initial, ...extra.map((b) => b.ref)].join();
  const strands = useMemo(
    () => [...extra.map((b) => strandOf(b.product, b.sel)).reverse(), strandOf(p, sel)],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the counts for every wrist are in each strand
    [strandKey],
  );

  /** The variant goes into the address, to share and to survive a reload. A chosen letter is always named: an A is a choice too. */
  const show = (next: Selection, w: number, named = lettered) => {
    const url = new URL(productHref(p, inSize(p, next, w)), location.origin);
    if (p.options.initial && named) url.searchParams.set("initial", next.initial!);
    window.history.replaceState(null, "", url.pathname + url.search);
  };
  const measure = (w: number) => { setHere(w); setWrist(w); setNote(""); show(chosen, w); };
  const choose = (next: Selection, named?: boolean) => { setChosen(next); setNote(""); show(next, wrist, named); };
  const askLetter = () => { letter.current?.scrollIntoView({ block: "center" }); letter.current?.focus({ preventScroll: true }); };
  const add = () => {
    if (!ok) return;
    if (!lettered) askLetter();
    else addToCart(refs, { after: () => stage.current?.leave() ?? Promise.resolve() });
  };
  const keep = () => { if (!lettered) askLetter(); else setNote(addToStack(refs) ? "added" : "full"); };

  useEffect(() => {
    if (!near) return;
    const back = (e: KeyboardEvent) => e.key === "Escape" && setNear(false);
    document.addEventListener("keydown", back);
    return () => document.removeEventListener("keydown", back);
  }, [near]);

  const reading = `${wristText(wrist)} in wrist: ${fit.label}, about ${beadCount(p, fit.inside)} ${p.strand.shape === "disc" ? "discs" : "beads"}`;
  const sizes = SIZE_CHART.map((s) => {
    const made = offeredSizes(p).includes(s);
    return { id: s.id, label: s.label, made, on: fit.size === s.id, out: made && !isAvailable(p, { ...sel, size: s.id }) };
  });

  return (
    <div className="pdp">
      <section aria-label={p.name} className="relative">
        <div className={cn("px-gutter pb-3 pt-4 transition-opacity duration-100 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:mx-auto lg:max-w-shop lg:pt-6 xl:pt-[min(5vh,3rem)]", near && "lg:opacity-0")}>
          <NameLine className="lg:text-[clamp(3.5rem,6.4vw,5.75rem)]" heart={<WishButton slug={p.slug} name={p.name} className={cn(!near && "lg:pointer-events-auto")} />}>{p.name}</NameLine>
          <p data-testid="product-material" className="mt-1 text-soft xl:mt-4 xl:text-lg">{materialOf(p, sel)}</p>
        </div>
        {/* On a phone the front of the beads stays in view while the choices below pass under it. */}
        <div className="relative">
          <span aria-hidden className="pdp-mark" />
          <div ref={held} data-testid="held" data-stuck={stuck} className="pdp-stick">
            <Stage
              picture={stagePicture(p, sel)} alt={`${p.name}, ${materialOf(p, sel)}, on a lacquered sizing mandrel at 6 inches`}
              strands={strands} wrist={wrist} near={near} hold={stuck} onWrist={measure} onMode={setMode} handle={stage}
              className="h-[var(--stage)] sm:h-[var(--stage)] lg:h-[var(--stage)]"
            >
              <div className="absolute bottom-0 right-[calc(var(--edge)-0.75rem)] flex font-sans lg:bottom-3">
                {mode !== "still" && <button type="button" onClick={() => stage.current?.stretch()} disabled={mode === "poster"} className={cn(tool, "bg-page motion-reduce:hidden", !near && "pointer-events-none opacity-0 focus-visible:opacity-100")}>Stretch it</button>}
                <button type="button" aria-pressed={near} onClick={() => setNear(!near)} disabled={mode === "poster"} className={cn(tool, near ? "bg-page" : "max-lg:landscape:bg-page")}>{near ? "Step back" : "Look closer"}</button>
              </div>
            </Stage>
          </div>

          <div className="pdp-choices">
            <BuyingRow
              reading={reading} note={fit.note} price={total} pieces={refs.length} label={label} disabled={!ok} onBuy={add} buy={buy}
              control={<WristSlider value={wrist} onChange={measure} label={saved === null ? "Wrist" : "Your wrist"} size={fit.label} sizes={sizes} onSize={(id) => measure(wristOfSize(id))} aside={<MeasureWrist product={p} wrist={wrist} onUse={measure} />} />}
              letter={p.options.initial && <LetterChoice product={p} value={sel.initial!} chosen={lettered} select={letter} onChange={(initial) => { setLettered(true); choose({ ...chosen, initial }, true); }} />}
              metals={<MetalChoice product={p} sel={sel} onChange={(next) => choose({ ...chosen, finish: next.finish })} />}
              beads={p.line && <BeadSizeChoice product={p} sel={sel} onFollow={settleWrist} />}
            />
            {beside.length > 0 && (
              <PartnerStrands partners={beside} onToggle={(slug) => { setNote(""); setWorn((w) => (w.includes(slug) ? w.filter((x) => x !== slug) : [...w, slug])); }}>
                <div className="mt-1 flex flex-wrap items-center gap-x-6 lg:mt-3">
                  {ok && <button type="button" onClick={keep} className="link min-h-11">Add to stack</button>}
                  <p aria-live="polite" className="text-soft">
                    {note === "added" && <>Added to your stack. <Link href="/stack" className="link inline-flex min-h-11 items-center text-ink">See it with the others</Link></>}
                    {note === "full" && <>{stack.length >= MAX_STACK ? `Your stack already holds ${MAX_STACK} bracelets.` : `Nothing was added. A stack holds ${MAX_STACK}, and yours already has ${stack.length}.`} <Link href="/stack" className="link inline-flex min-h-11 items-center text-ink">Edit it</Link></>}
                  </p>
                  {mode === "still" && <p data-testid="drawn-note" className="text-sm text-soft lg:ml-auto">The picture shows this piece alone, on a 6 in wrist.</p>}
                </div>
              </PartnerStrands>
            )}
          </div>
        </div>
      </section>

      <EnlargedStrip product={p} sel={sel} />
      <ProductWords p={p} sel={sel} />
      <WornWith product={p} finish={finish} />

      <BuyBar
        show={hidden} price={total} about={`${many ? `${refs.length} pieces` : p.name}, ${fit.label}`} disabled={!ok} onBuy={add}
        label={stop || (many ? `Add ${refs.length} to bag` : "Add to bag")} name={stop || many ? undefined : `Add ${p.name} to bag`}
      />
    </div>
  );
}
