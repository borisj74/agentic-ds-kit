"use client";

import { useState } from "react";
import { ReviewQueueScreen } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_USER } from "./demoUser";

/** Default opens the first item (ready to approve); Blocked opens Globex, whose PO was not found. */
const OPEN: Partial<Record<ScreenState, string>> = { blocked: "inv-7731" };

/** The live Review queue screen with its sample data, in one of its page states. */
export function ReviewQueueDemo({ state }: { state: ScreenState }) {
  const [open, setOpen] = useState<string | undefined>(OPEN[state]);
  return (
    <ReviewQueueScreen
      user={DEMO_USER}
      key={state}
      selectedId={open}
      onSelect={setOpen}
      loading={state === "loading"}
      empty={state === "empty"}
      onApprove={() => undefined}
      onReject={() => undefined}
      onReassign={() => undefined}
      onApproveBulk={() => undefined}
      onFieldChange={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
