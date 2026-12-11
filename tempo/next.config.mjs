import tempoNextjsPlugin from "tempo-sdk/nextjs/plugin";
import { fileURLToPath } from "node:url";

const withTempo = tempoNextjsPlugin();

export default withTempo({
  // Disabled for the canvas host only — see tempo-project/initialize.ts.
  reactStrictMode: false,
  // Next 16.3+ writes AGENTS.md and CLAUDE.md into the host folder when it
  // sees a coding agent (agentRules), and 16.5+ also adds upgrade reminders
  // to AGENTS.md (experimental.agentUpgrade). tempo/ is Tempo's, not a
  // project for agents to read. Older Next 16 releases warn about the keys.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // fileURLToPath (not URL.pathname): pathname percent-encodes spaces/non-ASCII
  // and yields a "/C:/…" drive path on Windows — a nonexistent directory that
  // Turbopack, which uses this value as its workspace root, panics on.
  outputFileTracingRoot: fileURLToPath(new URL("..", import.meta.url)),
});
