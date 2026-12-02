import contract from "../../packages/kit/contracts/screens/eval-compare.json";
import type { ScreenContract, ScreenDoc } from "./types";

export const evalCompareDoc: ScreenDoc = {
  slug: "eval-compare",
  label: "Eval compare",
  name: "EvalCompareScreen",
  contract: contract as ScreenContract,
  stateLabels: { default: "Results" },
  lead: "Decide whether a new agent version beats the current one before it rolls out.",
  details:
    "Both versions run on the same cases, and the comparison strip says at a glance whether the new one is more often right, costs more per run and answers faster, each in words: Better or Worse. The case table shows a pass or fail for each version, with Regressions and Improvements one click away, and each case opens with both outputs side by side, the expected answer and why it passed or failed. Under it, the decision: promote the new version with the gain, the cost and the regression risk spelled out, or a warning while a regression still waits for review. Import it once and pass your run and callbacks.",
  usage: `import { EvalCompareScreen } from "agentic-ds-kit";

export default function EvalPage({ data, loading, error }) {
  // The screen renders its own app nav and <main>: don't wrap it in another main.
  return (
    <EvalCompareScreen
      run={data.run}                           // title, agent, dataset, baseline, candidate, cases, status, progress, live
      onRerun={() => rerun(data.run.id)}
      onAcceptExpected={(caseId) => accept(caseId)}
      onFlag={(caseId) => flag(caseId)}
      onPromote={() => promote(data.run.candidate.label)}
      onKeepCurrent={() => keep()}
      onUndoPromote={() => rollBack()}
      onRunEval={() => startRun()}              // the empty state's Run eval
      onNavigate={(to) => router.push(\`/\${to}\`)}
      loading={loading}
      empty={!data.run}
      error={error}                            // { message, reference? }: LoadError with Try again
      onRetry={refetch}
      workspace={{ name: "Northwind" }}
      user={{ name: me.name, email: me.email }}
    />
  );
}`,
};
