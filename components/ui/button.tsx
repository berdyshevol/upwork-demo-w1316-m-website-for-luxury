import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline";
type Size = "md" | "lg";

const base = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded text-base transition-colors duration-fast active:duration-0 disabled:cursor-not-allowed";
const variants: Record<Variant, string> = {
  primary: "bg-lacquer text-raised hover:bg-lacquer-up active:bg-lacquer-press disabled:bg-line disabled:text-soft",
  outline: "border border-edge text-ink hover:border-ink active:border-ink active:bg-line disabled:border-line disabled:text-soft",
};
const sizes: Record<Size, string> = { md: "min-h-11 px-5", lg: "min-h-14 px-8" };

/** The same look for a link that acts as a button. */
export const buttonClass = (variant: Variant = "primary", size: Size = "lg", className?: string) => cn(base, variants[variant], sizes[size], className);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant = "primary", size = "md", ...props }, ref) => (
  <button ref={ref} className={buttonClass(variant, size, className)} {...props} />
));
Button.displayName = "Button";
