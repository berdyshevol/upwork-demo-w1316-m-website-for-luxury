"use client";
import { POLICY } from "@/lib/site";
import type { Gift } from "@/lib/shop-state";
import { cn } from "@/lib/utils";
import { GrowingField } from "./growing-field";
import { useShop } from "./shop-provider";

/** A card: white, and in the shape of a card until the words need more. */
const paper = "grid w-full grid-cols-1 bg-raised before:col-start-1 before:row-start-1 before:content-['']";
const inBag = "max-w-[26rem] rounded border border-edge before:aspect-[3/2]";
const written = "focus-within:outline focus-within:outline-2 focus-within:outline-offset-[3px] focus-within:outline-lacquer";
const words = (note: string, large = false) => cn("whitespace-pre-wrap font-serif leading-[1.4] [overflow-wrap:anywhere]", large ? "text-[1.375rem] lg:text-[1.625rem]" : note.length > 120 ? "text-lg" : "text-[1.375rem]");
const left = (note: string) => POLICY.noteMax - note.length;

/** How many characters are left, said only when it begins to matter. */
export const NoteLeft = ({ id, note }: { /** The same as its field's. */ id: string; note: string }) =>
  left(note) < 40 ? <p id={`${id}-left`} className="mt-2 text-sm text-soft">{left(note)} {left(note) === 1 ? "character" : "characters"} left</p> : null;

/** The message on the card. A tap anywhere on the card starts writing. */
export function NoteField({ id, note, onNote, large, pad = "p-6", className, placeholder }: { id: string; note: string; onNote: (note: string) => void; /** The open card of the gift page. */ large?: boolean; pad?: string; className?: string; placeholder?: string }) {
  return (
    <div className={cn(paper, written, className)}>
      <GrowingField
        id={`${id}-note`} value={note} onChange={onNote} maxLength={POLICY.noteMax} placeholder={placeholder} aria-describedby={left(note) < 40 ? `${id}-left` : undefined}
        text={cn(words(note, large), pad, large ? "max-h-[60rem]" : "max-h-[28rem]")} className="col-start-1 row-start-1"
      />
    </div>
  );
}

export function GiftCard() {
  const { gift, setGift } = useShop();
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
          <NoteField id="gift" note={gift.note} onNote={(note) => setGift({ ...gift, note })} className={inBag} />
          <NoteLeft id="gift" note={gift.note} />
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
      <div className={cn(paper, inBag, "mt-3")}><p data-testid="card-note" className={cn(words(gift.note), "col-start-1 row-start-1 p-6")}>{gift.note}</p></div>
    </div>
  );
}
