import type { Metadata } from "next";
import { GiftsView } from "@/components/gifts-view";

export const metadata: Metadata = { title: "Gifts", description: "Write the card, say who it is for, and choose from four pieces." };

export default function GiftsPage() {
  return <GiftsView />;
}
