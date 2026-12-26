import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Our own type sizes, so that "text-name text-soft" is a size and a colour, not two colours.
const twMerge = extendTailwindMerge({ extend: { classGroups: { "font-size": [{ text: ["title", "name-lg", "name", "section", "read"] }] } } });
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
