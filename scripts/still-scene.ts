import { beadBatch, beadList, camera, coinSeed, createStage, kit, letterTexture, newOn, wristX, type Shot, type Strand } from "../components/mandrel/engine";
import { BALL_VS, beadFS, discVS } from "../components/mandrel/shaders";
import type { Bench } from "./bench-scene";
import { MACRO } from "./macro-look";
import { METAL, PEARL } from "../components/mandrel/looks";
import { SHOTS } from "../components/mandrel/shots";
import type { BeadId } from "../lib/beads";
import type { StrandSpec } from "../lib/strand";

// The product pictures: the live stage's beads and its light, laid on a pale surface. This runs only
// inside scripts/render-stills.mjs, never in the shop.
const PAGE = [0.79, 0.805, 0.79], MAX = 3000, LIGHT = -0.55;
type V3 = [number, number, number];

export interface Piece { kind: "bracelets" | "necklaces" | "rings" | "hoops" | "drops" | "line" | "bead"; strands: (StrandSpec & { n: number })[]; metal: BeadId; /** One row for each strand, all on one bench. */ bench?: Bench; /** Pieces side by side, each laid as it would be alone. */ group?: Group }
export interface Group { mm: number; y: number; parts: { piece: Piece; x: number; z: number }[] }

/** `macro`: the beads fill the picture. `ends`: a short piece with both ends in the picture. */
export interface Strip { h: number; mm: number; macro?: boolean; ends?: boolean }

const SHADOW_VS = `#version 300 es
precision highp float;layout(location=0) in vec2 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=vec3(aP.x,0.,aP.y);gl_Position=uVP*vec4(vP,1.);}`;
// Contact shadow: every bead blocks part of the sky and part of the lamp. Thin discs stand several to a
// bead's width, so each of them counts for its own thickness only (a negative radius says so). Round a
// short piece the shadow fades like a capsule: along both sides and round the ends, with no corners.
const SHADOW_FS = `#version 300 es
precision highp float;precision highp sampler2D;in vec3 vP;uniform sampler2D uAll;uniform int uN;uniform float uR,uLight,uLine,uThin,uEnd,uSoft;out vec4 o;
void main(){vec3 K=normalize(vec3(sin(uLight)*.85,.95,cos(uLight)*.85));float sky=1.,lamp=1.,d0=1e9;
for(int i=0;i<uN;i++){vec4 s=texelFetch(uAll,ivec2(i,0),0);float thin=s.w<0.?uThin:1.;s.w=abs(s.w);vec3 q=s.xyz-vP;float l2=dot(q,q),l=sqrt(l2);d0=min(d0,l);sky*=pow(1.-.46*clamp(q.y/l,0.,1.)*min(1.,s.w*s.w/l2),thin);
float b=dot(q,K);if(b>0.){float m=sqrt(max(l2-b*b,0.))/s.w,soft=b/s.w*.32;lamp=min(lamp,mix(.30,1.,smoothstep(.75-soft,1.15+soft,m))+min(.7,soft*.16));}}
float a=1.-mix(1.,sky,.72)*mix(1.,min(1.,lamp),.34);a*=uSoft>0.?pow(smoothstep(uLine,uLine*uSoft,abs(vP.z)),1.7):uLine>0.?smoothstep(uLine,uLine*.42,uEnd>0.?length(vec2(max(abs(vP.x)-uEnd+6.,0.)*uLine/6.,vP.z)):abs(vP.z)):smoothstep(uR,uR*.55,length(vP.xz));if(uEnd>0.&&uSoft>0.)a*=smoothstep(uEnd,uEnd-2.6,abs(vP.x));o=vec4(vec3(.012,.030,.026)*a,a);}`;

