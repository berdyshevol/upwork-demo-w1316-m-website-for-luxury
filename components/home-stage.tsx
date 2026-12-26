"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { completeSelection, formatPrice, getProduct, priceOf } from "@/lib/catalog";
import { HOME_STRANDS } from "@/lib/renders";
import { COOKIES } from "@/lib/shop-state";
import { strandOf } from "@/lib/strand";
import { beadCount, fitFor, inSize, sizeOfWrist, WRIST, wristText } from "@/lib/wrist";
import { Stage, type StageMode } from "./mandrel/stage";
import { buttonClass } from "./ui/button";
import { DrawnNote, WristSlider } from "./wrist-slider";
import { useShop } from "./shop-provider";

const PIECES = HOME_STRANDS.map((slug) => getProduct(slug)!);

/** The first screen: three strands on the mandrel, and the wrist they are strung to. */
export function HomeStage({ seen }: { seen: boolean }) {
  const { wrist: saved, setWrist } = useShop();
  const [wrist, setHere] = useState(saved ?? WRIST.start);
  const [mode, setMode] = useState<StageMode>("poster");
  const strands = useMemo(() => PIECES.map((p) => strandOf(p, completeSelection(p))), []);
  const size = sizeOfWrist(wrist), beads = PIECES.reduce((n, p) => n + beadCount(p, fitFor(p, wrist).inside), 0);
  const measure = (w: number) => { setHere(w); setWrist(w); };
  // Remembered for this visit only, so the opening move plays once.
  useEffect(() => { document.cookie = `${COOKIES.opened}=1; Path=/; SameSite=Lax`; }, []);

  return (
    <section aria-label="Strung to your wrist">
      <div className="relative">
        <div className="px-gutter pb-2 pt-5 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:mx-auto lg:max-w-shop lg:pt-[min(5vh,3rem)]">
          <h1 className="lg:text-[clamp(3.5rem,5vw,5.25rem)]">Strung to <br className="hidden lg:block" />your wrist.</h1>
          <p className="mt-4 hidden max-w-[30ch] text-lg text-soft lg:block">Fine bead bracelets in gold-filled, silver, pearl and stone.</p>
        </div>
        <Stage
          picture={{ id: seen ? "home-6" : "home-5" }} calmPicture={{ id: "home-6" }} start={seen ? WRIST.start : WRIST.min} opening={!seen}
          alt="Three bracelets, fine gold, pearl and bold gold, on a lacquered sizing mandrel with an inlaid inch scale"
          strands={strands} wrist={wrist} onWrist={measure} onMode={setMode}
        />
      </div>
      <div className="mx-auto max-w-shop px-gutter">
        <div className="grid gap-x-12 gap-y-1 pt-3 lg:grid-cols-[1.25fr_1.1fr_auto] lg:items-center lg:pt-6">
          <div>
            <p data-testid="reading" className="text-[1.0625rem] font-medium sm:text-read lg:text-lg xl:text-read">{wristText(wrist)} in wrist: {size.label}, about {beads} beads</p>
            <p className="text-soft">
              {PIECES.map((p, i) => <span key={p.slug}>{i > 0 && ", "}<Link href={`/product/${p.slug}`} className="link">{p.name}</Link> {formatPrice(priceOf(p, inSize(p, {}, wrist)))}</span>)}
            </p>
          </div>
          <WristSlider value={wrist} onChange={measure} label={saved === null ? "Wrist" : "Your wrist"} />
          <div className="flex items-center gap-1 pt-3 lg:pt-0">
            <Link href={`/shop/bracelets?size=${size.id}`} onClick={() => setWrist(wrist)} className={buttonClass("primary", "lg", "flex-1 px-6")}>Shop in your size</Link>
            <Link href="/stack" className="link inline-flex min-h-14 items-center justify-center whitespace-nowrap px-4">Build a stack</Link>
          </div>
        </div>
        <DrawnNote still={mode === "still"} className="mt-3 text-sm text-soft lg:mt-4" />
      </div>
    </section>
  );
}
