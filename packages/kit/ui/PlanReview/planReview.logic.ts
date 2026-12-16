import type { AgentPlanStep } from "../AgentPlan/AgentPlan.types";
import type { PlanReviewDecision } from "./PlanReview.types";

/** Pure helpers behind PlanReview. No React here. */

function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * How many steps will pause for the person's OK at an autonomy stop. "ask" pauses on every step,
 * "tell" and "run" on none; "risk" and any custom stop pause where the plan asks (needsApproval).
 */
export function pausesAt(steps: AgentPlanStep[], autonomy: string): number {
  if (autonomy === "ask") return steps.length;
  if (autonomy === "tell" || autonomy === "run") return 0;
  return steps.filter((step) => step.needsApproval).length;
}

/** The lead under the heading: who proposes what, on what. */
export function planLead(steps: AgentPlanStep[], agent?: string, target?: string): string {
  const who = agent ?? "The agent";
  const where = target ? ` on ${target}` : "";
  return `${who} proposes ${plural(steps.length, "step")}${where}. Nothing runs until you approve.`;
}

/** Which steps pause for the person's OK at an autonomy stop, as AgentPlan lanes keyed by step id. */
export function stepLanes(steps: AgentPlanStep[], autonomy: string): Record<string, "alone" | "waits"> {
  const lanes: Record<string, "alone" | "waits"> = {};
  for (const step of steps) {
    const waits = autonomy === "ask" || (autonomy !== "tell" && autonomy !== "run" && Boolean(step.needsApproval));
    lanes[step.id] = waits ? "waits" : "alone";
  }
  return lanes;
}

/** The plan card's summary line, e.g. "6 steps · 5 run alone · 1 waits for you". */
export function planSummary(steps: AgentPlanStep[], autonomy: string): string {
  const waits = pausesAt(steps, autonomy);
  const alone = steps.length - waits;
  const parts = [plural(steps.length, "step")];
  if (alone > 0) parts.push(`${alone} ${alone === 1 ? "runs" : "run"} alone`);
  if (waits > 0) parts.push(`${waits} ${waits === 1 ? "waits" : "wait"} for you`);
  return parts.join(" · ");
}

function listSteps(numbers: number[]): string {
  if (numbers.length === 1) return `step ${numbers[0]}`;
  return `steps ${numbers.slice(0, -1).join(", ")} and ${numbers[numbers.length - 1]}`;
}

/**
 * The line beside the decision buttons: what Approve will do at the chosen stop, naming the steps that
 * wait, e.g. "Runs 6 steps, stops once for your OK at step 2".
 */
export function approveHint(steps: AgentPlanStep[], autonomy: string): string {
  const runs = `Runs ${plural(steps.length, "step")}`;
  const lanes = stepLanes(steps, autonomy);
  const waiting = steps.flatMap((step, index) => (lanes[step.id] === "waits" ? [index + 1] : []));
  if (waiting.length === 0) return `${runs} without stopping`;
  if (steps.length > 1 && waiting.length === steps.length) return `${runs}, stops for your OK at every step`;
  const times = waiting.length === 1 ? "once" : waiting.length === 2 ? "twice" : `${waiting.length} times`;
  return `${runs}, stops ${times} for your OK at ${listSteps(waiting)}`;
}

export const DECISION_COPY: Record<Exclude<PlanReviewDecision, "pending">, { title: string; variant: "success" | "info" | "danger" }> = {
  approved: { title: "Plan approved", variant: "success" },
  "changes-requested": { title: "Changes requested", variant: "info" },
  rejected: { title: "Plan rejected", variant: "danger" },
};
