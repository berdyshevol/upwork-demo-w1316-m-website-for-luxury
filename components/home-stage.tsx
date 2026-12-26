"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { completeSelection, formatPrice, getProduct, priceOf } from "@/lib/catalog";
import { HOME_STRANDS } from "@/lib/renders";
import { COOKIES } from "@/lib/shop-state";
import { SHIPPING_LINE } from "@/lib/site";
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
    <section aria-label="Strung to your wrist" className="home-first">
      <div className="relative">
        <div className="home-title px-gutter pb-1 pt-3 sm:pb-4 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:mx-auto lg:max-w-shop lg:pt-[min(5vh,3rem)]">
          <h1 className="lg:text-[clamp(3rem,5vw,5.25rem)]">Strung to <br className="hidden lg:block" />your wrist.</h1>
        </div>
        <Stage
          picture={{ id: seen ? "home-6" : "home-5" }} calmPicture={{ id: "home-6" }} start={seen ? WRIST.start : WRIST.min} opening={!seen}
          alt="Three bracelets, fine gold, pearl and bold gold, on a lacquered sizing mandrel with an inlaid inch scale"
          strands={strands} wrist={wrist} onWrist={measure} onMode={setMode}
          className="max-sm:h-[clamp(300px,calc(100svh-360px),380px)]"
        />
      </div>
      <div className="mx-auto max-w-shop px-gutter">
        <div className="home-controls grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-1 pt-2 lg:grid-cols-[1.25fr_1.1fr_auto] lg:items-center lg:pt-6">
          <div>
            <p data-testid="reading" className="text-[1.0625rem] font-medium sm:text-read lg:text-lg xl:text-read">{wristText(wrist)} in wrist: {size.label}, about {beads} beads</p>
            <p className="text-soft">
              {PIECES.map((p, i) => <span key={p.slug}>{i > 0 && ", "}<Link href={`/product/${p.slug}`} className="link">{p.name}</Link> {formatPrice(priceOf(p, inSize(p, {}, wrist)))}</span>)}
            </p>
          </div>
          <WristSlider value={wrist} onChange={measure} label={saved === null ? "Wrist" : "Your wrist"} quiet />
          <div className="flex items-center gap-1 pt-3 lg:pt-0">
            <Link href={`/shop/bracelets?size=${size.id}`} onClick={() => setWrist(wrist)} className={buttonClass("primary", "lg", "flex-1 px-6 max-[343px]:px-4 max-sm:landscape:px-4")}>Shop in your size</Link>
            <Link href="/stack" className="link inline-flex min-h-14 items-center justify-center whitespace-nowrap px-4 max-[343px]:pr-0 max-sm:landscape:pr-0">Build a stack</Link>
          </div>
        </div>
        <div className="home-notes mt-3 flex flex-col gap-x-8 gap-y-2 text-pretty text-sm text-soft lg:mt-6 lg:flex-row lg:items-baseline">
          <p className="max-lg:order-2">Fine bead bracelets in gold-filled, silver, pearl and stone.</p>
          <DrawnNote still={mode === "still"} />
          <p className="max-lg:order-3 lg:ml-auto">{SHIPPING_LINE}</p>
        </div>
      </div>
    </section>
  );
}
