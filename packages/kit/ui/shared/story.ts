"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useMediaQuery } from "./useMediaQuery";

/**
 * The live-demo layer behind a screen's `simulate` prop. A story is a list of beats; each beat is a
 * patch of the screen's own props, played on a timer through states the screen already has. Internal:
 * screens use it, apps only see `simulate`, `simulatePaused` and `onSimulateEnd`.
 */

/** "live" plays the story; a page state id shows that state's final frame, still. */
export type Simulate<State extends string> = "live" | State;

export interface StoryBeatInput<P> {
  /** Names the beat in tests and docs, e.g. "proposal-docks". */
  id: string;
  /** Milliseconds after the previous beat. The first beat shows at once. */
  after: number;
  /** Props to change from the previous beat. */
  props: Partial<P>;
}

export interface StoryBeat<P> {
  id: string;
  after: number;
  /** Every prop the story has set so far: the previous beats' patches with this one on top. */
  props: Partial<P>;
}

export interface Story<P, State extends string> {
  beats: StoryBeat<P>[];
  /** The still frame for one page state. */
  frame: (state: State) => Partial<P>;
}

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Builds a story: each beat carries the patches before it, so any beat renders on its own. */
export function createStory<P, State extends string>(
  beats: StoryBeatInput<P>[],
  frame: (state: State) => Partial<P>,
): Story<P, State> {
  let props: Partial<P> = {};
  return {
    beats: beats.map((beat) => {
      props = { ...props, ...beat.props };
      return { id: beat.id, after: beat.after, props };
    }),
    frame,
  };
}

/**
 * Text arriving a few words at a time, for a streaming message. Returns the growing text for each
 * step; the last step is the whole text.
 */
export function streamSteps(text: string, wordsPerStep = 3): string[] {
  const words = text.split(" ");
  const steps: string[] = [];
  for (let end = wordsPerStep; end < words.length; end += wordsPerStep) steps.push(words.slice(0, end).join(" "));
  steps.push(text);
  return steps;
}

export interface StoryTimers {
  set: (run: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
  now: () => number;
}

const realTimers: StoryTimers = {
  set: (run, ms) => setTimeout(run, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  now: () => Date.now(),
};

export interface StoryPlayer {
  play: () => void;
  pause: () => void;
  dispose: () => void;
}

/**
 * Steps through beat delays on a timer. Pause keeps the time left on the current wait, so play picks
 * up where it stopped. `onBeat` gets each new index; it stops at the last one.
 */
export function createStoryPlayer(
  delays: number[],
  onBeat: (index: number) => void,
  start = 0,
  timers: StoryTimers = realTimers,
): StoryPlayer {
  let index = start;
  let handle: unknown = null;
  let remaining: number | null = null;
  let startedAt = 0;
  let disposed = false;

  function play() {
    if (disposed || handle !== null || index >= delays.length - 1) return;
    const wait = remaining ?? Math.max(0, delays[index + 1]);
    startedAt = timers.now();
    handle = timers.set(() => {
      handle = null;
      remaining = null;
      index += 1;
      onBeat(index);
      play();
    }, wait);
  }

  function pause() {
    if (handle === null) return;
    timers.clear(handle);
    handle = null;
    const wait = remaining ?? delays[index + 1];
    remaining = Math.max(0, wait - (timers.now() - startedAt));
  }

  function dispose() {
    pause();
    disposed = true;
  }

  return { play, pause, dispose };
}

function subscribeVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

/** True while the tab is in the background: a story waits rather than playing to no one. */
function useDocumentHidden() {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === "hidden",
    () => false,
  );
}

/**
 * The props a story sets for the current moment, or null without `simulate`. "live" starts at the
 * first beat and holds the last; with reduced motion it shows the last beat at once. A state id
 * returns that state's still frame. `onEnd` runs once the last beat shows.
 */
export function useStory<P, State extends string>(
  story: Story<P, State>,
  simulate: Simulate<State> | undefined,
  paused = false,
  onEnd?: () => void,
): Partial<P> | null {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const hidden = useDocumentHidden();
  const live = simulate === "live";
  const last = story.beats.length - 1;
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const playerRef = useRef<StoryPlayer | null>(null);
  const onEndRef = useRef(onEnd);

  useEffect(() => {
    onEndRef.current = onEnd;
  });

  const step = useCallback((next: number) => {
    indexRef.current = next;
    setIndex(next);
  }, []);

  useEffect(() => {
    if (!live || reduced) return;
    const player = createStoryPlayer(
      story.beats.map((beat) => beat.after),
      step,
      indexRef.current,
    );
    playerRef.current = player;
    return () => {
      player.dispose();
      playerRef.current = null;
    };
  }, [live, reduced, story, step]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    if (paused || hidden) player.pause();
    else player.play();
  }, [paused, hidden, live, reduced, story]);

  const shown = reduced ? last : index;

  useEffect(() => {
    if (live && shown === last) onEndRef.current?.();
  }, [live, shown, last]);

  if (simulate === undefined) return null;
  if (!live) return story.frame(simulate);
  return story.beats[shown]?.props ?? null;
}
