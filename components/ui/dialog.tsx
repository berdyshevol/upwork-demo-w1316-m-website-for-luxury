"use client";
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;

export function DialogContent({ className, children, sheet, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { /** Rises from the bottom edge on phones, where the thumb is. */ sheet?: boolean }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/40 appear" />
      <DialogPrimitive.Content
        className={cn(
          "appear fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[92vw] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain bg-raised p-6 sm:p-10",
          sheet && "sheet max-sm:inset-x-0 max-sm:bottom-0 max-sm:left-0 max-sm:top-auto max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:px-gutter max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-2 top-2 min-h-11 px-3 text-sm text-soft hover:text-ink">
          Close
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
