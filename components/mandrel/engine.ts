import { LOOKS, METAL, PEARL } from "./looks";
import type { BeadId } from "@/lib/beads";
import { BALL_VS, beadFS, BINS, CELLS, CORD_FS, CORD_VS, discVS, FLOATS, MANDREL_VS, mandrelFS, RATIO } from "./shaders";

// WebGL2 renderer for strung beads on a jeweller's oval mandrel. No library. Units are millimetres:
// the mandrel lies along x, y is up, and its size at x follows the inch scale, 60 mm per inch of wrist.
const INCH = 25.4, PER_INCH = 60;
/** Strands the stage can hold. Every buffer and texture below is sized from it. */
export const ROWS = 7;
const MAX_BEADS = 220; // one strand of 1 mm discs for the largest wrist, with room for the run-up
const COLS = 110, JOIN = 2.15, TAIL = 44;
/** Perimeter of the mandrel's oval when its half height is 1. */
const PERIM = (() => { const h = ((RATIO - 1) / (RATIO + 1)) ** 2; return Math.PI * (RATIO + 1) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h))); })();

export const wristX = (inches: number) => (inches - 6) * PER_INCH;
const M0 = wristX(4.55), M1 = wristX(7.45);
/** Half height of the mandrel at x. Beyond the scale both ends run out into a plain shaft. */
function half(x: number) {
  const w = 6 + x / PER_INCH, a = w - 4.6, low = 4.6 + (a + Math.sqrt(a * a + 0.12)) / 2, b = 9 - low;
  return ((9 - (b + Math.sqrt(b * b + 0.2)) / 2) * INCH) / PERIM;
}

/** What the renderer draws: one strand and where its beads are right now. */
export interface Strand {
  key: string;
  /** Length of cord one bead takes, and its radius. They differ for flat discs. */
  pitch: number;
  r: number;
  disc?: boolean;
  letter?: string;
  beads: BeadId[];
  /** Metal change: the old pattern, and how far the new one has travelled round, 0 to 1. */
  from?: BeadId[];
  mix: number;
  /** Beads the loop is sized for. Fractional while it grows. */
  n: number;
  /** Per bead, 0 waiting below, 1 in place. */
  on: Float32Array;
  /** 0 to 1: the share of its own width it takes on the mandrel, so neighbours can make room. */
  w: number;
  dx: number;
  stretch: number;
}
export const newOn = () => new Float32Array(MAX_BEADS);

type V3 = [number, number, number];
/** A camera, set up for a picture of w by h. Other shapes are cropped like CSS `object-fit: cover`. */
export interface Shot { w: number; h: number; mm: number; target: V3; yaw: number; pitch: number; sx: number; sy: number; px: number; py: number }
export const blend = (a: Shot, b: Shot, k: number): Shot => {
  const l = (x: number, y: number) => x + (y - x) * k;
  return { ...a, mm: l(a.mm, b.mm), target: a.target.map((v, i) => l(v, b.target[i])) as V3, yaw: l(a.yaw, b.yaw), pitch: l(a.pitch, b.pitch), sx: l(a.sx, b.sx), sy: l(a.sy, b.sy) };
};

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };

/** View-projection matrix and camera position for a shot drawn on a surface of the given shape. */
export function camera(s: Shot, aspect: number, lens = 0.3) {
  const a0 = s.w / s.h, f = 1 / Math.tan(lens / 2), dist = ((s.mm / 2) * f) / a0;
  const d: V3 = [Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch)];
  const cam = s.target.map((t, i) => t + d[i] * dist) as V3, X = unit(cross([0, 1, 0], d)), Y = cross(d, X);
  const near = Math.max(8, dist - 170), far = dist + 1400;
  const kx = aspect > a0 ? 1 : a0 / aspect, ky = aspect > a0 ? aspect / a0 : 1, ox = (1 - kx) * (2 * s.px - 1), oy = -(1 - ky) * (2 * s.py - 1);
  const vp = new Float32Array(16);
  const row = (r: number, v: V3, w: number) => { for (let i = 0; i < 3; i++) vp[i * 4 + r] = v[i]; vp[12 + r] = w; };
  const w: V3 = [-d[0], -d[1], -d[2]], w3 = dot(d, cam); // clip w is the distance in front of the camera
  const mixRow = (r: number, axis: V3, k: number, shift: number) => row(r, axis.map((v, i) => v * k + w[i] * shift) as V3, -dot(axis, cam) * k + w3 * shift);
  mixRow(0, X, (f / a0) * kx, -s.sx * kx + ox);
  mixRow(1, Y, f * ky, -s.sy * ky + oy);
  mixRow(2, d, (-(far + near)) / (far - near), 0);
  vp[14] -= (2 * far * near) / (far - near);
  row(3, w, w3);
  return { vp, cam };
}

