"use client";
import { POLICY } from "@/lib/site";
import type { Gift } from "@/lib/shop-state";
import { cn } from "@/lib/utils";
import { useShop } from "./shop-provider";

/** The one white thing in the bag. An empty 3:2 box under the words keeps the shape of a card, and the
 *  card grows only when the words need it. */
const paper = "grid w-full grid-cols-1 max-w-[26rem] rounded border border-edge bg-raised before:col-start-1 before:row-start-1 before:aspect-[3/2] before:content-['']";
const words = (note: string) => cn("col-start-1 row-start-1 whitespace-pre-wrap font-serif leading-[1.4] [overflow-wrap:anywhere]", note.length > 120 ? "text-lg" : "text-[1.375rem]");

export function GiftCard() {
  const { gift, setGift } = useShop();
  const left = POLICY.noteMax - gift.note.length;
  return (
    <section id="gift" aria-label="Gift" className="scroll-mt-24">
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" aria-describedby="gift-about" checked={gift.wrap} onChange={(e) => setGift({ ...gift, wrap: e.target.checked })} className="h-5 w-5" />
        This is a gift
      </label>
      <p id="gift-about" className="text-sm text-soft">Wrapped, with no prices on the slip.</p>
      {gift.wrap && (
        <div className="mt-4">
          <label htmlFor="gift-note" className="block pb-2">Message on the card (optional)</label>
          <div className={cn(paper, "focus-within:outline focus-within:outline-2 focus-within:outline-offset-[3px] focus-within:outline-lacquer")}>
            {/* An invisible copy of the words gives the card its height, in every browser. */}
            <div aria-hidden className={cn(words(gift.note), "invisible max-h-[28rem] overflow-hidden p-6")}>{`${gift.note} `}</div>
            <textarea
              id="gift-note" value={gift.note} maxLength={POLICY.noteMax} aria-describedby={left < 40 ? "gift-left" : undefined}
              onChange={(e) => setGift({ ...gift, note: e.target.value })}
              className={cn(words(gift.note), "block h-full min-h-0 w-full resize-none bg-transparent p-6 outline-none")}
            />
          </div>
          {left < 40 && <p id="gift-left" className="mt-2 text-sm text-soft">{left} {left === 1 ? "character" : "characters"} left</p>}
        </div>
      )}
    </section>
  );
}

/** The card as it was written, for checkout and the order. */
export function WrittenCard({ gift, testId }: { gift: Gift; testId?: string }) {
  if (!gift.note.trim()) return <p data-testid={testId} className="text-soft">Gift wrapped, with no message.</p>;
  return (
    <div data-testid={testId}>
      <p className="text-soft">Gift wrapped, with this card:</p>
      <div className={cn(paper, "mt-3")}><p data-testid="card-note" className={cn(words(gift.note), "p-6")}>{gift.note}</p></div>
    </div>
  );
}
