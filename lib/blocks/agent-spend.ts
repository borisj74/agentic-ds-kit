import contract from "../../packages/kit/contracts/agentspend.json";
import type { BlockDoc } from "./types";

export const agentSpendDoc: BlockDoc = {
  slug: "agent-spend",
  label: "Agent spend",
  name: "AgentSpend",
  contract,
  lead: "What running agents cost this period against the budget: where the month lands at this pace, where the money went and the days worth a look.",
  details:
    "The warning Alert shows only while the forecast passes the budget, with Adjust budget as the view's one solid primary. The chart's Spent line stops at today and the dashed forecast runs on from it, turning danger past the budget, with the days over it shaded and the spikes pinned. Where it went ranks agents, projects or models, where a rise reads danger. Spikes worth a look lists the unusual days with their status in words, and open ones can be marked expected. On narrow screens the bottom cards stack and the chart's marks get shorter.",
  usage: `import { AgentSpend } from "agentic-ds-kit";

export function SpendPage({ month, spend, onBudget }) {
  return (
    <main className="layout-content">
      <AgentSpend
        subtitle="Northwind Billing · December so far, day 9 of 31"
        period={month}                        // { name, labels, today, ranges?, range? }
        budget={{ amount: spend.budget }}
        spent={{ amount: spend.spent, previousAverage: spend.lastAverage, compareLabel: "vs same days in Nov" }}
        forecast={spend.forecast}             // { amount, data (from today on), overOn? }
        daily={spend.runningTotal}            // number[] up to today
        split={spend.split}                   // { agent?, project?, model? }: { id, label, value, previous?, meta? }[]
        spikes={spend.spikes}                 // { id, day, agent, amount, usual, cause, status }[]
        onAdjustBudget={onBudget}
        onReviewSpike={(id) => openSpike(id)}
        onMarkExpected={(id) => markExpected(id)}
        onSplitChange={(by) => setSplitBy(by)}
        onRangeChange={(range) => setRange(range)}
      />
    </main>
  );
}`,
};
