import type { Metadata } from "next";
import { Page, Prose } from "@/components/page";

export const metadata: Metadata = { title: "Materials and care" };

export default function CarePage() {
  return (
    <Page title="Materials and care" intro="What each piece is made of, and how to keep it looking the way it arrived." narrow>
      <Prose>
        <h2>Gold-filled</h2>
        <p>A layer of 14k gold bonded with heat and pressure to a base metal core. The layer is far thicker than ordinary plating, but it is not solid gold. Wipe it with a soft, dry cloth, and keep it away from chlorine and polishing dips.</p>
        <h2>Sterling silver</h2>
        <p>An alloy of 92.5 percent silver. It darkens in air, and regular wear slows that down. A silver polishing cloth brings the brightness back; use it on the metal, not on pearls or stones.</p>
        <h2>Pearl</h2>
        <p>Soft and organic. Put pearls on last, after perfume and cream, and wipe them after wearing. Keep them out of water and away from jewelry cleaners.</p>
        <h2>Natural stone and clay</h2>
        <p>No two beads match exactly. Lapis and clay are the most delicate: keep both dry. Store harder stones such as quartz and garnet apart from pearls, which they can scratch.</p>
        <h2>The stretch cord</h2>
        <p>Roll a bracelet on over your hand rather than pulling it wide. Take it off to swim, shower and sleep, and the cord will last longer.</p>
      </Prose>
    </Page>
  );
}
