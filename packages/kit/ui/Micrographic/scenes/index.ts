import type { MicrographicScene } from "../Micrographic.types";
import type { SceneDefinition } from "./scene.types";
import { agentOrbits } from "./AgentOrbits";
import { agentTree } from "./AgentTree";
import { barRank } from "./BarRank";
import { branchMerge } from "./BranchMerge";
import { contextRing } from "./ContextRing";
import { costGauge } from "./CostGauge";
import { donutSplit } from "./DonutSplit";
import { dotMatrix } from "./DotMatrix";
import { releaseStamp } from "./ReleaseStamp";
import { replyStream } from "./ReplyStream";
import { requestFlow } from "./RequestFlow";
import { runLanes } from "./RunLanes";
import { runScope } from "./RunScope";
import { scatterField } from "./ScatterField";
import { tokenHeatmap } from "./TokenHeatmap";
import { tokenSpectrum } from "./TokenSpectrum";
import { toolLatency } from "./ToolLatency";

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
};