// The unit oval by arc length, from the join (front, below the middle), as a table for cheap lookups.
const OVAL = (() => {
  const N = 2048, raw: number[][] = [];
  let len = 0;
  for (let i = 0; i <= N; i++) {
    const t = JOIN + (i / N) * 2 * Math.PI, y = Math.cos(t), z = RATIO * Math.sin(t);
    if (i) len += Math.hypot(y - raw[i - 1][1], z - raw[i - 1][2]);
    raw.push([len, y, z]);
  }
  const T = 1024, out = new Float32Array((T + 1) * 2);
  for (let i = 0, j = 0; i <= T; i++) {
    const at = (i / T) * len;
    while (j < N - 1 && raw[j + 1][0] < at) j++;
    const k = (at - raw[j][0]) / (raw[j + 1][0] - raw[j][0]);
    out[i * 2] = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * k;
    out[i * 2 + 1] = raw[j][2] + (raw[j + 1][2] - raw[j][2]) * k;
  }
  return out;
})();
let oy = 0, oz = 0;
function oval(f: number) {
  const x = Math.min(0.99999, Math.max(0, f >= 1 ? f - 1 : f)) * 1024, i = x | 0, k = x - i;
  oy = OVAL[i * 2] + (OVAL[i * 2 + 2] - OVAL[i * 2]) * k;
  oz = OVAL[i * 2 + 1] + (OVAL[i * 2 + 3] - OVAL[i * 2 + 1]) * k;
}

/** Colour squeezed into one float for the neighbours' reflections. Negative means "not metal". */
const pack = (c: ArrayLike<number>, o: number, metal: boolean) => {
  const q = (v: number) => Math.min(255, Math.sqrt(v) * 255) | 0;
  const v = q(c[o]) * 65536 + q(c[o + 1]) * 256 + q(c[o + 2]);
  return metal ? v : -v;
};

export type Gl = WebGL2RenderingContext;
export interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

/** Small helpers shared with the still pictures. */
export function kit(gl: Gl) {
  const wide = gl.getExtension("KHR_parallel_shader_compile");
  const programs: Program[] = [];
  return {
    program(vs: string, fs: string): Program {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      const out: Program = { p, u: {} };
      programs.push(out);
      return out;
    },
    /** True once every program is compiled; asks without blocking where the browser can. */
    ready() {
      if (wide && !gl.isContextLost() && programs.some(({ p }) => !gl.getProgramParameter(p, wide.COMPLETION_STATUS_KHR))) return false;
      for (const prog of programs) {
        if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS)) {
          const logs = gl.getAttachedShaders(prog.p)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
          throw new Error(`Stage shaders: ${logs || gl.getProgramInfoLog(prog.p)}`);
        }
        const n = gl.getProgramParameter(prog.p, gl.ACTIVE_UNIFORMS) as number;
        for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(prog.p, i)!; prog.u[name] = gl.getUniformLocation(prog.p, name); }
      }
      return true;
    },
    buffer(data: AllowSharedBufferSource | number, target: number = gl.ARRAY_BUFFER) {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      if (typeof data === "number") gl.bufferData(target, data, gl.DYNAMIC_DRAW);
      else gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    },
    attr(loc: number, size: number, stride: number, offset: number, divisor = 0) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(loc, divisor);
    },
    texture(unit: number, filter: number) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    },
  };
}
type Kit = ReturnType<typeof kit>;