/** Places a piece on the table and says where its middle is. */
function lay(piece: Piece, list: ReturnType<typeof beadList>, small: ReturnType<typeof beadList>, macro = false) {
  if (piece.group) {
    for (const { piece: part, x, z } of piece.group.parts) {
      const from = [list.n, small.n];
      lay(part, list, small);
      [list, small].forEach((l, i) => { for (let k = from[i]; k < l.n; k++) { l.pos[k * 4] += x; l.pos[k * 4 + 2] += z; } });
    }
    return;
  }
  const link = (first: number, closed: boolean) => {
    for (let k = first; k < list.n; k++) {
      list.link[k * 4] = k > first ? k - 1 : closed ? list.n - 1 : -1;
      list.link[k * 4 + 1] = k < list.n - 1 ? k + 1 : closed ? first : -1;
    }
  };
  // A cord along any closed path given as points; beads sit at equal steps.
  const along = (path: (t: number) => V3, n: number, s: StrandSpec, from = 0, share = 1) => {
    const N = 2400, pts = Array.from({ length: N + 1 }, (_, i) => path((i / N) * share + from)), len = [0];
    for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(...pts[i].map((v, c) => v - pts[i - 1][c])));
    const first = list.n;
    let j = 0;
    for (let i = 0; i < n; i++) {
      const at = ((i + 0.5) / n) * len[N];
      while (len[j + 1] < at) j++;
      const p = pts[j], q = pts[j + 1], t = q.map((v, c) => v - p[c]) as V3, l = Math.hypot(...t);
      const mid = Math.floor(n * 0.5), coin = s.letter !== undefined && i === mid;
      if (s.letter !== undefined && Math.abs(i - mid) === 1) continue;
      const b = list.add(p[0], p[1], p[2], coin ? 4 : s.r, s.beads[i % s.beads.length], i);
      if (coin) list.seed[b] = coinSeed(0);
      if (coin && piece.kind === "line") { const e = 1.15; list.pos[b * 4 + 1] = 4 * Math.cos(e) + 0.6; list.axis.set([0, Math.sin(e), Math.cos(e), 0.55], b * 4); }
      else if (coin) { list.pos[b * 4 + 1] = 4.02; list.pos[b * 4 + 2] += 0.4; const e = 0.22; list.axis.set([0, Math.sin(e), Math.cos(e), 0.55], b * 4); }
      else list.axis.set([t[0] / l, t[1] / l, t[2] / l, s.disc ? s.pitch * 0.47 : 0], b * 4);
    }
    link(first, share === 1);
    return len[N];
  };
  const wire = (path: (t: number) => V3, r: number, id: BeadId, steps = macro ? 1200 : 260) => { // up close the steps of the wire would show as ribs
    for (let i = 0; i <= steps; i++) {
      const p = path(i / steps), q = path(i / steps + 0.001), t = q.map((v, c) => v - p[c]) as V3, l = Math.hypot(...t) || 1;
      const b = small.add(p[0], p[1], p[2], r, id, 0);
      small.axis.set([t[0] / l, t[1] / l, t[2] / l, 0], b * 4);
    }
  };
  const TAU = Math.PI * 2;
  if (piece.bench) return layBench(piece.strands, piece.bench, list, wire);
  if (piece.kind === "bracelets" || piece.kind === "rings") {
    let y = 0, before = 0;
    const starts: number[] = [];
    piece.strands.forEach((s, k) => {
      const R = (s.n * s.pitch) / TAU, r = s.letter ? Math.max(s.r, 1.5) : s.r;
      y += k ? (before + r) * 0.965 : r;
      before = r;
      const ox = k ? Math.sin(k * 2.4 + 0.6) * 0.9 : 0, oz = k ? Math.cos(k * 3.1) * 0.7 : 0, tx = k ? Math.sin(k * 5.1) * 0.006 : 0;
      const wob = piece.kind === "rings" ? 0 : 0.008;
      starts.push(list.n);
      along((t) => { const a = (t + 0.25) * TAU, q = R * (1 + wob * Math.sin(2 * a + 0.8 + k)); return [ox + q * Math.cos(a), y + tx * q * Math.cos(a), oz + -q * Math.sin(a)]; }, s.n, s);
    });
    // Touching strands reflect one another.
    starts.forEach((from, k) => {
      const to = starts[k + 1] ?? list.n;
      for (const [slot, a, b] of [[2, starts[k - 1], from], [3, starts[k + 1], starts[k + 2] ?? list.n]] as const) {
        if (a === undefined || (slot === 3 && k === starts.length - 1)) continue;
        for (let i = from; i < to; i++) {
          let best = -1, bd = 1e9;
          for (let j = a; j < b; j++) { const d = Math.hypot(...[0, 1, 2].map((c) => list.pos[i * 4 + c] - list.pos[j * 4 + c])); if (d < bd) { bd = d; best = j; } }
          list.link[i * 4 + slot] = best;
        }
      }
    });
    return;
  }
  const s = piece.strands[0];
  if (piece.kind === "bead") {
    // One bead for the tray, its hole turned to the table; tiger's eye lies along its bands. Clay is a flat disc, so a few stand together with a face to the front.
    if (!s.disc) { list.axis.set(s.beads[0] === "tigers-eye" ? [1, 0, 0, 0] : [0, 0.79, -0.61, 0], list.add(0, s.r, 0, s.r, s.beads[0], 1) * 4); return; }
    const t: V3 = [0.5, 0.2, 0.84];
    for (let i = 0; i < 3; i++) list.axis.set([...t, 0.42], list.add(...(t.map((v) => v * (i - 1) * 0.92).map((v, c) => (c === 1 ? v + s.r : v)) as V3), s.r * 0.86, "clay", i) * 4);
    small.add(t[0] * 1.34, t[1] * 1.34 + s.r, t[2] * 1.34, 0.34, "onyx", 0);
    small.axis.set([...t, 0], 0);
    link(0, false);
  } else if (piece.kind === "line") {
    // Loose on the bench: a straight run with the faint wander a real cord has.
    const L = s.n * s.pitch;
    along((t) => { const x = (t - 0.5) * L; return [x, s.r, 0.5 * Math.sin(x * 0.021 + s.r) + 0.18 * Math.sin(x * 0.067 + s.pitch * 2)]; }, s.n, s, 0, 0.99999);
    if (macro && s.letter) wire((t) => [(t - 0.5) * 12, s.r, 0], 0.3, "clay"); // the cord, seen on both sides of the disc
  } else if (piece.kind === "necklaces") {
    const size = (s.n * s.pitch) / 6.62;
    along((t) => { const a = (t + 0.25) * TAU, x = Math.cos(a), z = Math.sin(a); return [size * x * (1.02 - 0.16 * z) + size * 0.012 * Math.sin(3 * a), s.r, size * 1.12 * z]; }, s.n, s);
  } else if (piece.kind === "hoops") {
    for (const [cx, cz, turn] of [[-17, 3, 0.42], [17, -3, 0.62]] as const) {
      const R = (s.n * s.pitch) / TAU, c = Math.cos(turn), z = Math.sin(turn), at = (x: number, y: number): V3 => [cx + x * c, y, cz + x * z];
      along((t) => at(R * Math.sin(t * TAU), R + s.r - R * Math.cos(t * TAU)), s.n, s);
      const top = 2 * R + s.r * 2;
      wire((t) => at(-5.4 + 5.4 * Math.cos(t * 3.5), top - 0.6 + (t < 0.5 ? 1 : 1.5) * 7.4 * Math.sin(t * 3.5) * (t < 0.5 ? 1 : 0.667)), 0.4, piece.metal);
    }
  } else if (macro) {
    // The pair laid on the bench, pearl beside pearl, each hook pointing away.
    for (const [x0, z0, dir, lean] of [[1.6, -3.4, -1, 0.05], [-1.6, 3.4, 1, 0.07]] as const) {
      const c = Math.cos(lean) * dir, z = Math.sin(lean) * dir, at = (u: number, y: number, v = 0): V3 => [x0 + u * c - v * z, y, z0 + u * z + v * c], first = list.n;
      const t = [c, 0, z] as V3, drop = list.add(...at(0, 3), 3, s.beads[0], dir > 0 ? 4 : 2);
      list.axis.set([...t, 0], drop * 4);
      for (let i = 0; i < 4; i++) list.axis.set([...t, 0], list.add(...at(4 + i * 2, 1.9 - i * 0.28), 1, piece.metal, i) * 4);
      link(first, false);
      wire((k) => { const a = k * 3.7; return at(11 + 7.6 * Math.sin(a), 0.8 - 0.45 * Math.min(1, a), 4.2 * Math.cos(a) - 4.2); }, 0.32, piece.metal);
    }
  } else {
    for (const [cx, cz, turn] of [[-10, 2, 0.35], [10, -2, 0.55]] as const) {
      const c = Math.cos(turn), z = Math.sin(turn), at = (x: number, y: number): V3 => [cx + x * c, y, cz + x * z], first = list.n;
      const drop = list.add(...at(0, 3.02), 3, s.beads[0], cx > 0 ? 4 : 2);
      list.axis.set([0, 1, 0, 0], drop * 4);
      for (let i = 0; i < 4; i++) { const b = list.add(...at(0, 7 + i * 2), 1, piece.metal, i); list.axis.set([0, 1, 0, 0], b * 4); }
      link(first, false);
      wire((t) => at(-4.2 + 4.2 * Math.cos(t * 3.7), 14 + 7.6 * Math.sin(Math.min(t * 3.7, 3.7))), 0.32, piece.metal);
    }
  }
}

