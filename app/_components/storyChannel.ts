/**
 * The screen pages' Play / Pause / Replay talk to the preview iframe over one BroadcastChannel (same
 * origin). Every message carries the run id from the frame URL, so a second tab or an older run ignores it.
 */
export const STORY_CHANNEL = "nistha-screen-story";

export type StoryMessage = { type: "pause"; run: string; paused: boolean } | { type: "end"; run: string };

export function postStory(message: StoryMessage) {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(STORY_CHANNEL);
  channel.postMessage(message);
  channel.close();
}

/** Calls `onMessage` for this run's messages until the returned function runs. */
export function listenStory(run: string, onMessage: (message: StoryMessage) => void) {
  if (typeof BroadcastChannel === "undefined") return () => undefined;
  const channel = new BroadcastChannel(STORY_CHANNEL);
  channel.onmessage = (event: MessageEvent<StoryMessage>) => {
    if (event.data?.run === run) onMessage(event.data);
  };
  return () => channel.close();
}

/** What a screen demo gets while its story plays: hold it, and hear when it ends. */
export interface ScreenDemoLive {
  paused: boolean;
  onEnd: () => void;
}
