/** Every scene draws in this box; the frame scales it to fit. */
export const SCENE_WIDTH = 432;
export const SCENE_HEIGHT = 336;
export const TAU = Math.PI * 2;

export type Point = readonly [x: number, y: number];

/** One decimal is enough at this size, and keeps server and browser markup the same. */
export const fix = (value: number): number => Math.round(value * 10) / 10 || 0;

/** A fixed random series: the same seed and index always give the same number, 0 to 1. */
export function seeded(seed: number): (index: number) => number {
  return (index) => {
    let t = (seed * 7919 + index * 104729 + 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const times = <T,>(count: number, make: (index: number) => T): T[] => Array.from({ length: count }, (_, i) => make(i));

export const polar = (radius: number, angle: number): Point => [radius * Math.cos(angle), radius * Math.sin(angle)];

/** Path data for a circle. */
export const disc = (x: number, y: number, r: number): string =>
  `M${fix(x - r)} ${fix(y)}a${fix(r)} ${fix(r)} 0 1 0 ${fix(2 * r)} 0a${fix(r)} ${fix(r)} 0 1 0 ${fix(-2 * r)} 0`;

/** Path data for a rectangle. */
export const box = (x: number, y: number, w: number, h: number): string =>
  `M${fix(x)} ${fix(y)}h${fix(w)}v${fix(h)}h${fix(-w)}z`;

/** Path data for a line through points. */
export const polyline = (points: readonly Point[]): string =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${fix(x)} ${fix(y)}`).join("");

/** Path data for a clockwise arc around 0,0, shorter than half a turn. */
export const arc = (r: number, from: number, to: number): string => {
  const [x0, y0] = polar(r, from);
  const [x1, y1] = polar(r, to);
  return `M${fix(x0)} ${fix(y0)}A${r} ${r} 0 0 1 ${fix(x1)} ${fix(y1)}`;
};

/** Path data for a tick pointing away from 0,0. */
export const ray = (from: number, to: number, angle: number): string => polyline([polar(from, angle), polar(to, angle)]);

/** Uneven parts of a whole, adding up to 1. The last part is a little over half size. */
export function shares(count: number, random: (index: number) => number): number[] {
  const parts = times(count, (i) => (0.35 + random(i + 1)) * (i === count - 1 ? 0.57 : 1));
  const sum = parts.reduce((total, part) => total + part, 0);
  return parts.map((part) => part / sum);
}
