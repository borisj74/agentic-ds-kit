"use client";

import { useSyncExternalStore } from "react";
import { Button } from "agentic-ds-kit";
import { AccountSecurityPattern } from "../../packages/kit/patterns/AccountSecurityPattern";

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
 * account-security as a full screen: the settings shell with Profile (Account) or Security current. `view` picks
 * the state: Account with two-factor open, Security, the Turn off two-factor confirm open, or loading.
 */
export function AccountSecurityScreen({ view = "account" }: { view?: string }) {
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(narrowQuery()).matches, () => false);
  return (
    <AccountSecurityPattern
      key={view}
      appHref="#"
      state={view === "loading" ? "loading" : "ready"}
      section={view === "security" ? "security" : undefined}
      defaultTurnOffOpen={view === "turn-off-confirm"}
      headerActions={
        <Button appearance="outline" mode="neutral" size={narrow ? "lg" : "sm"} iconStart="MessageCircle">
          Ask
        </Button>
      }
    />
  );
}
