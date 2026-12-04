#!/usr/bin/env node
/**
 * Runs the kit tests with guardrails, so a runaway test fails fast instead of filling memory.
 *
 *   node scripts/run-tests.mjs          unit pass, then the DOM pass
 *   node scripts/run-tests.mjs unit     everything except *.dom.test.mjs, files in parallel
 *   node scripts/run-tests.mjs dom      *.dom.test.mjs, one file at a time
 *
 * Every test file process gets a capped V8 heap (NODE_OPTIONS, so it reaches the per-file processes
 * node --test starts), each test gets a timeout, --test-force-exit ends a file whose timers keep it
 * alive after its tests finish, and a whole pass is killed, process group and all, past RUN_TIMEOUT_MS.
 */
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HEAP_MB = 2048;
const TEST_TIMEOUT_MS = 60_000;
const RUN_TIMEOUT_MS = 10 * 60_000;

const kitRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

export function testFiles() {
  return readdirSync(join(kitRoot, "test"), { recursive: true })
    .map((file) => String(file).split("\\").join("/"))
    .filter((file) => file.endsWith(".test.mjs"))
    .sort()
    .map((file) => `test/${file}`);
}

export function heapEnv(heapMb = HEAP_MB) {
  const nodeOptions = [process.env.NODE_OPTIONS, `--max-old-space-size=${heapMb}`].filter(Boolean).join(" ");
  return { ...process.env, NODE_OPTIONS: nodeOptions };
}

function runPass(name, files, extraArgs) {
  if (files.length === 0) return Promise.resolve(0);
  const args = ["--test", "--test-force-exit", `--test-timeout=${TEST_TIMEOUT_MS}`, ...extraArgs, ...files];
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { cwd: kitRoot, env: heapEnv(), stdio: "inherit", detached: true });
    const killGroup = () => {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        // Already gone.
      }
    };
    const timer = setTimeout(() => {
      console.error(`\n[run-tests] ${name} pass ran past ${RUN_TIMEOUT_MS / 60_000} min; killed it.`);
      killGroup();
    }, RUN_TIMEOUT_MS);
    const onSignal = () => {
      killGroup();
      process.exit(130);
    };
    process.once("SIGINT", onSignal);
    process.once("SIGTERM", onSignal);
    child.on("exit", (code, signal) => {
      clearTimeout(timer);
      process.off("SIGINT", onSignal);
      process.off("SIGTERM", onSignal);
      // Reap anything the pass left behind.
      killGroup();
      resolve(code ?? (signal ? 1 : 0));
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2] ?? "all";
  if (!["all", "unit", "dom"].includes(mode)) {
    console.error(`Unknown mode "${mode}". Use unit, dom or leave it out.`);
    process.exit(2);
  }
  const files = testFiles();
  const dom = files.filter((file) => file.endsWith(".dom.test.mjs"));
  const unit = files.filter((file) => !file.endsWith(".dom.test.mjs"));
  let code = 0;
  if (mode !== "dom") code = (await runPass("unit", unit, [])) || code;
  if (mode !== "unit") code = (await runPass("dom", dom, ["--test-concurrency=1"])) || code;
  process.exit(code);
}
