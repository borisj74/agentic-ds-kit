"use client";

import { useSyncExternalStore } from "react";
import { Button } from "agentic-ds-kit";
import { NotificationSettingsPattern } from "../../packages/kit/patterns/NotificationSettingsPattern";

/* Below --grid-breakpoint-md the pattern goes narrow; Ask grows to lg (40) with it. */
function narrowQuery(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--grid-breakpoint-md").trim();
  return `(width < ${value || "64rem"})`;
}

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(narrowQuery());
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * notification-settings as a full screen: the settings shell with Notifications current. `view` picks the
 * state: dirty with Slack paused (default), Slack connected, or loading.
 */
export function NotificationSettingsScreen({ view = "default" }: { view?: string }) {
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(narrowQuery()).matches, () => false);
  return (
    <NotificationSettingsPattern
      key={view}
      appHref="#"
      state={view === "loading" ? "loading" : "ready"}
      slack={view === "slack-connected" ? "connected" : "paused"}
      headerActions={
        <Button appearance="outline" mode="neutral" size={narrow ? "lg" : "sm"} iconStart="MessageCircle">
          Ask
        </Button>
      }
    />
  );
}
