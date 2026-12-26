import type { Shot } from "./engine";

/** The two set-ups. The posters are taken from the same places, so poster and live picture line up at any width. */
type Pair = { rest: Shot; near: Shot };
const phone: Shot = { w: 390, h: 380, mm: 84, target: [0, -1.5, 0], yaw: -0.62, pitch: 0.3, sx: 0, sy: 0, px: 0.5, py: 0.5 };
const desk: Shot = { w: 1440, h: 620, mm: 208, target: [0, -2.5, 0], yaw: -0.5, pitch: 0.26, sx: -0.27, sy: 0.12, px: 0.62, py: 0.5 };
export const SHOTS: { phone: Pair; desk: Pair } = {
  phone: { rest: phone, near: { ...phone, mm: 37, target: [-1, 14, 18], pitch: 0.42, sx: 0.2 } },
  desk: { rest: desk, near: { ...desk, mm: 82, target: [-1, 14, 18], pitch: 0.42, sx: -0.12, sy: 0 } },
};
/** Wide screens get the wide set-up. The same number is in the poster's media query. */
export const DESK_FROM = 1024;