/** Four strands side by side. The strung part runs out of the picture on the left; what is not strung yet is
 *  bare cord with a few loose beads, and the cord drops from the last bead down to the bench. */
function layBench(strands: Piece["strands"], bench: Bench, list: ReturnType<typeof beadList>, wire: (path: (t: number) => V3, r: number, id: BeadId, steps: number) => void) {
  const CORD = 0.28, starts: number[] = [];
  bench.rows.forEach((row, k) => {
    const s = strands[k], len = s.beads.length, first = list.n;
    const z = (x: number) => row.z + 0.35 * Math.sin(x * 0.05 + k * 2.1) + (x > row.end ? row.sag * (1 - Math.cos((x - row.end) * 0.075)) : 0);
    const put = (x: number, bead: number, seed: number) => {
      const dz = z(x + 0.1) - z(x - 0.1), l = Math.hypot(0.2, dz), b = list.add(x, s.r, z(x), s.r, s.beads[((bead % len) + len) % len], seed + row.seed);
      list.axis.set([0.2 / l, 0, dz / l, s.disc ? s.pitch * 0.47 : 0], b * 4);
    };
    starts.push(first);
    for (let x = row.end - s.pitch / 2, i = 0; x > -bench.half; x -= s.pitch, i++) put(x, i + row.from, i);
    for (let q = first; q < list.n; q++) { list.link[q * 4] = q + 1 < list.n ? q + 1 : -1; list.link[q * 4 + 1] = q > first ? q - 1 : -1; }
    row.loose.forEach((gap, j) => put(row.end + gap, row.from - 1 - j, j + 77));
    if (!row.tail) return;
    const bare = row.end + (row.loose.at(-1) ?? 0) + 1;
    wire((t) => {
      const x = row.end - 3 + t * (row.tail + 3), down = 1 - Math.min(1, Math.max(0, x - bare) / 24);
      return [x, CORD + (s.r - CORD) * down ** 3, z(x)];
    }, CORD - 0.02, "clay", 900);
  });
  // Pearls take a soft tint from the strand beside them. In polished metal or stone it would be one small dark
  // dot low on each bead, like a drilled hole, so those reflect only their own strand.
  starts.forEach((from, k) => {
    for (const [slot, a, b] of [[2, starts[k - 1], from], [3, starts[k + 1], starts[k + 2] ?? list.n]] as const) {
      if (a === undefined) continue;
      for (let i = from; i < (starts[k + 1] ?? list.n); i++) {
        if (list.col[i * 4 + 3] !== PEARL) continue;
        let best = -1, reach = 12;
        for (let j = a; j < b; j++) { const d = Math.hypot(...[0, 1, 2].map((c) => list.pos[i * 4 + c] - list.pos[j * 4 + c])); if (d < reach) { reach = d; best = j; } }
        list.link[i * 4 + slot] = best;
      }
    }
  });
}

