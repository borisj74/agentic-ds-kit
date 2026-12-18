"use client";

import { AppShellPattern } from "../../packages/kit/patterns/AppShellPattern";
import { RunDetailPattern, type RunDetailState } from "../../packages/kit/patterns/RunDetailPattern";
import { northwindShell } from "./northwindShell";

const STATE: Record<string, RunDetailState> = {
  failed: "failed",
  running: "running",
  done: "done",
};

/** run-detail as a full screen in the Northwind shell, Home current (Paper p-A-1, 4LD6-0). `view` picks the run's state. */
export function RunDetailScreen({ view = "failed" }: { view?: string }) {
  return (
    <AppShellPattern {...northwindShell("home")}>
      <RunDetailPattern state={STATE[view] ?? "failed"} topBar={false} />
    </AppShellPattern>
  );
}
