"use client";

import { useSyncExternalStore } from "react";
import { Button } from "agentic-ds-kit";
import { TeamMembersPattern } from "../../packages/kit/patterns/TeamMembersPattern";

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
 * team-members as a full screen: the settings shell with Team current. `view` picks the state: by role with
 * Tomás Reyes selected, just you, the invite Drawer open, the Remove confirm open, or loading.
 */
export function TeamMembersScreen({ view = "default" }: { view?: string }) {
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(narrowQuery()).matches, () => false);
  return (
    <TeamMembersPattern
      key={view}
      appHref="#"
      state={view === "just-you" ? "just-you" : view === "loading" ? "loading" : "ready"}
      defaultInviteOpen={view === "invite"}
      defaultRemoveId={view === "remove-confirm" ? "lena" : undefined}
      headerActions={
        <Button appearance="outline" mode="neutral" size={narrow ? "lg" : "sm"} iconStart="MessageCircle">
          Ask
        </Button>
      }
    />
  );
}