/** A tray picture is twice as wide as the 4.8 mm bead in it, so the shadow ends well inside. */
const BEAD_MM = 9.6;
const table = (mm: number, y: number): Shot => ({ w: 1, h: 1, mm, target: [0, y, 0], yaw: 0.16, pitch: 0.62, sx: 0, sy: 0, px: 0.5, py: 0.5 });
const CARD: Record<Piece["kind"], Shot> = { bracelets: table(76, 1.5), necklaces: table(178, 0), rings: table(30, 1), hoops: { ...table(82, 16), pitch: 0.28 }, drops: { ...table(46, 11.5), pitch: 0.28 }, line: { ...table(150, 2.4), yaw: 0, pitch: 0.95 }, bead: { ...table(BEAD_MM, 1.9), target: [0.25, 1.9, 0], yaw: 0 } };

let shared: Awaited<ReturnType<typeof tableScene>> | null = null;
async function tableScene(canvas: HTMLCanvasElement, font: string) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, preserveDrawingBuffer: true })!;
  const k = kit(gl), ball = k.program(BALL_VS, beadFS({ table: true })), disc = k.program(discVS(true), beadFS({ table: true, disc: true })), shade = k.program(SHADOW_VS, SHADOW_FS);
  const nearBall = k.program(BALL_VS, beadFS({ table: true, up: MACRO })), nearDisc = k.program(discVS(true), beadFS({ table: true, disc: true, up: MACRO }));
  while (!k.ready()) await new Promise((r) => setTimeout(r, 5));
  const list = beadList(MAX), small = beadList(MAX), balls = beadBatch(gl, k, MAX, false), discs = beadBatch(gl, k, MAX, true), engrave = letterTexture(gl, k, 2, font);
  const all = k.texture(0, gl.NEAREST), quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  k.buffer(new Float32Array([-400, -400, 400, -400, -400, 400, 400, 400]));
  k.attr(0, 2, 0, 0);
  gl.bindVertexArray(null);
  /** `strip`: a wide, low picture, this many millimetres across. */
  return (piece: Piece, px: number, strip?: Strip) => {
    const h = strip?.h ?? px;
    canvas.width = px;
    canvas.height = h;
    list.n = small.n = 0;
    lay(piece, list, small, strip?.macro);
    engrave(piece.strands.flatMap((s) => s.letter ?? []).slice(0, 1));
    let shot = CARD[piece.kind];
    const pile = piece.strands.reduce((h, s) => h + s.r * 2, 0);
    if (piece.group) shot = table(piece.group.mm, piece.group.y);
    else if (piece.kind === "bracelets") shot = { ...shot, target: [0, pile * 0.42, 0], mm: shot.mm + Math.max(0, pile - 12) * 0.55 };
    if (strip) shot = { ...CARD.line, w: px, h, mm: strip.mm };
    if (piece.bench) { shot.pitch = piece.bench.pitch; shot.target = [0, 1.5, 0]; }
    else if (strip?.macro) shot.target = [0, piece.strands[0].r * 0.9, 0.3];
    // The lens is set by the height, so in a wide strip the beads at both ends stay round.
    const { vp, cam } = camera(shot, px / h, (0.3 * h) / px);
    gl.viewport(0, 0, px, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, all);
    const n = list.n + small.n, everything = new Float32Array(n * 4);
    everything.set(list.pos.subarray(0, list.n * 4));
    for (let i = 0; i < list.n; i++) if (list.axis[i * 4 + 3] > 0 && list.col[i * 4 + 3] !== METAL) everything[i * 4 + 3] *= -1;
    everything.set(small.pos.subarray(0, small.n * 4), list.n * 4);
    if (strip?.macro) for (let i = list.n; i < n; i++) everything[i * 4 + 3] *= -1; // the many small steps of a wire
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 1, 0, gl.RGBA, gl.FLOAT, everything);
    gl.useProgram(shade.p);
    gl.uniformMatrix4fv(shade.u.uVP, false, vp);
    gl.uniform1i(shade.u.uAll, 0);
    gl.uniform1i(shade.u.uN, n);
    gl.uniform1f(shade.u.uLight, LIGHT);
    gl.uniform1f(shade.u.uR, shot.mm * (piece.kind === "bead" ? 0.46 : 0.52));
    const flat = piece.strands.find((s) => s.disc);
    gl.uniform1f(shade.u.uThin, strip?.macro && small.n ? 0.05 : flat && piece.kind !== "bead" ? (1.6 * flat.pitch) / (flat.r * 2) : 1);
    // Gone before the edge, so rows never show a band between them.
    gl.uniform1f(shade.u.uLine, piece.bench ? 30 : strip ? (strip.macro ? (0.485 * strip.mm * h) / px / Math.sin(shot.pitch) : 7.4) : 0);
    gl.uniform1f(shade.u.uSoft, piece.bench ? 0.5 : strip?.macro ? 0.12 : 0);
    gl.uniform1f(shade.u.uEnd, strip?.ends || (strip && piece.kind === "drops") ? strip.mm / 2 : 0);
    gl.depthMask(false);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
    const close = strip?.macro || strip?.ends; // both are seen larger than a card, so both get the softer lamp
    for (const [prog, batch, l, flat] of [[close ? nearBall : ball, balls, list, false], [close ? nearBall : ball, balls, small, false], [close ? nearDisc : disc, discs, list, true]] as const) {
      const m = l.write(batch.data, flat);
      gl.useProgram(prog.p);
      gl.uniformMatrix4fv(prog.u.uVP, false, vp);
      gl.uniform3fv(prog.u.uCam, cam);
      gl.uniform1f(prog.u.uLight, LIGHT);
      gl.uniform3fv(prog.u.uLac, PAGE);
      if (prog.u.uInk) gl.uniform1i(prog.u.uInk, 2);
      batch.draw(m);
    }
    const err = gl.getError();
    if (err) throw new Error(`WebGL error ${err}`);
  };
}

