"use client";
import { useState } from "react";
import { completeSelection, describeSelection, formatPrice, isAvailable, makeRef, optionsOf, priceOf } from "@/lib/catalog";
import type { CartItem } from "@/lib/shop-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LaidPiece } from "./laid-piece";
import { Question } from "./quick-add";

/** Another size, metal, letter, length or ring size for a piece that is already in the bag. The saved wrist stays as it is. */
export function ChangePiece({ item, onUpdate, onClose, onClosed }: { /** Null while closed. */ item: CartItem | null; onUpdate: (nextRef: string) => void; onClose: () => void; /** The sheet is gone and the focus is free. */ onClosed: () => void }) {
  return (
    <Dialog open={!!item} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent sheet className="max-w-md sm:p-8" data-testid="change-piece" onCloseAutoFocus={(e) => { e.preventDefault(); onClosed(); }}>
        {item && <Choices key={item.ref} item={item} onUpdate={onUpdate} />}
      </DialogContent>
    </Dialog>
  );
}

function Choices({ item: { product: p, sel: first, qty }, onUpdate }: { item: CartItem; onUpdate: (nextRef: string) => void }) {
  const [sel, setSel] = useState(completeSelection(p, first));
  return (
    <>
      <DialogTitle className="pr-14 font-serif text-[1.75rem] leading-tight">{p.name}</DialogTitle>
      <DialogDescription className="text-sm text-soft">Now {describeSelection(p, first)}</DialogDescription>
      <div className="mt-2"><LaidPiece product={p} sel={sel} place="drawer" eager /></div>
      <div className="mt-2 space-y-5">
        {optionsOf(p).map((q) => <Question key={q.id} p={p} q={q} sel={sel} value={sel[q.id]} onChange={(v) => setSel({ ...sel, [q.id]: v })} />)}
      </div>
      <Button size="lg" className="mt-6 w-full" disabled={!isAvailable(p, sel)} onClick={() => onUpdate(makeRef(p, sel))}>{`Update, ${formatPrice(priceOf(p, sel))}${qty > 1 ? " each" : ""}`}</Button>
    </>
  );
}
