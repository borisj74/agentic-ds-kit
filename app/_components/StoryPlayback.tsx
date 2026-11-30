"use client";

import { useEffect } from "react";
import { Button } from "agentic-ds-kit";
import { listenStory, postStory } from "./storyChannel";

export interface StoryRun {
  /** Tells this play apart from the last, in the frame URL and on the story channel. */
  id: string;
  paused: boolean;
  ended: boolean;
}

/** A fresh run id for Play and Replay. */
export function newStoryRun(): StoryRun {
  return { id: Math.random().toString(36).slice(2, 10), paused: false, ended: false };
}

/**
 * Play, Pause / Resume and Replay for a screen's story in the preview toolbar. Ghost Buttons, so the
 * page keeps its one solid primary. Pause holds the story on its beat; the frame says when it ends.
 * With reduced motion the screen shows the story's end at once.
 */
export function StoryPlayback({ run, onRunChange }: { run: StoryRun | null; onRunChange: (run: StoryRun | null) => void }) {
  const id = run?.id;
  useEffect(() => {
    if (!id) return;
    return listenStory(id, (message) => {
      if (message.type === "end") onRunChange({ id, paused: false, ended: true });
    });
  }, [id, onRunChange]);

  if (!run) {
    return (
      <Button appearance="ghost" mode="neutral" size="sm" iconStart="Play" onClick={() => onRunChange(newStoryRun())}>
        Play story
      </Button>
    );
  }

  function togglePause() {
    if (!run) return;
    const paused = !run.paused;
    postStory({ type: "pause", run: run.id, paused });
    onRunChange({ ...run, paused });
  }

  return (
    <>
      {run.ended ? null : (
        <Button appearance="ghost" mode="neutral" size="sm" iconStart={run.paused ? "Play" : "Pause"} onClick={togglePause}>
          {run.paused ? "Resume" : "Pause"}
        </Button>
      )}
      <Button appearance="ghost" mode="neutral" size="sm" iconStart="RotateCcw" onClick={() => onRunChange(newStoryRun())}>
        Replay
      </Button>
    </>
  );
}
