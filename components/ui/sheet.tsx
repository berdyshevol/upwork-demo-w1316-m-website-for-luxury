"use client";
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogPrimitive.Title;

export function SheetContent({ className, children, side = "right", ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { side?: "left" | "right" | "bottom" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/40 appear" />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn("fixed z-50 flex flex-col bg-raised p-6 sm:p-8", side === "bottom" ? "drawer-bottom inset-x-0 bottom-0 max-h-[85dvh]" : "inset-y-0 w-[92vw] max-w-md", side === "right" && "drawer-right right-0", side === "left" && "drawer-left left-0", className)}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-3 top-4 min-h-11 px-3 text-sm text-soft hover:text-ink">
          Close
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
