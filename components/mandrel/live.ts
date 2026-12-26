import { blend, createStage, newOn, ROWS, wristX, type Strand } from "./engine";
import { DESK_FROM, SHOTS } from "./shots";
import type { StrandSpec } from "@/lib/strand";

// How the stage moves. This file, the engine and the materials are one chunk, loaded only on a page
// that has a stage, once its poster is on screen. Nothing here touches React.

export interface LiveState { strands: StrandSpec[]; /** Eighths of an inch. */ wrist: number; near: boolean; /** The page scrolls under the stage: the light stays where it is. */ hold: boolean }
export interface LiveOptions {
  /** The wrist the poster shows, in eighths: the live picture starts exactly there. */
  start: number;
  /** The one long move of the home page. */
  opening: boolean;
  /** Reduced motion: every change is applied at once. */
  calm: boolean;
  /** How a new strand arrives: along the mandrel, or bead by bead. */
  enter: "slide" | "string";
}
export interface LiveEvents { ready(): void; fail(): void; wrist(eighths: number): void; tap(key: string): void }
export interface Live { set(s: LiveState): void; stretch(key?: string): void; leave(): Promise<void>; stop(): void }

interface Sim extends Strand { lin: Float32Array; goal: number; spec: StrandSpec; gone: boolean; pull: number }
const LOW = 5, HIGH = 7, REST = -0.55;
const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
const out = (x: number) => 1 - (1 - x) ** 3;
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2);
const snap = (w: number) => Math.min(56, Math.max(40, Math.round(w * 8)));