/** Beads of one shape, drawn as instances of a small mesh. */
export function beadBatch(gl: Gl, k: Kit, max: number, disc: boolean) {
  const v: number[] = [], idx: number[] = [], SEG = disc ? 36 : 44;
  // Rings from the middle outwards: [along the axis, radius, normal along the axis, normal outwards].
  const rings = disc
    ? [[1, 0.001, 1, 0], [1, 0.86, 1, 0], [0.9, 0.95, 0.75, 0.66], [0.55, 1, 0.12, 0.99], [-0.55, 1, -0.12, 0.99], [-0.9, 0.95, -0.75, 0.66], [-1, 0.86, -1, 0], [-1, 0.001, -1, 0]]
    : [0.001, 0.2, 0.4, 0.6, 0.8, 1].map((e) => [Math.cos((e * Math.PI) / 2), Math.sin((e * Math.PI) / 2), 0, 0]);
  rings.forEach(([a, r, na, nr], j) => {
    for (let s = 0; s < SEG; s++) {
      const c = Math.cos((s / SEG) * 2 * Math.PI), n = Math.sin((s / SEG) * 2 * Math.PI);
      if (disc) v.push(a, r * c, r * n, na, nr * c, nr * n);
      else v.push(r * c, r * n, a, 0, 0, 0);
      if (j) { const p = (j - 1) * SEG + s, q = (j - 1) * SEG + ((s + 1) % SEG); idx.push(p, p + SEG, q, q, p + SEG, q + SEG); }
    }
  });
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  k.buffer(new Float32Array(v));
  k.attr(0, 3, 24, 0);
  k.attr(1, 3, 24, 12);
  k.buffer(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER);
  const data = new Float32Array(max * FLOATS), buf = k.buffer(data.byteLength);
  for (let i = 0; i < FLOATS / 4; i++) k.attr(2 + i, 4, FLOATS * 4, i * 16, 1);
  gl.bindVertexArray(null);
  return {
    data,
    draw(n: number) {
      if (!n) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * FLOATS);
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, n);
    },
  };
}

/** Placed beads of all strands, ready to be written out with their neighbours. */
export function beadList(max: number) {
  const pos = new Float32Array(max * 4), col = new Float32Array(max * 4), axis = new Float32Array(max * 4), seed = new Float32Array(max), packed = new Float32Array(max), link = new Int32Array(max * 4);
  return {
    n: 0, pos, col, axis, link, seed,
    add(x: number, y: number, z: number, r: number, id: BeadId, i: number) {
      const k = this.n++, look = LOOKS[id], c = look.shades[(i * 7 + 3) % look.shades.length];
      seed[k] = (Math.sin(i * 78.233 + r) * 43758.5453) % 1;
      seed[k] -= Math.floor(seed[k]);
      pos[k * 4] = x; pos[k * 4 + 1] = y; pos[k * 4 + 2] = z;
      pos[k * 4 + 3] = look.kind === PEARL ? r * (0.965 + 0.05 * seed[k]) : r;
      col[k * 4] = c[0]; col[k * 4 + 1] = c[1]; col[k * 4 + 2] = c[2]; col[k * 4 + 3] = look.kind;
      link[k * 4] = link[k * 4 + 1] = link[k * 4 + 2] = link[k * 4 + 3] = -1;
      axis[k * 4 + 3] = 0;
      return k;
    },
    /** Writes the beads whose shape matches into a batch and returns how many. */
    write(out: Float32Array, disc: boolean) {
      for (let k = 0; k < this.n; k++) packed[k] = pack(col, k * 4, col[k * 4 + 3] === METAL);
      let m = 0;
      for (let k = 0; k < this.n; k++) {
        if (axis[k * 4 + 3] > 0 !== disc) continue;
        const o = m++ * FLOATS;
        for (let c = 0; c < 4; c++) {
          out[o + c] = pos[k * 4 + c];
          for (let s = 0; s < 4; s++) { const l = link[k * 4 + s]; out[o + 4 + s * 4 + c] = l < 0 ? 0 : pos[l * 4 + c]; }
          out[o + 20 + c] = col[k * 4 + c];
          out[o + 24 + c] = axis[k * 4 + c];
          const l = link[k * 4 + c];
          out[o + 28 + c] = l < 0 ? 1 : packed[l];
        }
        out[o + 23] += Math.min(0.99, seed[k]);
      }
      return m;
    },
  };
}

