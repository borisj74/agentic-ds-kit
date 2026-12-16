import { useEffect, useRef } from "react";
import { useMediaQuery } from "./useMediaQuery";

/** A point on a connector, in the overlay's px. */
export type TravelPoint = readonly [number, number];

/** The dot's pace along a connector, in px per second. */
export const TRAVEL_SPEED = 170;
/** Shortest and longest trip, in ms: short hops stay calm, long paths stay quick. */
export const TRAVEL_MIN_MS = 1800;
export const TRAVEL_MAX_MS = 3400;
/**
 * A fixed trip for a live loop that should read as a steady pulse rather than a pace (RunLanes'
 * handoff into running work). No motion token is this long, so the value lives here.
 */
export const TRAVEL_LIVE_MS = 1800;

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

/** A duration token's value on `node` in ms (tokens are "160ms"; seconds are turned into ms). */
export function msOf(node: Element, name: string): number {
  const raw = getComputedStyle(node).getPropertyValue(name).trim();
  const value = parseFloat(raw);
  if (Number.isNaN(value)) return 0;
  return raw.endsWith("ms") ? value : raw.endsWith("s") ? value * 1000 : value;
}

export interface TravelOptions {
  /**
   * One trip that lands, instead of a loop. The trip plays once per `playKey`; a new path with the
   * same key (a resize) does not replay it.
   */
  once?: boolean;
  /** Changes when the trip should play again (e.g. the target's status). Only read with `once`. */
  playKey?: string;
  /** Wait this many ms before the first trip, so dots don't move in step. */
  delay?: number;
  /** Trip time in ms. Default: from the path's length (travelDuration). */
  duration?: number;
  /** A loop rests this many ms, hidden, between trips. Default 0 (the next trip starts at once). Ignored with `once`. */
  hold?: number;
  /** A one-off trip is about to wait and travel (e.g. hide the mark it will land on). */
  onStart?: () => void;
  /** A one-off trip landed. */
  onLand?: () => void;
  /** A one-off trip stopped before it landed (unmounted, or a new key). */
  onStop?: () => void;
}

/**
 * Moves a dot along `points` with the Web Animations API: transform and opacity only, eased with
 * --motion-ease-in-out. By default it loops, and a new path restarts the trip; with `hold` each trip
 * is eased on its own and the dot rests hidden between trips. With `once` it makes one trip per
 * `playKey` and lands. Under reduced motion it does nothing, and no callback runs. Unmounting, or a
 * new path or key, cancels the animation and any pending rest.
 */
export function useTravel<T extends Element>(points: readonly TravelPoint[] | null, options: TravelOptions = {}) {
  const ref = useRef<T>(null);
  const latest = useRef({ points, options });
  useEffect(() => {
    latest.current = { points, options };
  });
  const shape = points ? points.map((point) => `${Math.round(point[0])},${Math.round(point[1])}`).join(" ") : "";
  const key = options.once ? `once:${options.playKey ?? ""}:${points ? "on" : "off"}` : `loop:${shape}`;
  useEffect(() => {
    const node = ref.current;
    const { points: route, options: opts } = latest.current;
    if (!node || !route || typeof node.animate !== "function") return undefined;
    if (window.matchMedia?.(REDUCED_MOTION_QUERY).matches) return undefined;
    const frames = travelKeyframes(route);
    if (!frames.length) return undefined;
    let landed = false;
    let rest: ReturnType<typeof setTimeout> | undefined;
    if (opts.once) opts.onStart?.();
    // A loop with a rest plays one trip at a time, so the easing covers the trip and not the rest.
    const resting = !opts.once && (opts.hold ?? 0) > 0;
    const animation = node.animate(frames, {
      duration: opts.duration ?? travelDuration(travelLength(route)),
      delay: opts.delay ?? 0,
      easing: tokenOf(node, "--motion-ease-in-out", "ease-in-out"),
      iterations: opts.once || resting ? 1 : Infinity,
    });
    if (resting) {
      animation.onfinish = () => {
        rest = setTimeout(() => {
          // The start delay only staggers the first trip.
          animation.effect?.updateTiming({ delay: 0 });
          animation.play();
        }, opts.hold);
      };
    }
    if (opts.once) {
      animation.finished.then(
        () => {
          landed = true;
          latest.current.options.onLand?.();
        },
        () => undefined,
      );
    }
    return () => {
      clearTimeout(rest);
      animation.onfinish = null;
      animation.cancel();
      if (opts.once && !landed) latest.current.options.onStop?.();
    };
    // key stands for the path (loop) or the play key (once): see TravelOptions.
  }, [key]);
  return ref;
}

/** A soft dot (an SVG circle) travelling `points`. Render it inside an aria-hidden svg overlay. */
export function TravelDot({ points, className, ...options }: { points: readonly TravelPoint[]; className?: string } & TravelOptions) {
  const ref = useTravel<SVGCircleElement>(points, options);
  return <circle ref={ref} className={className} cx={0} cy={0} r={3} />;
}
