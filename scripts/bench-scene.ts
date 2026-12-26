import { BENCH_STRANDS, type BenchView } from "../lib/renders";

// The bench picture of the about page: four strands, from finished to just begun. Millimetres.

/** One strand. It is strung from the left edge up to `end`; the rest of its cord is bare. */
export interface BenchRow {
  slug: (typeof BENCH_STRANDS)[number];
  /** Its place across the bench; less is further away. */
  z: number;
  end: number;
  /** Which bead of the pattern stands at the end. */
  from: number;
  /** How far the bare cord drops towards the front. */
  sag: number;
  /** Bare cord to the right of the last bead; none on a finished strand. */
  tail: number;
  /** Loose beads on the bare cord, by their distance from the end. */
  loose: number[];
  /** Another set of natural stones or pearls, where the usual one shows a mark that looks like a sign. */
  seed: number;
}
export interface Bench {
  /** Half of the strung length: past both edges of the picture. */
  half: number;
  /** The camera looks down at this angle, in radians. */
  pitch: number;
  rows: BenchRow[];
}

const [first, second, third, fourth] = BENCH_STRANDS;
/** A phone gets its own view, closer up, not a cut from the wide one. */
export const BENCHES: Record<BenchView, Bench> = {
  desk: {
    half: 70, pitch: 0.8,
    rows: [
      { slug: first, z: -15, end: 90, from: 0, sag: 0, tail: 0, loose: [], seed: 0 },
      { slug: second, z: -6.5, end: 24, from: 3, sag: 1.6, tail: 60, loose: [6, 14.5], seed: 31 },
      { slug: third, z: 2.6, end: 2, from: 2, sag: 2.4, tail: 80, loose: [5, 11, 21], seed: 5 },
      { slug: fourth, z: 12.5, end: -22, from: 0, sag: 2.6, tail: 110, loose: [7.5], seed: 93 },
    ],
  },
  phone: {
    half: 35, pitch: 0.8,
    rows: [
      { slug: first, z: -15, end: 50, from: 0, sag: 0, tail: 0, loose: [], seed: 0 },
      { slug: second, z: -6.5, end: 9, from: 3, sag: 1.4, tail: 40, loose: [6.5], seed: 31 },
      { slug: third, z: 2.6, end: -1, from: 2, sag: 2, tail: 50, loose: [5.5, 13], seed: 5 },
      { slug: fourth, z: 12.5, end: -10, from: 0, sag: 2.4, tail: 60, loose: [8], seed: 93 },
    ],
  },
};
