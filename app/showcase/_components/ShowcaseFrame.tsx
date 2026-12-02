"use client";

import { useEffect, useState } from "react";
import { DEFAULT_THEME, readStoredTheme, type ThemeState } from "@/lib/theme-playground";
import { STEPS, stepIndex, type ShowcaseMessage } from "@/lib/showcase/billing-fix";
import { ThemeScope } from "../../_components/ThemeScope";
import { arrowStepsAllowed } from "./keys";
import { ShowcaseStepView } from "./ShowcaseSteps";
import frame from "../../_components/BlockFrame.module.css";
import playground from "../../playground.module.css";

function post(message: ShowcaseMessage) {
  window.parent.postMessage(message, window.location.origin);
}

/**
 * One step of the flow alone in the viewport: the docs page's iframe and "Open full screen". No
 * <main> here; each step renders its own. In the docs page the step bar owns the step: primary
 * buttons and ← / → post to it, and it posts the step back. Opened on its own, it moves itself.
 */
export function ShowcaseFrame({ step, mode }: { step?: string; mode?: string }) {
  const [index, setIndex] = useState(() => stepIndex(step));
  const [stored, setStored] = useState<ThemeState | null>(null);

  useEffect(() => {
    const read = () => setStored(readStoredTheme());
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);

  const base = stored ?? DEFAULT_THEME;
  const theme: ThemeState = mode === "dark" || mode === "light" ? { ...base, mode } : base;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme.mode);
  }, [theme.mode]);

  const embedded = typeof window !== "undefined" && window.parent !== window;

  function go(next: number) {
    const clamped = Math.max(0, Math.min(STEPS.length - 1, next));
    setIndex(clamped);
    const url = new URL(window.location.href);
    url.searchParams.set("step", STEPS[clamped].slug);
    window.history.replaceState(null, "", url);
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    function onMessage(event: MessageEvent<ShowcaseMessage>) {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type === "showcase:step") setIndex(event.data.index);
    }
    function onKey(event: KeyboardEvent) {
      if (!arrowStepsAllowed(event)) return;
      event.preventDefault();
      if (window.parent !== window) post({ type: "showcase:key", key: event.key });
      else setIndex((current) => Math.max(0, Math.min(STEPS.length - 1, current + (event.key === "ArrowRight" ? 1 : -1))));
    }
    window.addEventListener("message", onMessage);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function next() {
    if (embedded) post({ type: "showcase:next" });
    else go(index + 1);
  }

  return (
    <ThemeScope theme={theme} className={`${playground.frameScreen} ${frame.framePad}`}>
      {/* key: each step starts fresh, so Back shows the step as it first was. */}
      <ShowcaseStepView key={index} index={index} onNext={next} />
    </ThemeScope>
  );
}
