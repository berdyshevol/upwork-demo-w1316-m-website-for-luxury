"use client";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { formatPrice, isAvailable, makeRef, materialOf, optionsOf, priceOf, type Product, type ProductOption, type Selection } from "@/lib/catalog";
import { fitFor, inSize, wristOfSize } from "@/lib/wrist";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { chipClass, fieldClass } from "./option-picker";
import { ProductPicture } from "./picture";
import { useShop } from "./shop-provider";
import { cn } from "@/lib/utils";

/** Buys from a card. It asks only for what is not settled yet, and never guesses: the metal is on the
 *  card, the size comes from the wrist. With nothing left to ask, one press adds the piece. */
export function QuickAdd({ p, sel, wrist, gift, onAdded, className, children = "Add" }: {
  p: Product; sel: Selection; /** The wrist this card is priced for. */ wrist: number | null; gift?: boolean;
  /** Adds without opening the bag; the button then shows what is in it. */ onAdded?: (ref: string) => void; className?: string; children?: string;
}) {
  const { cart, addToCart, setWrist, setCartOpen } = useShop();
  const [open, setOpen] = useState(false), [answers, setAnswers] = useState<Selection>({});
  const button = useRef<HTMLButtonElement>(null);
  const known = inSize(p, sel, wrist), quiet = !!onAdded;
  const questions = optionsOf(p).filter((o) => o.id !== "finish" && !(o.id === "size" && wrist !== null));
  const direct = !questions.length, ref = makeRef(p, known), held = quiet && direct && cart.some((l) => l.ref === ref);
  const size = wrist !== null && p.options.size ? fitFor(p, wrist).label : "";

  const full = { ...known, ...answers }, missing = questions.find((q) => !answers[q.id]);
  const add = (ref: string) => { if (addToCart([ref], { quiet })) onAdded?.(ref); };
  const confirm = () => {
    setOpen(false);
    add(makeRef(p, full));
    if (answers.size && !gift) setWrist(wristOfSize(answers.size)); // asked once, then remembered
  };
  return (
    <>
      <button
        ref={button} type="button" data-add={p.slug} className={cn("needs-js", className)} aria-haspopup={direct ? undefined : "dialog"}
        aria-label={held ? `In bag: ${p.name}${size && `, ${size}`}. Open your bag` : `Quick add ${p.name}${size && ` in ${size}`}`}
        onClick={() => { if (held) setCartOpen(true); else if (direct) add(ref); else { setAnswers({}); setOpen(true); } }}
      >
        {held ? "In bag" : children}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent sheet className="max-w-md sm:p-8" data-testid="quick-add" onCloseAutoFocus={(e) => { e.preventDefault(); button.current?.focus(); }}>
          <div className="flex items-center gap-4 pr-12">
            <ProductPicture product={p} sel={sel} decorative sizes="112px" className="w-28 shrink-0" />
            <div>
              <DialogTitle className="font-serif text-[1.75rem] leading-tight">{p.name}</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-soft">{materialOf(p, sel)}</DialogDescription>
            </div>
          </div>
          <div className="mt-4 space-y-5">
            {questions.map((q) => <Question key={q.id} p={p} q={q} sel={full} value={answers[q.id]} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} />)}
          </div>
          {questions.some((q) => q.id === "size") && (
            <p className="mt-3 text-sm text-soft">{!gift && "We will use this size for your next pieces. "}<Link href="/size-guide" className="link whitespace-nowrap">How to measure</Link></p>
          )}
          <Button size="lg" className="mt-5 w-full" disabled={!!missing || !isAvailable(p, full)} onClick={confirm}>
            {missing ? `Choose a ${missing.label.toLowerCase()}` : `Add to bag, ${formatPrice(priceOf(p, full))}`}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** One open question. Nothing is chosen until the visitor chooses it. */
export function Question({ p, q, sel, value, onChange }: { p: Product; q: ProductOption; sel: Selection; value?: string; onChange: (value: string) => void }) {
  const id = useId(), gone = (v: string) => !isAvailable(p, { ...sel, [q.id]: v });
  if (q.values.length > 9)
    return (
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="text-read font-medium">Which {q.label.toLowerCase()}?</label>
        <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={cn(fieldClass, "min-w-32")}>
          <option value="" disabled>Choose</option>
          {q.values.map((v) => <option key={v.id} value={v.id} disabled={gone(v.id)}>{v.label}</option>)}
        </select>
      </div>
    );
  const rows = q.values.some((v) => v.hint);
  const focus = "relative focus-inside";
  return (
    <fieldset>
      <legend className="text-read font-medium">Which {q.label.toLowerCase()}?</legend>
      <div className={cn("mt-3", rows ? "space-y-2" : "flex flex-wrap gap-2")}>
        {q.values.map((v) => {
          const out = gone(v.id), on = value === v.id;
          return (
            <label key={v.id} className={cn(rows ? "flex min-h-[3.25rem] items-center gap-3 rounded border px-4 transition-colors duration-fast" : chipClass(on, out), focus, rows && (on ? "border-ink bg-page" : "border-edge hover:border-ink"), out ? "cursor-not-allowed text-soft" : "cursor-pointer")}>
              <input type="radio" name={id} value={v.id} checked={on} disabled={out} onChange={() => onChange(v.id)} className="sr-only" />
              <span className={cn(rows && "font-medium")}>{v.label}</span>
              {rows && <span className="flex-1 text-sm text-soft">{v.hint}</span>}
              {rows && <span>{out ? "Sold out" : formatPrice(priceOf(p, { ...sel, [q.id]: v.id }))}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
