import type { ReactNode } from "react";
import {
  AgentPlan,
  ApprovalCard,
  AutonomyDial,
  CitedAnswer,
  ContextWindow,
  InlineDiff,
  MemoryPanel,
  PermissionRequest,
  RunCost,
  TerminalStream,
  ToolCallCard,
  TraceWaterfall,
} from "agentic-ds-kit";
import previewStyles from "./GalleryPreview.module.css";

/** A preview's frame in the gallery tile. Shared with GalleryPreview. */
export function Stage({
  children,
  variant = "auto",
}: {
  children: ReactNode;
  variant?: "auto" | "wide" | "table" | "panel" | "sidebar";
}) {
  return <div className={previewStyles[variant]}>{children}</div>;
}

const noop = () => undefined;

/**
 * The live previews the home page strip shows, in their own module so the home page loads only
 * these twelve kit parts, not every gallery preview. GalleryPreview renders these ids through here
 * too, so each preview has one source.
 */
export function HomeStripPreview({ id }: { id: string }) {
  switch (id) {
    case "approvalcard":
      return (
        <div className={previewStyles.stack}>
          <ApprovalCard
            status="approved"
            title="Run migration?"
            action={{ kind: "command", command: "npm run db:migrate" }}
            resolvedBy="you"
            resolvedAt="2s ago"
          />
          <ApprovalCard status="denied" title="Delete exports?" action={{ kind: "command", command: "rm -rf ./tmp" }} resolvedBy="you" />
        </div>
      );
    case "toolcallcard":
      return (
        <div className={previewStyles.stack}>
          <ToolCallCard name="read_file" summary="invoice.ts" duration="0.4s" />
          <ToolCallCard name="search_files" summary="3 matches" status="running" duration="1.2s" />
        </div>
      );
    case "agentplan":
      return (
        <Stage variant="wide">
          <AgentPlan
            collapsed
            title="Fix invoice rounding"
            summary="5 steps"
            steps={[{ id: "1", label: "Read invoice module" }]}
          />
        </Stage>
      );
    case "runcost":
      return <RunCost spent={6.4} cap={10} currency="USD" />;
    case "contextwindow":
      return <ContextWindow compact used={104000} limit={200000} />;
    case "permissionrequest":
      return (
        <Stage variant="wide">
          <PermissionRequest
            status="granted"
            scopes={[{ id: "docs", resource: "~/acme/docs", access: "read" }]}
            resolvedNote="until 17 Nov"
          />
        </Stage>
      );
    case "terminalstream":
      return (
        <Stage variant="wide">
          <TerminalStream
            commands={[
              { id: "a", command: "npm ci", status: "done", duration: "4.1s" },
              { id: "b", command: "npm test", status: "failed", exitCode: 1, duration: "1.9s", output: ["✗ src/billing/refund.test.ts (5 tests | 1 failed)", "  → expected 41.67 to be 41.66"] },
            ]}
          />
        </Stage>
      );
    case "inlinediff":
      return (
        <Stage variant="wide">
          <InlineDiff
            title="Proposed edit"
            lines={[
              { type: "remove", text: "return subtotal;", oldNo: 42 },
              { type: "add", text: "return total;", newNo: 42 },
            ]}
            onAccept={noop}
          />
        </Stage>
      );
    case "tracewaterfall":
      return (
        <Stage variant="wide">
          <TraceWaterfall
            compact
            title="Run trace"
            spans={[
              { id: "a", label: "Plan", kind: "model", startMs: 0, endMs: 4000, cost: 0.03 },
              { id: "b", label: "read_file", kind: "tool", startMs: 4000, endMs: 6000 },
              { id: "c", label: "Approval", kind: "approval", startMs: 6000, endMs: 20000 },
            ]}
          />
        </Stage>
      );
    case "memorypanel":
      return (
        <Stage variant="wide">
          <MemoryPanel items={[{ id: "1", content: "Uses pnpm, not npm", source: "from repo scan", usedHere: true }]} />
        </Stage>
      );
    case "citedanswer":
      return (
        <Stage variant="wide">
          <CitedAnswer content="Round half-even[1]." citations={[{ id: "1", title: "Rounding rules" }]} />
        </Stage>
      );
    case "autonomydial":
      return (
        <Stage variant="wide">
          <AutonomyDial value="risk" size="sm" />
        </Stage>
      );
    default:
      return null;
  }
}
