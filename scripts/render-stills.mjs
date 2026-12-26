// Draws every product picture and stage poster with the shop's own renderer and writes them to
// public/renders. Run it on a machine with a graphics chip and commit the result:
//
//   node scripts/render-stills.mjs            all pictures
//   node scripts/render-stills.mjs marisol    only those whose name contains "marisol"
//   node scripts/render-stills.mjs -piece     only one view of them
//   node scripts/render-stills.mjs stage/     only one kind: card/, bead/, bench/, macro/, set/, stage/ or line/
//
// The deployment never runs this. `pnpm test` fails if a picture is missing.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { chromium } from "@playwright/test";
import { ROOT, serve } from "./serve-ts.mjs";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp"); // Next brings it along
const OUT = path.join(ROOT, "public/renders"), only = process.argv[2] ?? "", FONT = "Baskervville";

const page = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${FONT}&display=block"><body style="font-family:${FONT}">0123½`;
const server = await serve(page);
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const tab = await browser.newPage();
tab.on("pageerror", (e) => { console.error(e); process.exitCode = 1; });
await tab.goto(`http://127.0.0.1:${server.port}/`);
await tab.evaluate((f) => document.fonts.load(`40px ${f}`), FONT);

/** Every picture the shop can ask for. */
const jobs = await tab.evaluate(async () => {
  const { PRODUCTS, optionsOf, makeRef } = await import("/lib/catalog.ts");
  const { BUNDLES } = await import("/lib/bundles.ts");
  const { macroId, macroWidths, pictureId, HOME_STRANDS, LOOSE_STRANDS, MENU_LINES } = await import("/lib/renders.ts");
  const out = [];
  for (const p of PRODUCTS) {
    const values = (id) => optionsOf(p).find((o) => o.id === id)?.values.map((v) => v.id) ?? [undefined];
    for (const finish of values("finish")) for (const initial of values("initial")) {
      const ref = makeRef(p, { finish, initial }), id = pictureId(p, { finish, initial });
      out.push({ kind: "card", id, refs: [ref], lead: !initial });
      if (p.category === "bracelets") out.push({ kind: "stage", id, refs: [ref], wrist: 48, small: !!initial });
      // The enlarged strip, once for all designs strung alike.
      const close = macroId(p, { finish, initial });
      if (!out.some((j) => j.kind === "macro" && j.id === close)) for (const view of ["desk", "phone"]) out.push({ kind: "macro", id: close, refs: [ref], view, widths: macroWidths(p, view) });
      // A short piece of every bracelet without a letter: for "Wear it with", and laid out in the bag.
      if (!initial && p.category === "bracelets") out.push({ kind: "line", id, refs: [ref], view: "piece" });
    }
  }
  for (const b of BUNDLES) out.push({ kind: "set", id: b.slug, refs: b.pieces, big: b.kind === "stack" });
  out.push({ kind: "stage", id: "home-5", refs: HOME_STRANDS, wrist: 40 }, { kind: "stage", id: "home-6", refs: HOME_STRANDS, wrist: 48 }, { kind: "stage", id: "bare", refs: [], wrist: 48 });
  // Loose strands for the home page, and short pieces of four of them for the menu.
  const loose = LOOSE_STRANDS.map((slug) => PRODUCTS.find((p) => p.slug === slug));
  for (const p of loose) for (const view of ["desk", "phone"]) out.push({ kind: "line", id: pictureId(p), refs: [makeRef(p)], view });
  for (const id of Object.values(MENU_LINES)) {
    const p = PRODUCTS.find((x) => id.startsWith(x.slug)), finish = id.slice(p.slug.length + 1);
    out.push({ kind: "line", id, refs: [makeRef(p, { finish })], view: "crop" });
  }
  // One bead of each material, for the tray above the collection.
  const { BEADS } = await import("/lib/beads.ts"), { BENCH, LARGE_BEADS } = await import("/lib/renders.ts");
  for (const id of Object.keys(BEADS)) out.push({ kind: "bead", id, large: LARGE_BEADS.includes(id) });
  // The bench of the about page.
  for (const view of ["desk", "phone"]) out.push({ kind: "bench", id: view, ...BENCH[view] });
  return out;
});

