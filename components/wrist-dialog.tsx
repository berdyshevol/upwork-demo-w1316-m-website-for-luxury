"use client";
import { useState } from "react";
import { sizeOfWrist, WRIST, wristText } from "@/lib/wrist";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./ui/dialog";
import { OutsideRange, WristSlider } from "./wrist-slider";
import { useShop } from "./shop-provider";

/** Sets the wrist without leaving the page. */
export function WristDialog({ children, label, className, onSaved }: { children: React.ReactNode; label?: string; className?: string; onSaved: () => void }) {
  const { wrist, setWrist } = useShop();
  const [open, setOpen] = useState(false), [trying, setTrying] = useState<number>(WRIST.start);
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setTrying(wrist ?? WRIST.start); }}>
      <DialogTrigger className={className} aria-label={label}>{children}</DialogTrigger>
      <DialogContent sheet className="max-w-md">
        <DialogTitle className="pr-12 font-serif text-3xl">Your wrist</DialogTitle>
        <DialogDescription className="mt-1 text-soft">Every bracelet is then shown, priced and added in your size.</DialogDescription>
        <p data-testid="dialog-size" className="mt-6 text-read font-medium">{wristText(trying)} in wrist: {sizeOfWrist(trying).label}</p>
        <div className="mt-3"><WristSlider value={trying} onChange={setTrying} label="Wrist" plain /></div>
        <div className="mt-3"><OutsideRange /></div>
        <Button size="lg" className="mt-5 w-full" onClick={() => { setWrist(trying); setOpen(false); onSaved(); }}>Save my wrist</Button>
      </DialogContent>
    </Dialog>
  );
}
