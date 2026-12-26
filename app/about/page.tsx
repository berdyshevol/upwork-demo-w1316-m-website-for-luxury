import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/site";
import { Page, Prose } from "@/components/page";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <Page title="One strand, then another" narrow>
      <Prose>
        <p>{BRAND} begins with the bracelet, because a bracelet is the piece you see yourself wearing. One fine strand is quiet. Three start a conversation. Five are yours alone.</p>
        <p>So everything here is made to be combined: bead sizes from 2 to 6mm that sit well side by side, metals that repeat from piece to piece, and a small set of stones and pearls to give a stack its colour. The necklaces, earrings and rings follow the same strands.</p>
        <p><Link href="/stack">Build a stack</Link>, or start from <Link href="/stacks">one that is ready</Link>.</p>
        <h2>About this demo</h2>
        <p>{BRAND} is a placeholder name, and this page is where the owner&apos;s real story and photographs will go. Products, prices and policies are samples. The pictures are not photographs: the site draws every bracelet itself, to scale, from the size and pattern of its beads.</p>
        <h2>Owned, not rented</h2>
        <p>The shop does not run on a subscription shop platform. The site and its code belong to the owner, and every product lives in one plain file that ships with the site: names, prices, metals, sizes, stock. A new kind of jewelry is a new entry, not a new website.</p>
        <p>What any online shop still pays for: its domain name, its hosting, and the payment provider&apos;s fee on each sale.</p>
      </Prose>
    </Page>
  );
}