const canvas = () => document.body.appendChild(document.createElement("canvas"));
const png = (c: HTMLCanvasElement) => c.toDataURL("image/png");

/** A product on the pale surface. */
export async function card(piece: Piece, px: number, font: string, strip?: Strip) {
  const c = document.querySelector<HTMLCanvasElement>("canvas.table") ?? canvas();
  c.className = "table";
  shared ??= await tableScene(c, font);
  shared(piece, px, strip);
  return png(c);
}

/** The live stage, held still. */
let stage: { c: HTMLCanvasElement; s: NonNullable<ReturnType<typeof createStage>> } | null = null;
export async function poster(strands: StrandSpec[], view: "phone" | "desk", width: number, eighths: number, font: string) {
  if (!stage) { const c = canvas(); stage = { c, s: createStage(c, font)! }; while (!stage.s.ready()) await new Promise((r) => setTimeout(r, 5)); }
  const shot = SHOTS[view].rest;
  stage.c.width = width;
  stage.c.height = Math.round((width * shot.h) / shot.w);
  const live: Strand[] = strands.map((s) => { const n = s.counts[eighths - 40], on = newOn(); on.fill(1, 0, n); return { ...s, n, on, mix: 1, w: 1, dx: 0, stretch: 0 }; });
  stage.s.draw(live, { slide: wristX(eighths / 8), tilt: 0, light: LIGHT, shot });
  return png(stage.c);
}
