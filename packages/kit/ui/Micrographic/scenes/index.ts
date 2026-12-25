import type { MicrographicScene } from "../Micrographic.types";
import type { SceneDefinition } from "./scene.types";
import { agentFleet } from "./AgentFleet";
import { agentOrbits } from "./AgentOrbits";
import { agentTree } from "./AgentTree";
import { barRank } from "./BarRank";
import { branchMerge } from "./BranchMerge";
import { checkpoints } from "./Checkpoints";
import { citedAnswer } from "./CitedAnswer";
import { contextRing } from "./ContextRing";
import { costGauge } from "./CostGauge";
import { dailyUsage } from "./DailyUsage";
import { decisionTree } from "./DecisionTree";
import { diffStrip } from "./DiffStrip";
import { donutSplit } from "./DonutSplit";
import { dotMatrix } from "./DotMatrix";
import { evalGrid } from "./EvalGrid";
import { indexRings } from "./IndexRings";
import { invoiceSync } from "./InvoiceSync";
import { nightlyBackup } from "./NightlyBackup";
import { releaseStamp } from "./ReleaseStamp";
import { replyStream } from "./ReplyStream";
import { requestFlow } from "./RequestFlow";
import { riskMeter } from "./RiskMeter";
import { runLanes } from "./RunLanes";
import { runLog } from "./RunLog";
import { runsAndCost } from "./RunsAndCost";
import { runScope } from "./RunScope";
import { runsThisMonth } from "./RunsThisMonth";
import { scatterField } from "./ScatterField";
import { stepChain } from "./StepChain";
import { supportQueue } from "./SupportQueue";
import { tokenHeatmap } from "./TokenHeatmap";
import { tokenSpectrum } from "./TokenSpectrum";
import { toolLatency } from "./ToolLatency";
import { toolTrace } from "./ToolTrace";
import { variantRace } from "./VariantRace";
import { verifyOtp } from "./VerifyOtp";

export const SCENES: Record<MicrographicScene, SceneDefinition> = {
  "dot-matrix": dotMatrix,
  "token-spectrum": tokenSpectrum,
  "request-flow": requestFlow,
  "agent-orbits": agentOrbits,
  "tool-latency": toolLatency,
  "reply-stream": replyStream,
  "branch-merge": branchMerge,
  "release-stamp": releaseStamp,
  "context-ring": contextRing,
  "token-heatmap": tokenHeatmap,
  "run-scope": runScope,
  "agent-tree": agentTree,
  "cost-gauge": costGauge,
  "bar-rank": barRank,
  "scatter-field": scatterField,
  "donut-split": donutSplit,
  "run-lanes": runLanes,
  "tool-trace": toolTrace,
  "run-log": runLog,
  "eval-grid": evalGrid,
  "diff-strip": diffStrip,
  checkpoints,
  "variant-race": variantRace,
  "runs-and-cost": runsAndCost,
  "daily-usage": dailyUsage,
  "step-chain": stepChain,
  "index-rings": indexRings,
  "runs-this-month": runsThisMonth,
  "invoice-sync": invoiceSync,
  "nightly-backup": nightlyBackup,
  "support-queue": supportQueue,
  "decision-tree": decisionTree,
  "cited-answer": citedAnswer,
  "agent-fleet": agentFleet,
  "verify-otp": verifyOtp,
  "risk-meter": riskMeter,
};
