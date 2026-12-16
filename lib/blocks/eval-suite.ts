import contract from "../../packages/kit/contracts/evalsuite.json";
import type { BlockDoc } from "./types";

export const evalSuiteDoc: BlockDoc = {
  slug: "eval-suite",
  label: "Eval suite",
  name: "EvalSuite",
  contract,
  lead: "Test a candidate agent version against the baseline, case by case, before you ship it.",
  details:
    "Pass rate, cost and latency sit side by side and each change says Better or Worse. Regressions are grouped by what the grader said, so each reason is one decision: flag them or accept them as expected. A case opens in place under its row with the grader's note and both replies, the changed phrase marked. A progress bar counts reviewed regressions, and Promote stays disabled until every one is reviewed.",
  usage: `import { EvalSuite } from "agentic-ds-kit";

export function EvalPage({ run }) {
  return (
    <main className="layout-content">
      <EvalSuite
        title="Support agent: v13 vs v12"
        baseline={{ label: "v12", metrics: run.baseline }}   // { passRate, avgCost, p50LatencyMs }
        candidate={{ label: "v13", metrics: run.candidate }}
        cases={run.cases}       // { id, name, tags?, dataset?, input, baseline, candidate, graderNote?, reason?, accepted?, flagged? }[]
        status={run.status}     // "running" | "done" | "error"
        progress={run.progress} // 0–1 while running
        onAcceptExpected={(id) => acceptAsExpected(run.id, id)}
        onFlag={(id) => flagCase(run.id, id)}
        onRerun={() => rerun(run.id)}
        onPromote={() => promote(run.candidateId)}
      />
    </main>
  );
}`,
};