export async function mount(canvas: HTMLCanvasElement, first: LiveState, opts: LiveOptions, on: LiveEvents): Promise<Live | null> {
  const host = canvas.parentElement!, font = getComputedStyle(canvas).fontFamily;
  await document.fonts.load(`40px ${font}`, "56½").catch(() => {});
  const stage = createStage(canvas, font);
  if (!stage) return null;
  const gl = stage.gl, info = gl.getExtension("WEBGL_debug_renderer_info");
  // A processor pretending to be a graphics chip: the still picture is the better one.
  if (info && /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) { stage.free(); return null; }

  const { calm } = opts;
  let state = first, stopped = false, running = false, raf = 0, last = 0, visible = true, sharp = 2;
  let now = opts.start / 8, goal = opts.start / 8, held = false;
  let tilt = 0, swing = 0, light = REST, lightTo = REST, zoom = first.near ? 1 : 0;
  let opening = 0, exit = 0, exitDone: (() => void) | null = null;
  const wide = matchMedia(`(min-width: ${DESK_FROM}px)`);
  const view = () => SHOTS[wide.matches ? "desk" : "phone"];

  const countAt = (s: StrandSpec) => s.counts[snap(now) - 40];
  const make = (spec: StrandSpec, full: boolean): Sim => {
    const n = countAt(spec), sim: Sim = { ...spec, spec, n, goal: n, on: newOn(), lin: newOn(), mix: 1, w: 1, dx: 0, stretch: 0, gone: false, pull: 0 };
    if (full) { sim.on.fill(1, 0, n); sim.lin.fill(1, 0, n); }
    return sim;
  };
  let sims = first.strands.slice(0, ROWS).map((s) => make(s, true));
  /** Middle of each strand on the mandrel, moves included. */
  const places = (list: Sim[]) => {
    const wide = (s: Sim) => (s.r * 2 + 0.35) * s.w, at = new Map<string, number>();
    let x = -list.reduce((a, s) => a + wide(s), 0) / 2;
    for (const s of list) { at.set(s.key, x + wide(s) / 2); x += wide(s); }
    return at;
  };
  const travel = () => view().rest.mm * 1.05;

  function draw() {
    const { rest, near } = view();
    stage!.draw(sims, { slide: wristX(now), tilt, light, shot: zoom ? blend(rest, near, inOut(zoom)) : rest });
  }
  function resize() {
    const k = Math.min(devicePixelRatio || 1, sharp), w = Math.round(host.clientWidth * k), h = Math.round(host.clientHeight * k);
    if (!w || !h || (w === canvas.width && h === canvas.height)) return;
    canvas.width = w;
    canvas.height = h;
    draw();
  }

  /** One step of time. Returns false once everything is at rest. */
  function step(dt: number): boolean {
    let busy = false;
    const go = (from: number, to: number, rate: number) => {
      if (calm || Math.abs(to - from) < 5e-4) return to;
      busy = true;
      return from + (to - from) * (1 - Math.exp(-rate * dt));
    };
    const before = now;
    if (opening) {
      opening += dt / 1.25;
      const k = inOut(Math.min(1, Math.max(0, opening - 0.12) / 0.88));
      now = opts.start / 8 + (goal - opts.start / 8) * k;
      if (opening >= 1) { opening = 0; now = goal; }
      busy = true;
    } else now = go(now, goal, held ? 55 : 7.5);

    let push = (now - before) * 60;
    if (exit) {
      const t0 = exit;
      exit += dt;
      const at = (t: number) => (t < 0.45 ? -((t / 0.45) ** 2.2) : t < 0.95 ? -1 : out(Math.min(1, (t - 0.95) / 0.6)) - 1);
      const move = (at(exit) - at(t0)) * travel();
      for (const s of sims) s.dx += move;
      push -= move;
      if (exit >= 0.45 && exitDone) { exitDone(); exitDone = null; }
      if (exit >= 1.55) { exit = 0; for (const s of sims) s.dx = 0; }
      busy = true;
    }
    if (!calm) {
      swing += (-tilt * 130 - swing * 9 - (push / dt) * 0.055) * dt;
      tilt = Math.max(-0.26, Math.min(0.26, tilt + swing * dt));
      if (Math.abs(tilt) + Math.abs(swing) > 1.5e-3) busy = true; else tilt = swing = 0;
    }
    light = go(light, lightTo, 5);
    const to = state.near ? 1 : 0;
    if (zoom !== to) { zoom = calm ? to : to > zoom ? Math.min(1, zoom + dt / 0.55) : Math.max(0, zoom - dt / 0.45); busy = true; }

    for (const s of sims) {
      s.goal = s.gone ? 0 : countAt(s.spec);
      const size = s.gone ? s.n : s.goal;
      s.n = Math.abs(size - s.n) < 0.002 ? size : go(s.n, size, 9);
      if (!exit && s.dx) s.dx = go(s.dx, 0, s.pull ? 8 : 11);
      if (s.mix < 1) { s.mix = calm ? 1 : Math.min(1, s.mix + dt / 0.5); busy = true; if (s.mix === 1) s.from = undefined; }
      if (s.stretch || s.pull) {
        // Out in a tenth of a second, then the cord snaps it back with two small bounces.
        s.pull += dt;
        s.stretch = s.pull < 0.12 ? out(s.pull / 0.12) : Math.abs(Math.cos((s.pull - 0.12) * 12.5)) * Math.exp(-(s.pull - 0.12) * 8.5);
        if (s.pull > 0.56) s.stretch = s.pull = 0;
        busy = true;
      }
      const group = Math.max(1, Math.round(s.goal / 45)); // thin discs run up a few at a time
      for (let i = 0; i < s.on.length; i++) {
        const want = i < s.goal ? 1 : 0;
        if (s.on[i] === want) continue;
        if (calm) { s.on[i] = s.lin[i] = want; continue; }
        if (want && s.on[i] === 0 && i >= group && s.on[i - group] < 0.12) break; // each bead waits for the one before
        const rate = want ? 1 / (0.42 + 0.6 * (1 - i / s.goal)) : s.gone ? -1 / (0.16 + 0.22 * (i / s.n)) : -3.2;
        s.lin[i] = Math.max(0, Math.min(1, s.lin[i] + rate * dt));
        s.on[i] = s.lin[i] >= 1 ? 1 : Math.max(want ? 0.0011 : 0, out(s.lin[i]));
        if (s.on[i] <= 0) s.lin[i] = 0;
        busy = true;
      }
    }
    if (sims.some((s) => s.gone && !s.on.some((v) => v > 0))) arrange(sims.filter((s) => !s.gone || s.on.some((v) => v > 0)));
    return busy;
  }

  /** A new line-up: every strand keeps its place on screen and glides to the new one. */
  function arrange(next: Sim[]) {
    const old = places(sims), at = places(next);
    if (!calm) for (const s of next) { const was = old.get(s.key); if (was !== undefined) s.dx += was - at.get(s.key)!; }
    sims = next;
  }

  // Slow phones: first fewer pixels, then the still picture for the rest of the visit.
  let pace: number[] = [];
  function tooSlow() {
    if (sharp > 1.25 && devicePixelRatio > 1.25) { sharp = 1.25; pace = []; resize(); return false; }
    return true;
  }
  function frame(t: number) {
    raf = 0;
    if (stopped || !visible || document.hidden) { running = false; last = 0; return; }
    const gap = last ? t - last : 16;
    if (last) { pace.push(gap); if (pace.length > 8) pace.shift(); }
    last = t;
    if (pace.length === 8 && median(pace) > 34 && tooSlow()) { on.fail(); stop(); return; }
    const busy = step(Math.min(0.034, gap / 1000));
    draw();
    if (busy) raf = requestAnimationFrame(frame);
    else { running = false; last = 0; pace = []; }
  }
  function wake() {
    if (running || stopped || !live || !visible || document.hidden) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  let live = false;
  // A long scroll must not carry the lamp behind the strand: pearls turn grey there.
  const touch = matchMedia("(hover: none)").matches;
  const follow = () => { if (touch && !calm && visible && !state.hold) { lightTo = REST + Math.max(-0.5, Math.min(0.5, scrollY / 620)); wake(); } };
  const tasks = new AbortController(), listen = { signal: tasks.signal };
  const watchSize = new ResizeObserver(resize);
  // Out and in again can arrive together: only the last word is true, or a stage on screen would stand still.
  const watchScreen = new IntersectionObserver((seen) => { visible = seen.at(-1)!.isIntersecting; if (visible) { follow(); wake(); } }, { rootMargin: "40px" });

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    tasks.abort();
    watchSize.disconnect();
    watchScreen.disconnect();
    exitDone?.();
    stage!.free();
  }
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!stopped) { on.fail(); stop(); } }, listen);
  const next = () => new Promise<number>((ok) => requestAnimationFrame(ok));

  // Wait for the shaders without blocking, then time eight real frames behind the poster.
  try {
    while (!stage.ready()) { await next(); if (stopped) return null; }
  } catch (e) {
    console.warn(e);
    stop();
    return null;
  }
  resize();
  if (!canvas.width) { canvas.width = canvas.height = 2; }
  const pixel = new Uint8Array(4);
  const timed = () => { const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return performance.now() - t; };
  for (;;) {
    const took: number[] = [];
    for (let i = 0; i < 9; i++) {
      await next();
      if (stopped) return null;
      const ms = timed();
      if (i) took.push(ms);
      if (took.length === 2 && Math.min(...took) > 120) { stop(); return null; }
    }
    if (median(took) <= 34) break;
    if (tooSlow()) { stop(); return null; }
  }
  watchSize.observe(host);
  watchScreen.observe(host);
  document.addEventListener("visibilitychange", wake, listen);
  wide.addEventListener("change", draw, listen);

  // Light follows the pointer, or the scroll on a touch screen.
  if (touch && !calm) addEventListener("scroll", follow, { ...listen, passive: true });

  // Sideways drag turns the scale under the strand; an upward swipe is left to the page.
  let grip: { id: number; x: number; y: number; t: number; w: number; moved: boolean } | null = null;
  const perInch = () => { const a = stage.project(-30, 14, 26), b = stage.project(30, 14, 26); return Math.max(20, b[0] - a[0]); };
  host.addEventListener("pointerdown", (e) => {
    if (e.button || !(e.target instanceof Node) || (e.target as Element).closest?.("a,button,input")) return;
    grip = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), w: now, moved: false };
  }, listen);
  host.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !calm) { const r = host.getBoundingClientRect(); lightTo = -1.15 + 1.35 * ((e.clientX - r.left) / r.width); wake(); }
    if (!grip || e.pointerId !== grip.id) return;
    const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
    if (!grip.moved) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      grip.moved = held = true;
      grip.x = e.clientX;
      grip.w = now;
      opening = 0;
      host.setPointerCapture(e.pointerId);
      return;
    }
    const raw = grip.w - (e.clientX - grip.x) / perInch(), in_ = Math.min(HIGH, Math.max(LOW, raw));
    goal = in_ + Math.max(-0.05, Math.min(0.05, (raw - in_) * 0.2)); // the ends give a little
    const w = snap(goal);
    if (w !== state.wrist) { state = { ...state, wrist: w }; on.wrist(w); }
    wake();
  }, listen);
  const letGo = (e: PointerEvent) => {
    if (!grip || e.pointerId !== grip.id) return;
    const g = grip;
    grip = null;
    if (g.moved) { held = false; goal = state.wrist / 8; wake(); return; }
    if (e.type !== "pointerup" || performance.now() - g.t > 300 || Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6) return;
    const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = "", from = 24;
    for (const b of stage.beads()) { const d = Math.hypot(b.x - x, b.y - y) - b.r + (b.front ? 0 : 6); if (d < from) { from = d; best = b.key; } }
    if (best) { api.stretch(best); on.tap(best); }
  };
  host.addEventListener("pointerup", letGo, listen);
  host.addEventListener("pointercancel", letGo, listen);

  const api: Live = {
    set(s) {
      const was = state;
      state = s;
      if (was.hold && !s.hold) follow(); // the last scroll may have come before the word that the light is free
      if (!held && s.wrist / 8 !== goal) { if (s.wrist !== was.wrist) opening = 0; goal = s.wrist / 8; }
      const live = sims.filter((x) => !x.gone), same = live.length === s.strands.length && live.every((x, i) => x.key === s.strands[i].key);
      for (const spec of s.strands) {
        const sim = live.find((x) => x.key === spec.key);
        if (!sim || sim.spec === spec) continue;
        if (sim.beads.join() !== spec.beads.join()) {
          if (sim.beads.length === spec.beads.length && !calm) { sim.from = sim.beads; sim.mix = 0; }
          sim.beads = spec.beads;
        }
        sim.letter = spec.letter;
        sim.spec = spec;
      }
      if (!same) {
        const keep = s.strands.slice(0, ROWS).map((spec) => {
          const sim = live.find((x) => x.key === spec.key);
          if (sim) return sim;
          const fresh = make(spec, calm || opts.enter === "slide");
          if (opts.enter === "slide" && !calm) { fresh.dx = -travel(); fresh.pull = 0; }
          return fresh;
        });
        const added = new Set(keep.filter((x) => !live.includes(x)));
        // Strands taken away unstring while the others close up; they never cost a new one its place.
        const leaving = calm ? [] : sims.filter((x) => x.gone || !keep.includes(x)).slice(0, ROWS - keep.length);
        for (const x of leaving) { x.gone = true; x.w = 0; }
        const line = [...keep];
        for (const x of leaving) line.splice(Math.min(sims.indexOf(x), line.length), 0, x);
        const start = new Map([...added].map((x) => [x, x.dx]));
        arrange(line);
        for (const [x, dx] of start) x.dx = dx;
      }
      wake();
    },
    stretch(key) {
      if (calm) return;
      for (const s of sims) if (!s.gone && (!key || s.key === key)) s.pull = 1e-4;
      wake();
    },
    leave() {
      if (calm || !live || !visible || !sims.length || exit) return Promise.resolve();
      exit = 1e-4;
      for (const s of sims) s.pull = s.stretch = 0;
      return new Promise((ok) => { exitDone = ok; setTimeout(ok, 700); wake(); });
    },
    stop,
  };
  // For the tests: what is drawn, and how often.
  Object.assign(canvas, { stage });
  live = true;
  on.ready();
  goal = state.wrist / 8;
  if (opts.opening && !calm && goal !== now) opening = 1e-4;
  wake();
  return api;
}