/** Marks a bead as the letter disc of cell `cell`: polished metal has no grain, so its seed is free to say which. */
export const coinSeed = (cell: number) => (cell + 0.5) / CELLS;
/** The engraved letters as soft masks, side by side: every strand has its own. */
export function letterTexture(gl: Gl, k: Kit, unit: number, font: string) {
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
  c.width = 256 * CELLS;
  c.height = 256;
  const tex = k.texture(unit, gl.LINEAR_MIPMAP_LINEAR);
  let shown: string | null = null;
  return (letters: string[]) => {
    if (letters.join() === shown) return;
    shown = letters.join();
    g.fillStyle = "#000";
    g.fillRect(0, 0, c.width, 256);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.font = `160px ${font}`;
    g.filter = "blur(1.5px)";
    letters.forEach((letter, i) => {
      const box = g.measureText(letter);
      g.fillText(letter, i * 256 + 128, 128 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
    });
    g.filter = "none";
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
}

export const LACQUER: V3 = [0.0035, 0.021, 0.0165];

export interface StageState { slide: number; tilt: number; light: number; shot: Shot }

export function createStage(canvas: HTMLCanvasElement, font: string) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const k = kit(gl);
  const ball = k.program(BALL_VS, beadFS()), disc = k.program(discVS(), beadFS({ disc: true })), man = k.program(MANDREL_VS, mandrelFS(M0, M1)), cord = k.program(CORD_VS, CORD_FS);
  const max = ROWS * MAX_BEADS, list = beadList(max), balls = beadBatch(gl, k, max, false), discs = beadBatch(gl, k, max, true);

  const cv = new Float32Array(ROWS * COLS * 2 * 7), cordVao = gl.createVertexArray();
  gl.bindVertexArray(cordVao);
  const cordBuf = k.buffer(cv.byteLength);
  k.attr(0, 3, 28, 0);
  k.attr(1, 4, 28, 12);

  // The mandrel itself, finer in the middle where it is seen.
  const NX = 120, NT = 96, mv: number[] = [], mi: number[] = [];
  for (let i = 0; i <= NX; i++) {
    const u = (i / NX) * 2 - 1, x = 220 * u + 880 * u * u * u, b = half(x), s = (half(x + 0.05) - half(x - 0.05)) / 0.1;
    for (let j = 0; j <= NT; j++) {
      const t = -Math.PI + (j / NT) * 2 * Math.PI, c = Math.cos(t), z = Math.sin(t);
      mv.push(x, b * c, RATIO * b * z, ...unit([-s, c, z / RATIO]), t);
      if (i < NX && j < NT) { const a = i * (NT + 1) + j, e = a + NT + 1; mi.push(a, a + 1, e, a + 1, e + 1, e); }
    }
  }
  const manVao = gl.createVertexArray();
  gl.bindVertexArray(manVao);
  k.buffer(new Float32Array(mv));
  k.attr(0, 3, 28, 0);
  k.attr(1, 4, 28, 12);
  k.buffer(new Uint16Array(mi), gl.ELEMENT_ARRAY_BUFFER);
  gl.bindVertexArray(null);

  // Gold inlay: the inch scale, drawn once in the site's own type.
  {
    const c = document.createElement("canvas"), g = c.getContext("2d")!, mm = 4096 / (M1 - M0);
    c.width = 4096;
    c.height = 512;
    g.fillRect(0, 0, 4096, 512);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.font = `${9.6 * mm}px ${font}`;
    for (let e = 38; e <= 58; e++) {
      const x = (wristX(e / 8) - M0) * mm, long = e % 4 === 0;
      g.fillRect(x - 0.2 * mm, 60, 0.4 * mm, long ? 124 : 50);
      if (!long) continue;
      g.save();
      g.translate(x - 7.2 * mm, 300);
      g.scale(1, 16.8 / mm);
      g.fillText(`${e >> 3}${e % 8 ? "½" : ""}`, 0, 0);
      g.restore();
    }
    k.texture(1, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    const af = gl.getExtension("EXT_texture_filter_anisotropic");
    if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  const engrave = letterTexture(gl, k, 2, font);
  k.texture(0, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, BINS, ROWS * 2);
  const ring = new Float32Array(BINS * ROWS * 2 * 4);

  // Bead index per strand and slot, so the strand beside it can find its nearest neighbour.
  const slots = new Int32Array(ROWS * MAX_BEADS), corded = new Uint8Array(ROWS), seat = new Uint8Array(max), L = new Float32Array(ROWS), owner: string[] = [];
  let last: { vp: Float32Array } | null = null;

  function build(strands: Strand[], s: StageState) {
    list.n = 0;
    slots.fill(-1);
    ring.fill(0);
    owner.length = 0;
    let off = -strands.reduce((a, q) => a + (q.r * 2 + 0.35) * q.w, 0) / 2;
    strands.forEach((q, row) => {
      const { r, pitch: d } = q, grow = 1 + q.stretch * 0.14, len = q.n * d * grow, loop = len / PERIM;
      const x0 = off + ((r * 2 + 0.35) * q.w) / 2 + q.dx;
      off += (r * 2 + 0.35) * q.w;
      const top = half(s.slide + x0) + r, yc = top - loop;
      L[row] = len;
      let px = 0, py = 0, pz = 0;
      // u is the distance along the cord from the join; below zero is the loose tail the beads arrive on.
      const place = (u: number) => {
        oval(Math.max(0, u) / len);
        py = oy * loop + yc;
        pz = oz * loop;
        if (u < 0) { py += u * 0.93; pz += r * 1.1 * Math.min(1, -u / d) - u * 0.12; }
        px = x0 + Math.max(0, top - py) * s.tilt;
      };
      const first = list.n, count = Math.ceil(q.n + 6), cell = strands.slice(0, row).filter((x) => x.letter !== undefined).length;
      let seated = 0, loose = false;
      for (let i = 0; i < count && i < MAX_BEADS; i++) {
        const on = q.on[i];
        if (on <= 0.001) continue;
        if (q.letter !== undefined && (i === 7 || i === 9)) { seated++; continue; } // the letter disc takes three beads' room
        const rest = len - (0.5 + i) * d * grow, u = rest - (1 - on) * (rest + TAIL + 2);
        if (u < -TAIL) continue;
        place(u);
        const coin = q.letter !== undefined && i === 8;
        const far = Math.min(i + 2, Math.max(0, q.n - i + 2)) / (q.n / 2); // distance round the strand from its front
        const pat = q.from && q.mix < 1 && q.mix * 1.25 < far ? q.from : q.beads;
        const b = list.add(px, py, pz, (coin ? 4 : r) * Math.min(1, (u + TAIL) / 9), pat[i % pat.length], i);
        owner[b] = q.key;
        slots[row * MAX_BEADS + i] = b;
        const e = 0.4, ax = px, ay = py, az = pz;
        place(u + e);
        const t = unit([px - ax, py - ay, pz - az]);
        if (coin) { // it lies flat against the wrist, its face outwards
          list.seed[b] = coinSeed(cell);
          const face = unit(cross([1, 0, 0], t));
          if (dot(face, [0, ay, az]) < 0) face.forEach((v, c) => (face[c] = -v));
          list.pos[b * 4 + 1] += face[1] * 0.3; list.pos[b * 4 + 2] += face[2] * 0.3;
          list.axis.set([...face, 0.55], b * 4);
        } else list.axis.set([...t, q.disc ? d * 0.47 : 0], b * 4);
        seat[b] = u > -r ? 1 : 0;
        if (seat[b]) seated++; else loose = true;
      }
      const m = list.n - first;
      for (let i = 0; i < m; i++) { list.link[(first + i) * 4] = first + ((i + m - 1) % m); list.link[(first + i) * 4 + 1] = first + ((i + 1) % m); }
      const tail = loose || q.n - seated > 0.4 ? TAIL : 0; // the loose end hangs only while beads are on their way
      corded[row] = m && (tail || q.stretch > 0.01) ? 1 : 0;
      if (corded[row]) {
        let ox = 0, oy2 = 0, oz2 = 0;
        for (let i = 0; i < COLS; i++) {
          place(-tail + ((len + tail) * i) / (COLS - 1) - (i === COLS - 1 ? 0.01 : 0));
          const o = (row * COLS + i) * 14;
          for (const side of [0, 7]) { cv[o + side] = px; cv[o + side + 1] = py; cv[o + side + 2] = pz; cv[o + side + 6] = side ? 1 : -1; if (i) { cv[o + side + 3] = px - ox; cv[o + side + 4] = py - oy2; cv[o + side + 5] = pz - oz2; } }
          if (i === 1) for (let c = 3; c < 6; c++) cv[o - 14 + c] = cv[o - 7 + c] = cv[o + c];
          ox = px; oy2 = py; oz2 = pz;
        }
      }
      // The same beads by angle, for the shadow and the reflection in the lacquer.
      for (let i = 0; i < BINS; i++) ring[(row * 2 * BINS + i) * 4] = x0;
      const { pos, col } = list, turn = (b: number) => (Math.atan2(pos[b * 4 + 2], pos[b * 4 + 1]) / (2 * Math.PI) + 1) % 1;
      let before = m ? turn(first + m - 1) : 0, here = m ? turn(first) : 0;
      for (let i = 0; i < m; i++) {
        const b = first + i, next = turn(first + ((i + 1) % m)), gap = (a: number) => Math.min((((a - here) % 1) + 1) % 1, (((here - a) % 1) + 1) % 1, (d * 1.2) / len);
        if (seat[b]) {
          const g0 = gap(before) / 1.9 + 0.5 / BINS, g1 = gap(next) / 1.9 + 0.5 / BINS, w = Math.max(g0, g1);
          for (let c = Math.floor((here - w) * BINS); c <= (here + w) * BINS; c++) {
            const o = (row * 2 * BINS + ((c + BINS) % BINS)) * 4;
            for (let v = 0; v < 4; v++) { ring[o + v] = pos[b * 4 + v]; ring[o + BINS * 4 + v] = col[b * 4 + v]; }
          }
        }
        before = here;
        here = next;
      }
    });
    // Nearest bead of the strands on either side, by the share of the way round.
    strands.forEach((q, row) => {
      for (const side of [-1, 1]) {
        const o = strands[row + side];
        if (!o || o.w < 0.9 || Math.abs(o.dx - q.dx) > 1) continue;
        const reach = L[row + side], g = 1 + o.stretch * 0.14;
        for (let i = 0; i < MAX_BEADS && i < q.n + 1; i++) {
          const b = slots[row * MAX_BEADS + i];
          if (b < 0) continue;
          const share = ((0.5 + i) * q.pitch * (1 + q.stretch * 0.14)) / L[row], j = Math.round((share * reach) / (o.pitch * g) - 0.5);
          const hit = j >= 0 && j < MAX_BEADS ? slots[(row + side) * MAX_BEADS + j] : -1;
          list.link[b * 4 + (side < 0 ? 2 : 3)] = hit;
        }
      }
    });
  }

  return {
    gl,
    ready: k.ready,
    /** Frames drawn so far. Tests use it to prove that a resting stage draws nothing. */
    drawn: 0,
    draw(strands: Strand[], s: StageState) {
      this.drawn++;
      const W = canvas.width, H = canvas.height, { vp, cam } = camera(s.shot, W / H);
      last = { vp };
      build(strands, s);
      engrave(strands.flatMap((q) => q.letter ?? []));
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      const use = ({ p, u }: Program) => { gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uCam, cam); if (u.uLight) gl.uniform1f(u.uLight, s.light); if (u.uLac) gl.uniform3fv(u.uLac, LACQUER); };
      const here = half(s.slide), slope = (half(s.slide + 6) - half(s.slide - 6)) / 12;
      for (const [prog, batch, flat] of [[ball, balls, false], [disc, discs, true]] as const) {
        const n = list.write(batch.data, flat);
        if (!n) continue;
        use(prog);
        gl.uniform2f(prog.u.uB, here, slope);
        if (prog.u.uInk) gl.uniform1i(prog.u.uInk, 2);
        batch.draw(n);
      }
      if (corded.some((c, i) => c && i < strands.length)) {
        use(cord);
        gl.bindVertexArray(cordVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, cordBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, cv);
        strands.forEach((_, i) => corded[i] && gl.drawArrays(gl.TRIANGLE_STRIP, i * COLS * 2, COLS * 2));
      }
      use(man);
      if (strands.length) { gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BINS, strands.length * 2, gl.RGBA, gl.FLOAT, ring); }
      gl.uniform1i(man.u.uRing, 0);
      gl.uniform1i(man.u.uMark, 1);
      gl.uniform1i(man.u.uRows, strands.length);
      gl.uniform1f(man.u.uSlide, s.slide);
      gl.bindVertexArray(manVao);
      gl.drawElements(gl.TRIANGLES, mi.length, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
    },
    /** Where a point lands on the canvas, in CSS pixels. */
    project(x: number, y: number, z: number): [number, number] {
      const m = last!.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15], at = (r: number) => (m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]) / w;
      return [((at(0) + 1) / 2) * canvas.clientWidth, ((1 - at(1)) / 2) * canvas.clientHeight];
    },
    /** Every bead as last drawn: strand, centre and radius in CSS pixels. */
    beads() {
      return Array.from({ length: list.n }, (_, i) => {
        const [x, y, z, r] = list.pos.subarray(i * 4, i * 4 + 4), c = this.project(x, y, z);
        return { key: owner[i], x: c[0], y: c[1], r: Math.abs(this.project(x, y + r, z)[1] - c[1]), front: z > 0 };
      });
    },
    free: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
export type StageEngine = NonNullable<ReturnType<typeof createStage>>;