const LINES = await tab.evaluate(async () => { const { LINES, PIECE } = await import("/lib/renders.ts"); return { ...LINES, piece: PIECE }; });
const draw = (job, view, px) => tab.evaluate(async ([job, view, px, font]) => {
  const S = await import("/scripts/still-scene.ts");
  if (job.kind === "stage") {
    const { strandOf } = await import("/lib/strand.ts"), { parseRef } = await import("/lib/catalog.ts");
    return S.poster(job.refs.map((r, i) => { const { product, sel } = parseRef(r); return strandOf(product, sel, `${i}`); }), view, px, job.wrist, font);
  }
  if (job.kind === "bead") {
    const disc = job.id === "clay", r = 2.4;
    return S.card({ kind: "bead", metal: "yellow", strands: [{ key: "", r, pitch: disc ? 1 : r * 2, disc, beads: [job.id], counts: [], n: 1 }] }, px, font);
  }
  if (job.kind === "bench") {
    const { BENCHES } = await import("/scripts/bench-scene.ts"), { pieceOf } = await import("/lib/renders.ts"), bench = BENCHES[job.id];
    return S.card({ kind: "line", metal: "yellow", strands: bench.rows.map((r) => pieceOf([r.slug]).strands[0]), bench }, px, font, { h: job.h, mm: job.mm, macro: true });
  }
  if (job.kind === "macro") {
    const { MACRO, macroMm, macroPiece } = await import("/lib/renders.ts"), { parseRef } = await import("/lib/catalog.ts");
    const { w, h } = MACRO[view], mm = macroMm(parseRef(job.refs[0]).product, view);
    return S.card(macroPiece(job.refs[0], mm), px, font, { h: Math.round((px * h) / w), mm, macro: true });
  }
  const { pieceOf } = await import("/lib/renders.ts");
  if (job.kind === "line") {
    const { LINES, PIECE, middled, pieceBeads } = await import("/lib/renders.ts"), ends = view === "piece", { h, w, mm } = ends ? PIECE : LINES[view], piece = pieceOf(job.refs);
    piece.kind = "line";
    piece.strands[0].n = ends ? pieceBeads(piece.strands[0].pitch) : Math.ceil((mm * 1.35) / piece.strands[0].pitch);
    if (ends) piece.strands[0].beads = middled(piece.strands[0].beads, piece.strands[0].n);
    return S.card(piece, px, font, { h: Math.round((px * h) / w), mm, ends });
  }
  if (job.kind === "set") return S.card((await import("/scripts/set-scenes.ts")).setPiece(job.id, job.refs), px, font);
  return S.card(pieceOf(job.refs), px, font);
}, [job, view, px, FONT]).then((url) => Buffer.from(url.split(",")[1], "base64"));

/** The page colour, from the design tokens. */
const PAGE = fs.readFileSync(path.join(ROOT, "tailwind.config.ts"), "utf8").match(/page: "(#\w+)"/)[1];
/** Wide soft shadows weigh twice as much in the alpha channel as in the colours, so a picture that is mostly
 *  shadow gets them in its colours, on the page colour, and is transparent only towards its top and bottom. */
async function onPage(png, width) {
  const { data, info } = await sharp(png).resize({ width, kernel: "lanczos3" }).flatten({ background: PAGE }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { height } = info, ramp = Buffer.alloc(width * height, 255), edge = Math.round(height * 0.07);
  for (let y = 0; y < edge; y++) { const a = Math.round((255 * y) / edge); ramp.fill(a, y * width, (y + 1) * width); ramp.fill(a, (height - 1 - y) * width, (height - y) * width); }
  return sharp(data, { raw: info }).joinChannel(ramp, { raw: { width, height, channels: 1 } }).png().toBuffer();
}

let bytes = 0, files = 0;
async function save(png, width, name, quality, alphaQuality = 90) { // below 90 the soft shadows show steps
  const file = path.join(OUT, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const { size } = await sharp(png).resize({ width, kernel: "lanczos3" }).webp({ quality, alphaQuality, effort: 6, smartSubsample: true }).toFile(file);
  bytes += size;
  files++;
  return size;
}
for (const job of jobs.filter((j) => `${j.kind}/${j.id}${j.view ? `-${j.view}` : ""}`.includes(only))) {
  if (job.kind === "stage") {
    for (const [view, widths] of [["phone", [780, 1170]], ["desk", [1440, 2400]]]) {
      const png = await draw(job, view, widths[1] * (view === "phone" ? 2 : 1.6));
      for (const w of job.small ? widths.slice(0, 1) : widths) await save(png, w, `stage/${job.id}-${view}-${w}.webp`, w > 1000 && view === "phone" ? 68 : 76, 75);
    }
  } else if (job.kind === "line") {
    const { widths } = LINES[job.view], png = await draw(job, job.view, widths[0] * (job.view === "desk" ? 1.5 : 2));
    for (const w of widths) await save(png, w, `line/${job.id}-${job.view}-${w}.webp`, 78);
  } else if (job.kind === "macro") {
    const widths = job.widths, png = await draw(job, job.view, widths[0] * (job.view === "desk" ? 1.5 : 2));
    const most = job.view === "desk" ? 128_000 : 40_000; // finer pictures are pressed harder until they fit
    for (const w of widths) for (let q = 78; q >= 42; q -= 6) if ((await save(png, w, `macro/${job.id}-${job.view}-${w}.webp`, q, job.view === "desk" ? 90 : 80)) <= most) break;
  } else if (job.kind === "bead") {
    const png = await draw(job, null, 1152);
    await save(png, 192, `bead/${job.id}.webp`, 86, 100);
    if (job.large) await save(png, 384, `bead/${job.id}-384.webp`, 86, 100);
  } else if (job.kind === "bench") {
    const png = await draw(job, null, job.w), most = { 2400: 300_000, 1440: 150_000, 1170: 95_000, 780: 55_000 };
    for (const w of job.widths) { const flat = await onPage(png, w); for (let q = 88; q >= 60; q -= 4) if ((await save(flat, w, `bench/${job.id}-${w}.webp`, q, 100)) <= most[w]) { console.log(job.id, w, q); break; } }
  } else {
    const png = await draw(job, null, job.lead ? 2880 : 1920);
    for (const w of [360, 480, 960]) await save(png, w, `${job.kind}/${job.id}-${w}.webp`, w === 960 ? 82 : 76);
    if (job.lead) await save(png, 1440, `card/${job.id}-1440.webp`, 80); // a piece shown alone, over half the page
    if (job.big) await save(await draw(job, null, 3200), 1600, `set/${job.id}-1600.webp`, 80); // the large one on the home page
  }
}
console.log(`${files} pictures, ${(bytes / 1e6).toFixed(1)} MB`);
await browser.close();
server.close();
