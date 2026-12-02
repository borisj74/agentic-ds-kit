"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import NextLink from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge, Button, Kbd, Link, ProgressSteps } from "agentic-ds-kit";
import { readPlaygroundTheme, type PlaygroundTheme } from "@/lib/playground-theme";
import { SHOWCASE_FRAME_PATH, STEPS, stepIndex, type ShowcaseMessage } from "@/lib/showcase/billing-fix";
import { arrowStepsAllowed } from "./keys";
import playground from "../../playground.module.css";
import styles from "./showcase.module.css";
import { DocPage } from "../../_components/DocPage";

const REPO_URL = "https://github.com/borisj74/agentic-ds-kit";

function subscribeRootTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const readServerTheme = (): PlaygroundTheme => "light";

/**
 * The showcase page: a hero, then the flow. The step bar (a labelled nav with ProgressSteps,
 * Back / Next and ← / →) owns the step and keeps it in ?step=; the step itself renders in a frame
 * so each step's own <main> and breakpoints stand alone. The frame's primary buttons and arrow
 * keys post back here, and focus moves to the step heading on every change.
 */
export function ShowcaseView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const index = stepIndex(params.get("step"));
  const step = STEPS[index];
  const mode = useSyncExternalStore(subscribeRootTheme, readPlaygroundTheme, readServerTheme);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const [status, setStatus] = useState("");

  // The frame loads once per mode at the step it opened on; later steps arrive by message, so
  // changing steps never reloads it.
  const [frameStep] = useState(step.slug);
  const src = `${SHOWCASE_FRAME_PATH}?mode=${mode}&step=${frameStep}`;

  const go = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(STEPS.length - 1, next));
      if (clamped === index) return;
      moved.current = true;
      const query = new URLSearchParams(params.toString());
      query.set("step", STEPS[clamped].slug);
      router.replace(`${pathname}?${query.toString()}`, { scroll: false });
    },
    [index, params, pathname, router],
  );

  // Tell the frame, and move focus to the heading after a change (not on first load).
  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "showcase:step", index } satisfies ShowcaseMessage, window.location.origin);
    if (!moved.current) return;
    moved.current = false;
    headingRef.current?.focus();
    setStatus(`Step ${index + 1} of ${STEPS.length}: ${STEPS[index].label}`);
  }, [index]);

  useEffect(() => {
    function onMessage(event: MessageEvent<ShowcaseMessage>) {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === "showcase:next") go(index + 1);
      if (event.data?.type === "showcase:key") go(index + (event.data.key === "ArrowRight" ? 1 : -1));
    }
    function onKey(event: KeyboardEvent) {
      if (!arrowStepsAllowed(event)) return;
      event.preventDefault();
      go(index + (event.key === "ArrowRight" ? 1 : -1));
    }
    window.addEventListener("message", onMessage);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("keydown", onKey);
    };
  }, [go, index]);

  const prev = STEPS[index - 1];
  const next = STEPS[index + 1];

  return (
    <DocPage>
      <article>
        <header className={styles.hero}>
          <div>
            <Badge size="sm" tone="neutral" appearance="soft">
              Showcase
            </Badge>
          </div>
          <h1 className={playground.pageTitle}>Ship the billing fix</h1>
          <p className={playground.pageLead}>A full agent workflow, built only from Nistha components.</p>
          <p className={playground.body}>
            A billing bug at Northwind, from the agent&apos;s plan to a live fix: eight steps, one run, the same people and
            numbers throughout. Every screen is a kit screen, block or component with its public props, and nothing on this
            page adds to the kit.
          </p>
          <div className={styles.heroLinks}>
            <Link href={REPO_URL} external variant="standalone">
              View the repo on GitHub
            </Link>
            <Link href="/screens" linkAs={NextLink} variant="standalone">
              Browse the screens
            </Link>
          </div>
        </header>

        <section className={styles.flow} aria-labelledby="showcase-step-title">
          <div className={styles.stepBar}>
            <ProgressSteps
              ariaLabel="Showcase steps"
              size="sm"
              current={index}
              steps={STEPS.map((item) => ({ id: item.slug, label: item.label }))}
              onStepClick={(target) => go(target)}
            />
            <div className={styles.stepHead}>
              <div>
                <h2 id="showcase-step-title" ref={headingRef} tabIndex={-1} className={styles.stepTitle}>
                  Step {index + 1} of {STEPS.length} · {step.label}
                </h2>
                <p className={styles.stepLead}>{step.lead}</p>
              </div>
              <div className={styles.stepActions}>
                <span id="showcase-prev" className={styles.srOnly}>
                  {prev ? `Goes to step ${index}: ${prev.label}` : ""}
                </span>
                <span id="showcase-next" className={styles.srOnly}>
                  {next ? `Goes to step ${index + 2}: ${next.label}` : ""}
                </span>
                <span className={styles.keys} aria-hidden="true">
                  <Kbd>←</Kbd>
                  <Kbd>→</Kbd>
                </span>
                <Button
                  size="sm"
                  appearance="outline"
                  mode="neutral"
                  iconStart="ArrowLeft"
                  disabled={!prev}
                  aria-keyshortcuts="ArrowLeft"
                  aria-describedby={prev ? "showcase-prev" : undefined}
                  onClick={() => go(index - 1)}
                >
                  Back
                </Button>
                <Button
                  size="sm"
                  appearance="outline"
                  mode="neutral"
                  iconEnd="ArrowRight"
                  disabled={!next}
                  aria-keyshortcuts="ArrowRight"
                  aria-describedby={next ? "showcase-next" : undefined}
                  onClick={() => go(index + 1)}
                >
                  Next
                </Button>
                <Button
                  size="sm"
                  appearance="ghost"
                  mode="neutral"
                  iconStart="Maximize2"
                  ariaLabel="Open this step full screen"
                  onClick={() => window.open(`${SHOWCASE_FRAME_PATH}?mode=${mode}&step=${step.slug}`, "_blank", "noopener")}
                />
              </div>
            </div>
            <ul className={styles.builtWith} aria-label={`Built with, step ${index + 1}`}>
              <li className={styles.builtWithLabel} aria-hidden="true">
                Built with
              </li>
              {step.builtWith.map((doc) => (
                <li key={doc.href}>
                  <Link href={doc.href} linkAs={NextLink}>
                    {doc.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <iframe
            key={mode}
            ref={frameRef}
            className={styles.frame}
            src={src}
            title={`Ship the billing fix, step ${index + 1}: ${step.label}`}
            onLoad={() =>
              frameRef.current?.contentWindow?.postMessage({ type: "showcase:step", index } satisfies ShowcaseMessage, window.location.origin)
            }
          />
          <p role="status" className={styles.srOnly}>
            {status}
          </p>
        </section>
      </article>
    </DocPage>
  );
}
