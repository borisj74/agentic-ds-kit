import type { MicrographicScene } from "../Micrographic.types";
import type { SceneDefinition } from "./scene.types";
import { agentOrbits } from "./AgentOrbits";
import { branchMerge } from "./BranchMerge";
import { dotMatrix } from "./DotMatrix";
import { releaseStamp } from "./ReleaseStamp";
import { replyStream } from "./ReplyStream";
import { requestFlow } from "./RequestFlow";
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
};
