import { useEffect, useRef } from "react";
import { useMediaQuery } from "./useMediaQuery";

/** A point on a connector, in the overlay's px. */
export type TravelPoint = readonly [number, number];

/** The dot's pace along a connector, in px per second. */
export const TRAVEL_SPEED = 170;
/** Shortest and longest trip, in ms: short hops stay calm, long paths stay quick. */
export const TRAVEL_MIN_MS = 1800;
export const TRAVEL_MAX_MS = 3400;

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Total length of a polyline. */
export function travelLength(points: readonly TravelPoint[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    total += Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]);
  }
  return total;
}

/** Trip time for a path of `length` px: TRAVEL_SPEED, kept between TRAVEL_MIN_MS and TRAVEL_MAX_MS. */
export function travelDuration(length: number): number {
  return Math.round(Math.min(TRAVEL_MAX_MS, Math.max(TRAVEL_MIN_MS, (length / TRAVEL_SPEED) * 1000)));
}

/**
 * Transform keyframes that move a dot along the polyline at an even pace: each corner's offset is
 * its share of the length. The dot fades in at the start and out on arrival, so the loop has no seam.
 */
export function travelKeyframes(points: readonly TravelPoint[]): Keyframe[] {
  const length = travelLength(points);
  if (points.length < 2 || length === 0) return [];
  let walked = 0;
  const corners: Keyframe[] = points.map((point, index) => {
    if (index > 0) walked += Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]);
    return { offset: walked / length, transform: `translate(${point[0]}px, ${point[1]}px)` };
  });
  // Opacity runs on its own track: in over the first tenth of the trip, out over the last.
  const fades: Keyframe[] = [
    { offset: 0, opacity: 0 },
    { offset: 0.1, opacity: 1 },
    { offset: 0.9, opacity: 1 },
    { offset: 1, opacity: 0 },
  ];
  return [...corners, ...fades].sort((a, b) => (a.offset as number) - (b.offset as number));
}

/** A motion token's value on `node` (e.g. --motion-ease-in-out), or `fallback` when unset. */
export function tokenOf(node: Element, name: string, fallback: string): string {
  return getComputedStyle(node).getPropertyValue(name).trim() || fallback;
}

/** True while the user asks for reduced motion. False on the server, so no dot is in the SSR markup. */
export function useReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION_QUERY);
}

/**
 * Loops a dot along `points` with the Web Animations API: transform and opacity only, eased with
 * --motion-ease-in-out. A new path restarts the trip; no path (or reduced motion) stops it.
 */
export function useTravel<T extends Element>(points: readonly TravelPoint[] | null) {
  const ref = useRef<T>(null);
  const key = points ? points.map((point) => `${Math.round(point[0])},${Math.round(point[1])}`).join(" ") : "";
  useEffect(() => {
    const node = ref.current;
    if (!node || !points || typeof node.animate !== "function") return undefined;
    if (window.matchMedia?.(REDUCED_MOTION_QUERY).matches) return undefined;
    const frames = travelKeyframes(points);
    if (!frames.length) return undefined;
    const animation = node.animate(frames, {
      duration: travelDuration(travelLength(points)),
      easing: tokenOf(node, "--motion-ease-in-out", "ease-in-out"),
      iterations: Infinity,
    });
    return () => animation.cancel();
    // key stands for points: a new array with the same corners keeps the trip going.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return ref;
}

/** A soft dot (an SVG circle) looping along `points`. Render it inside an aria-hidden svg overlay. */
export function TravelDot({ points, className }: { points: readonly TravelPoint[]; className?: string }) {
  const ref = useTravel<SVGCircleElement>(points);
  return <circle ref={ref} className={className} cx={0} cy={0} r={3} />;
}
